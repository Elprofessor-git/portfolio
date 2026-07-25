import { requireAdminAPI } from "@/lib/auth-utils"
import { NextRequest } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

export async function GET(request: NextRequest) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  const params = request.nextUrl.searchParams.toString()

  try {
    const res = await fetch(
      `${API_BASE}/admin/chat-logs/export${params ? `?${params}` : ""}`,
      { headers: { "X-API-Key": ADMIN_KEY } },
    )
    if (!res.ok) {
      return new Response("Export failed", { status: res.status })
    }

    const disposition =
      res.headers.get("Content-Disposition") ??
      `attachment; filename="chat-logs.csv"`

    return new Response(res.body, {
      headers: {
        "Content-Type":        "text/csv; charset=utf-8",
        "Content-Disposition": disposition,
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return new Response(message, { status: 502 })
  }
}
