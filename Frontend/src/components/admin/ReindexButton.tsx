"use client"

import { useState } from "react"
import { IconRefresh, IconCheck, IconAlertTriangle } from "@tabler/icons-react"
import type { ReindexResult } from "@/lib/admin-api"

type State = "idle" | "confirm" | "loading" | "success" | "error"

export default function ReindexButton() {
  const [state, setState]   = useState<State>("idle")
  const [result, setResult] = useState<ReindexResult | null>(null)
  const [errMsg, setErrMsg] = useState<string>("")

  const handleConfirm = async () => {
    setState("loading")
    try {
      const res = await fetch("/api/admin/reindex", { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        setErrMsg(data.error ?? "Erreur inconnue")
        setState("error")
        return
      }
      setResult(data as ReindexResult)
      setState("success")
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Erreur réseau")
      setState("error")
    }
  }

  if (state === "confirm") {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-600 dark:text-slate-400">
          Réindexer tous les projets ?
        </span>
        <button
          onClick={handleConfirm}
          className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 transition"
        >
          Confirmer
        </button>
        <button
          onClick={() => setState("idle")}
          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          Annuler
        </button>
      </div>
    )
  }

  if (state === "loading") {
    return (
      <button disabled className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm text-slate-500 opacity-60 cursor-not-allowed">
        <IconRefresh size={15} className="animate-spin" />
        Réindexation en cours…
      </button>
    )
  }

  if (state === "success" && result) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 px-4 py-2 text-sm text-green-700 dark:text-green-400">
        <IconCheck size={15} />
        {result.success}/{result.total} projets réindexés
        {result.errors.length > 0 && (
          <span className="text-amber-600 dark:text-amber-400">
            · {result.errors.length} erreur(s)
          </span>
        )}
        <button
          onClick={() => { setState("idle"); setResult(null) }}
          className="ml-2 text-xs underline opacity-60 hover:opacity-100"
        >
          OK
        </button>
      </div>
    )
  }

  if (state === "error") {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-700 dark:text-red-400">
        <IconAlertTriangle size={15} />
        {errMsg}
        <button
          onClick={() => setState("idle")}
          className="ml-2 text-xs underline opacity-60 hover:opacity-100"
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => setState("confirm")}
      className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
    >
      <IconRefresh size={15} />
      Réindexer tout
    </button>
  )
}
