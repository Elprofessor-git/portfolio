import { requireAdminAPI } from "@/lib/auth-utils"
import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const body = await req.json()

  const res = await fetch(`${API_BASE}/projects/${params.id}`, {
    method:  "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key":    ADMIN_KEY,
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status })
  }

  const slug = typeof data.slug === "string" ? data.slug : params.id

  revalidatePath(`/admin/projects/${params.id}`)
  revalidatePath("/admin/projects")
  revalidatePath("/sitemap.xml")
  revalidateTag("projects-list")
  revalidateTag(`project-${slug}`)

  return NextResponse.json(data)
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const res = await fetch(`${API_BASE}/projects/${params.id}`, {
    method:  "DELETE",
    headers: { "X-API-Key": ADMIN_KEY },
  })

  if (!res.ok && res.status !== 204) {
    const text = await res.text()
    return NextResponse.json({ error: text }, { status: res.status })
  }

  revalidatePath("/admin/projects")
  revalidatePath("/sitemap.xml")
  revalidateTag("projects-list")
  revalidateTag(`project-${params.id}`)

  return new Response(null, { status: 204 })
}
