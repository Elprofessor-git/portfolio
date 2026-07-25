import { Suspense } from "react"
import type { Metadata } from "next"
import { requireAdmin } from "@/lib/auth-utils"
import type { ChatLogsPaginated } from "@/lib/admin-api"
import ChatLogsFilters from "./_components/ChatLogsFilters"
import ChatLogsTable   from "./_components/ChatLogsTable"
import { env, backendUrl } from '@/lib/env'

export const metadata: Metadata = { title: "Chat logs | Admin" }

const API_BASE  = backendUrl
const ADMIN_KEY = env.server.ADMIN_API_KEY

const LIMIT = 20

// ─── Page ─────────────────────────────────────────────────────────────────────

interface SearchParams {
  page?:      string
  search?:    string
  date_from?: string
  date_to?:   string
}

export default async function ChatLogsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  await requireAdmin()

  const page     = Math.max(1, Number(searchParams.page ?? 1))
  const search   = searchParams.search   ?? ""
  const dateFrom = searchParams.date_from ?? ""
  const dateTo   = searchParams.date_to   ?? ""
  const offset   = (page - 1) * LIMIT

  // Build query string for FastAPI
  const params = new URLSearchParams({
    limit:  String(LIMIT),
    offset: String(offset),
  })
  if (search)   params.set("search",    search)
  if (dateFrom) params.set("date_from", dateFrom)
  if (dateTo)   params.set("date_to",   dateTo)

  let data: ChatLogsPaginated | null = null
  let fetchError: string | null = null

  try {
    const res = await fetch(
      `${API_BASE}/admin/chat-logs?${params.toString()}`,
      { headers: { "X-API-Key": ADMIN_KEY }, cache: "no-store" },
    )
    if (!res.ok) throw new Error(`Backend ${res.status}`)
    data = await res.json() as ChatLogsPaginated
  } catch (err) {
    fetchError = err instanceof Error ? err.message : "Backend inaccessible"
  }

  // Export href mirrors current filters (proxied through Next.js for auth)
  const exportParams = new URLSearchParams()
  if (search)   exportParams.set("search",    search)
  if (dateFrom) exportParams.set("date_from", dateFrom)
  if (dateTo)   exportParams.set("date_to",   dateTo)
  const exportHref = `/api/admin/chat-logs/export${exportParams.size ? `?${exportParams}` : ""}`

  return (
    <div className="max-w-6xl space-y-6">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Logs du chat
          {data !== null && (
            <span className="ml-2 text-base font-normal text-slate-400 dark:text-slate-500">
              ({data.total.toLocaleString("fr-FR")})
            </span>
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Historique complet des conversations avec l&apos;assistant RAG.
        </p>
      </div>

      {/* ── Filters (Client — needs useSearchParams, wrapped in Suspense) ── */}
      <Suspense>
        <ChatLogsFilters
          initialSearch={search}
          initialDateFrom={dateFrom}
          initialDateTo={dateTo}
        />
      </Suspense>

      {/* ── Error ─────────────────────────────────────────────────────────── */}
      {fetchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
          Impossible de charger les logs : {fetchError}
        </div>
      )}

      {/* ── Table (Client — manages expand + pagination state) ──────────── */}
      {data !== null && (
        <Suspense>
          <ChatLogsTable
            logs={data.items}
            total={data.total}
            page={page}
            limit={LIMIT}
            exportHref={exportHref}
          />
        </Suspense>
      )}
    </div>
  )
}
