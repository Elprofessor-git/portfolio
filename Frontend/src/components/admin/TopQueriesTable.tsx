"use client"

import React, { useState } from "react"
import Link from "next/link"
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { TopQuery } from "@/lib/admin-api"

// ─── Types ────────────────────────────────────────────────────────────────────

interface TopQueriesTableProps {
  queries: TopQuery[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const RANK_COLORS: Record<number, string> = {
  1: "text-amber-400 font-bold",
  2: "text-slate-400 font-semibold",
  3: "text-orange-500 font-semibold",
}

function rankClass(rank: number): string {
  return RANK_COLORS[rank] ?? "text-slate-500 dark:text-slate-500"
}

function msColor(ms: number): string {
  if (ms < 2000) return "text-emerald-600 dark:text-emerald-400"
  if (ms < 5000) return "text-amber-600  dark:text-amber-400"
  return "text-red-500 dark:text-red-400"
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + "…" : text
}

// ─── Expanded row ─────────────────────────────────────────────────────────────

function ExpandedResponse({ response }: { response: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/40">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
        Réponse
      </p>
      <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">
        {response ?? <span className="italic text-slate-400">—</span>}
      </p>
    </div>
  )
}

// ─── TopQueriesTable ──────────────────────────────────────────────────────────

export default function TopQueriesTable({ queries }: TopQueriesTableProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const maxCount = queries[0]?.count ?? 1

  function toggle(idx: number) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) { next.delete(idx) } else { next.add(idx) }
      return next
    })
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Questions populaires
        </h3>
        {queries.length > 0 && (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            {queries.length}
          </span>
        )}
      </div>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      {queries.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10">
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Aucune question posée pour l&apos;instant
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="w-6 px-3 py-2.5" />
                <th className="w-8 px-4 py-2.5 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  #
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Question
                </th>
                <th className="w-40 px-4 py-2.5 text-left text-xs font-medium text-slate-400 dark:text-slate-500">
                  Occurrences
                </th>
                <th className="w-28 px-4 py-2.5 text-right text-xs font-medium text-slate-400 dark:text-slate-500">
                  Temps moy.
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
              {queries.map((q, i) => {
                const rank       = i + 1
                const barPercent = Math.round((q.count / maxCount) * 100)
                const isOpen     = expanded.has(i)

                return (
                  <React.Fragment key={i}>
                    <tr
                      onClick={() => toggle(i)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      {/* Chevron */}
                      <td className="px-3 py-3 text-slate-400">
                        {isOpen
                          ? <IconChevronDown  size={13} />
                          : <IconChevronRight size={13} />}
                      </td>

                      {/* Rang */}
                      <td className="px-4 py-3 tabular-nums">
                        <span className={rankClass(rank)}>#{rank}</span>
                      </td>

                      {/* Question */}
                      <td className="max-w-0 px-4 py-3">
                        <span
                          title={q.query}
                          className="block truncate text-slate-700 dark:text-slate-200"
                          style={{ maxWidth: "clamp(12rem, 30vw, 32rem)" }}
                        >
                          {truncate(q.query, 80)}
                        </span>
                      </td>

                      {/* Barre de progression + compteur */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-violet-500 dark:bg-violet-400"
                              style={{ width: `${barPercent}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-slate-600 dark:text-slate-300">
                            {q.count}×
                          </span>
                        </div>
                      </td>

                      {/* Temps de réponse moyen */}
                      <td className="px-4 py-3 text-right">
                        <span className={cn("tabular-nums font-medium", msColor(q.avg_ms))}>
                          {Math.round(q.avg_ms)}&thinsp;ms
                        </span>
                      </td>
                    </tr>

                    {/* ── Expanded response ─────────────────────────────────── */}
                    {isOpen && (
                      <tr>
                        <td colSpan={5} className="px-4 pb-3 pt-1">
                          <ExpandedResponse response={q.last_response} />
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

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800">
        <Link
          href="/admin/chat-logs"
          className="text-xs text-slate-400 transition-colors hover:text-violet-600 dark:text-slate-500 dark:hover:text-violet-400"
        >
          Voir tous les logs →
        </Link>
      </div>
    </div>
  )
}
