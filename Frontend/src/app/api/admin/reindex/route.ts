import { requireAdminAPI } from "@/lib/auth-utils"
import { NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function POST() {
  const authError = await requireAdminAPI()
  if (authError) return authError

  try {
    const res = await fetch(`${API_BASE}/admin/reindex`, {
      method: "POST",
      headers: { "X-API-Key": ADMIN_KEY },
    })
    if (!res.ok) {
      const body = await res.text()
      return NextResponse.json({ error: body }, { status: res.status })
    }
    return NextResponse.json(await res.json())
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
