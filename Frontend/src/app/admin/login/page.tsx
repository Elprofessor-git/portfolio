import { auth } from "@/auth"
import { redirect } from "next/navigation"
import type { Metadata } from "next"
import LoginForm from "@/components/admin/LoginForm"
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title:       'Connexion',
  description: 'Authentification espace administrateur.',
  path:        '/admin/login',
  noIndex:     true,
});

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect("/admin")

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-4">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8">
        <LoginForm />
      </div>
    </div>
  )
}
