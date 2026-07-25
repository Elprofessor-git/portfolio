import { requireAdminAPI }  from "@/lib/auth-utils"
import { NextResponse }      from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { ProjectAdminSchema } from "@/lib/validations/project-admin"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function POST(req: Request) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const raw = await req.json().catch(() => null)
  if (!raw) return NextResponse.json({ error: "Body invalide" }, { status: 400 })

  const parsed = ProjectAdminSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ detail: parsed.error.issues }, { status: 422 })
  }

  const res = await fetch(`${API_BASE}/projects`, {
    method:  "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key":    ADMIN_KEY,
    },
    body: JSON.stringify(parsed.data),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status })
  }

  const slug = typeof data.slug === "string" ? data.slug : ""

  revalidatePath("/admin/projects")
  revalidatePath("/sitemap.xml")
  revalidateTag("projects-list")
  if (slug) revalidateTag(`project-${slug}`)

  return NextResponse.json(
    { id: data.id ?? slug, slug },
    { status: 201 },
  )
}
