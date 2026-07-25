import { notFound }    from "next/navigation"
import type { Metadata } from "next"
import { requireAdmin }       from "@/lib/auth-utils"
import { fetchAdminProject }  from "@/lib/admin-api"
import ProjectForm            from "@/components/admin/ProjectForm"

export const dynamic = "force-dynamic"

interface Props {
  params: { id: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Modifier — ${params.id} | Admin` }
}

export default async function EditProjectPage({ params }: Props) {
  await requireAdmin()

  let project: Awaited<ReturnType<typeof fetchAdminProject>>

  try {
    project = await fetchAdminProject(params.id)
  } catch {
    notFound()
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Modifier — {project.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Slug : <code className="font-mono text-xs">{project.slug}</code>
        </p>
      </div>

      <ProjectForm project={project} />
    </div>
  )
}
