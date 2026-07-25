"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react"
import Link from "next/link"

const schema = z.object({
  email:    z.string().email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum"),
})

type FormValues = z.infer<typeof schema>

const MAX_ATTEMPTS = 5
const LOCKOUT_MS   = 5 * 60 * 1000 // 5 min

export default function LoginForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const [showPassword, setShowPassword]   = useState(false)
  const [error, setError]                 = useState<string | null>(null)
  const [disabled, setDisabled]           = useState(false)
  const [attempts, setAttempts]           = useState(0)
  const [lockedUntil, setLockedUntil]     = useState<number | null>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  const isLocked = lockedUntil !== null && Date.now() < lockedUntil

  const onSubmit = async (data: FormValues) => {
    if (isLocked) return

    setError(null)

    const result = await signIn("credentials", {
      email:    data.email,
      password: data.password,
      redirect: false,
    })

    if (result?.error) {
      const next = attempts + 1
      setAttempts(next)

      if (next >= MAX_ATTEMPTS) {
        setLockedUntil(Date.now() + LOCKOUT_MS)
        setError("Trop de tentatives, réessaie dans 5 min.")
      } else {
        setError("Identifiants incorrects")
      }

      // Anti-brute force léger : bouton désactivé 2s
      setDisabled(true)
      setTimeout(() => setDisabled(false), 2000)
    } else {
      const callbackUrl = searchParams.get("callbackUrl") ?? "/admin"
      router.push(callbackUrl)
    }
  }

  const attemptsLeft = MAX_ATTEMPTS - attempts

  return (
    <div className="flex flex-col gap-6">
      {/* Logo / initiales */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-white flex items-center justify-center">
          <span className="text-white dark:text-slate-900 font-bold text-lg select-none">A</span>
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
          Espace administration
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {/* Email */}
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            disabled={isLocked}
            {...register("email")}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-50"
            placeholder="admin@exemple.com"
          />
          {errors.email && (
            <p className="text-xs text-red-500">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Mot de passe
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={isLocked}
              {...register("password")}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 pr-10 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-50"
              placeholder="••••••••"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-red-500">{errors.password.message}</p>
          )}
        </div>

        {/* Compteur de tentatives */}
        {attempts > 0 && !isLocked && (
          <p className="text-xs text-amber-500 text-center">
            {attemptsLeft} tentative{attemptsLeft > 1 ? "s" : ""} restante{attemptsLeft > 1 ? "s" : ""}
          </p>
        )}

        {/* Erreur globale */}
        {error && (
          <p role="alert" className="text-sm text-red-500 text-center">
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting || disabled || isLocked}
          className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-white px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition hover:bg-slate-700 dark:hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting && <Loader2 size={15} className="animate-spin" />}
          {isSubmitting ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      {/* Footer */}
      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
        >
          <ArrowLeft size={12} />
          Retour au portfolio
        </Link>
      </div>
    </div>
  )
}
