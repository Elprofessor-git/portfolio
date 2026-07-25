import { requireAdminAPI } from "@/lib/auth-utils"
import { NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function DELETE(
  _req: Request,
  { params }: { params: { key: string[] } },
) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const key = params.key.join("/")

  try {
    const res = await fetch(
      `${API_BASE}/admin/upload/${key}`,
      {
        method:  "DELETE",
        headers: { "X-API-Key": ADMIN_KEY },
      },
    )

    if (res.status === 204) {
      return new Response(null, { status: 204 })
    }
    const data = await res.json().catch(() => ({ error: "Erreur backend" }))
    return NextResponse.json(data, { status: res.status })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
