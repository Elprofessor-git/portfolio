import type { Metadata } from "next"
import { requireAdmin } from "@/lib/auth-utils"
import ProjectForm from "@/components/admin/ProjectForm"

export const metadata: Metadata = { title: "Nouveau projet — Admin" }

export default async function NewProjectPage() {
  await requireAdmin()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Nouveau projet
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Le projet sera sauvegardé en brouillon jusqu&apos;à publication.
        </p>
      </div>

      <ProjectForm />
    </div>
  )
}
