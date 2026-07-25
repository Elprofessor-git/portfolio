import { requireAdminAPI } from "@/lib/auth-utils"
import { NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function GET() {
  const authError = await requireAdminAPI()
  if (authError) return authError

  try {
    const res = await fetch(`${API_BASE}/admin/stats/top-queries?limit=10`, {
      headers: { "X-API-Key": ADMIN_KEY },
      next: { revalidate: 300 },
    })
    if (!res.ok) throw new Error(`admin/stats/top-queries ${res.status}`)
    return NextResponse.json(await res.json())
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
