"use client"

import React from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import Link from "next/link"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useState } from "react"
import { IconChevronDown, IconChevronRight, IconDownload } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { ChatLogDetail } from "@/lib/admin-api"

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatLogsTableProps {
  logs:       ChatLogDetail[]
  total:      number
  page:       number
  limit:      number
  exportHref: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDatetime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day:    "2-digit",
    month:  "2-digit",
    hour:   "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

function msColor(ms: number | null): string {
  if (ms === null) return "text-slate-400"
  if (ms < 2000) return "text-emerald-600 dark:text-emerald-400"
  if (ms < 5000) return "text-amber-600  dark:text-amber-400"
  return "text-red-500 dark:text-red-400"
}

// ─── Expanded row content ─────────────────────────────────────────────────────

function ExpandedRow({ log }: { log: ChatLogDetail }) {
  return (
    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50 text-sm dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-800/40">
      {/* Question */}
      <div className="px-4 py-3">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Question
        </p>
        <p className="text-slate-700 dark:text-slate-200">{log.query}</p>
      </div>

      {/* Réponse */}
      <div className="px-4 py-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Réponse
        </p>
        {log.response_full ? (
          <div className="prose prose-sm max-w-none text-slate-700 dark:prose-invert dark:text-slate-200">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {log.response_full}
            </ReactMarkdown>
          </div>
        ) : (
          <p className="italic text-slate-400 dark:text-slate-500">
            {log.response_preview || "—"}
          </p>
        )}
      </div>

      {/* Contexte RAG */}
      {log.chunks_projects.length > 0 && (
        <div className="px-4 py-3">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            Contexte RAG utilisé
          </p>
          <div className="flex flex-wrap gap-1.5">
            {log.chunks_projects.map((p) => (
              <Link
                key={p.slug}
                href={`/admin/projects/${p.slug}`}
                className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700 hover:bg-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:hover:bg-violet-900/50"
              >
                → {p.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── ChatLogsTable ────────────────────────────────────────────────────────────

export default function ChatLogsTable({
  logs,
  total,
  page,
  limit,
  exportHref,
}: ChatLogsTableProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()

  const totalPages = Math.ceil(total / limit)
  const hasPrev    = page > 1
  const hasNext    = page < totalPages

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(p))
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  function toggleRow(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  return (
    <div className="flex flex-col gap-4">

      {/* ── Toolbar ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {total === 0
            ? "Aucune entrée"
            : `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} sur ${total}`}
        </p>
        <a
          href={exportHref}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <IconDownload size={13} />
          Exporter CSV
        </a>
      </div>

      {/* ── Table ─────────────────────────────────────────────────────────── */}
      {logs.length === 0 ? (
        <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Aucune conversation pour ces critères
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="w-6 px-3 py-3" />
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Heure
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Session
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Question
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Projets cités
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 dark:text-slate-500">
                  Durée
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
              {logs.map((log) => {
                const isOpen = expanded.has(log.id)

                return (
                  <React.Fragment key={log.id}>
                    {/* ── Main row ────────────────────────────────────────── */}
                    <tr
                      onClick={() => toggleRow(log.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      {/* Chevron */}
                      <td className="px-3 py-3 text-slate-400">
                        {isOpen
                          ? <IconChevronDown  size={14} />
                          : <IconChevronRight size={14} />}
                      </td>

                      {/* Heure */}
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                        {fmtDatetime(log.created_at)}
                      </td>

                      {/* Session */}
                      <td className="px-4 py-3">
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                          {log.session_id_short}
                        </code>
                      </td>

                      {/* Question */}
                      <td className="max-w-0 px-4 py-3">
                        <p
                          className="truncate text-slate-700 dark:text-slate-200"
                          style={{ maxWidth: "clamp(14rem, 28vw, 30rem)" }}
                          title={log.query}
                        >
                          {log.query}
                        </p>
                      </td>

                      {/* Projets cités */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {log.chunks_projects.length === 0 ? (
                            <span className="text-slate-400 dark:text-slate-500">—</span>
                          ) : (
                            log.chunks_projects.slice(0, 3).map((p) => (
                              <span
                                key={p.slug}
                                className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-700 dark:bg-violet-900/20 dark:text-violet-300"
                              >
                                {p.title}
                              </span>
                            ))
                          )}
                          {log.chunks_projects.length > 3 && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              +{log.chunks_projects.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Durée */}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span
                          className={cn(
                            "tabular-nums font-medium",
                            msColor(log.response_time_ms),
                          )}
                        >
                          {log.response_time_ms !== null
                            ? `${log.response_time_ms} ms`
                            : "—"}
                        </span>
                      </td>
                    </tr>

                    {/* ── Expanded row ─────────────────────────────────────── */}
                    {isOpen && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 pb-4 pt-1"
                        >
                          <ExpandedRow log={log} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => hasPrev && goToPage(page - 1)}
            disabled={!hasPrev}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm font-medium transition",
              hasPrev
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600",
            )}
          >
            ← Précédent
          </button>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            Page {page} / {totalPages}
          </span>

          <button
            onClick={() => hasNext && goToPage(page + 1)}
            disabled={!hasNext}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm font-medium transition",
              hasNext
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600",
            )}
          >
            Suivant →
          </button>
        </div>
      )}
    </div>
  )
}
