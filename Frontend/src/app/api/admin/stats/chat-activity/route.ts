import { requireAdminAPI } from "@/lib/auth-utils"
import { NextRequest, NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function GET(request: NextRequest) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const days = request.nextUrl.searchParams.get("days") ?? "30"

  try {
    const res = await fetch(`${API_BASE}/admin/stats/chat-activity?days=${days}`, {
      headers: { "X-API-Key": ADMIN_KEY },
      next: { revalidate: 300 },
    })
    if (!res.ok) throw new Error(`admin/stats/chat-activity ${res.status}`)
    return NextResponse.json(await res.json())
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
