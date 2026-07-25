import { requireAdminAPI } from "@/lib/auth-utils"
import { NextRequest, NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function GET(request: NextRequest) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const params = request.nextUrl.searchParams.toString()

  try {
    const res = await fetch(
      `${API_BASE}/admin/chat-logs${params ? `?${params}` : ""}`,
      { headers: { "X-API-Key": ADMIN_KEY }, cache: "no-store" },
    )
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
