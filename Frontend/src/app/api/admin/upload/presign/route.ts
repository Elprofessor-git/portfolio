import { requireAdminAPI } from "@/lib/auth-utils"
import { NextResponse } from "next/server"
import { env, backendUrl } from '@/lib/env'

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

interface PresignBody {
  filename:     string
  content_type: string
  folder?:      string
}

export async function POST(req: Request) {
  const authError = await requireAdminAPI()
  if (authError) return authError

  let body: PresignBody
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Body JSON invalide" }, { status: 400 })
  }

  if (!body.filename || !body.content_type) {
    return NextResponse.json(
      { error: "filename et content_type sont requis" },
      { status: 400 },
    )
  }

  try {
    const res = await fetch(`${API_BASE}/admin/upload/presign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key":    ADMIN_KEY,
      },
      body: JSON.stringify(body),
    })

    const data = await res.json()
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status })
    }
    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backend unreachable"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
