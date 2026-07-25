import { requireAdmin } from "@/lib/auth-utils"
import { fetchAdminProjects, type AdminProject } from "@/lib/admin-api"
import ProjectsTable from "@/components/admin/ProjectsTable"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Projets — Admin" }
export const dynamic = "force-dynamic"

export default async function AdminProjectsPage() {
  await requireAdmin()

  let projects: AdminProject[] = []
  let fetchError: string | null = null

  try {
    projects = await fetchAdminProjects()
  } catch (err) {
    fetchError = err instanceof Error ? err.message : "Backend inaccessible"
  }

  if (fetchError) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-5 py-4 text-sm text-red-700 dark:text-red-400">
        Impossible de charger les projets : {fetchError}
      </div>
    )
  }

  return <ProjectsTable initialProjects={projects} />
}
