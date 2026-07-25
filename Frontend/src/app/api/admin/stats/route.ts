import { requireAdminAPI } from "@/lib/auth-utils"
import { fetchAdminStats } from "@/lib/admin-api"
import { NextResponse } from "next/server"

export async function GET() {
  const authError = await requireAdminAPI()
  if (authError) return authError

  try {
    const data = await fetchAdminStats()
    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
