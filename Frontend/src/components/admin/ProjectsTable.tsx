"use client"

import { useState, useMemo } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  IconEye,
  IconEdit,
  IconTrash,
  IconPlus,
  IconChevronUp,
  IconChevronDown,
  IconSelector,
  IconLoader2,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { AdminProject } from "@/lib/admin-api"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const diffMs   = Date.now() - new Date(iso).getTime()
  const diffDays = Math.floor(diffMs / 86_400_000)
  if (diffDays > 30)
    return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
      .format(new Date(iso))
  if (diffDays > 0)  return `Il y a ${diffDays}j`
  const diffH = Math.floor(diffMs / 3_600_000)
  if (diffH > 0)     return `Il y a ${diffH}h`
  const diffM = Math.floor(diffMs / 60_000)
  if (diffM > 0)     return `Il y a ${diffM}min`
  return "À l'instant"
}

const STATUS_CONFIG = {
  live:     { label: "Live",    cls: "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400" },
  wip:      { label: "WIP",     cls: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" },
  archived: { label: "Archivé", cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" },
} as const

type StatusFilter = "all" | "live" | "wip" | "archived"
type SortKey      = "title" | "updated_at"
type SortDir      = "asc"   | "desc"

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  initialProjects: AdminProject[]
}

export default function ProjectsTable({ initialProjects }: Props) {
  const [items,        setItems]        = useState<AdminProject[]>(initialProjects)
  const [filter,       setFilter]       = useState<StatusFilter>("all")
  const [sortKey,      setSortKey]      = useState<SortKey>("updated_at")
  const [sortDir,      setSortDir]      = useState<SortDir>("desc")
  const [confirmSlug,  setConfirmSlug]  = useState<string | null>(null)
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null)
  const [removingSlugs, setRemovingSlugs] = useState<Set<string>>(new Set())
  const [deleteError,  setDeleteError]  = useState<string | null>(null)

  // ── Filtered + sorted list ────────────────────────────────────────────────

  const displayed = useMemo(() => {
    const list = filter === "all" ? items : items.filter(p => p.status === filter)
    return [...list].sort((a, b) => {
      const av = sortKey === "title"
        ? a.title.toLowerCase()
        : (a.updated_at ?? a.created_at)
      const bv = sortKey === "title"
        ? b.title.toLowerCase()
        : (b.updated_at ?? b.created_at)
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [items, filter, sortKey, sortDir])

  // ── Sort toggle ───────────────────────────────────────────────────────────

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <IconSelector size={13} className="opacity-30" />
    return sortDir === "asc"
      ? <IconChevronUp size={13} />
      : <IconChevronDown size={13} />
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = async (slug: string) => {
    setDeleteError(null)
    setDeletingSlug(slug)
    setRemovingSlugs(prev => new Set(Array.from(prev).concat(slug)))

    try {
      const res = await fetch(`/api/admin/projects/${slug}`, { method: "DELETE" })
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? `Erreur ${res.status}`)
      }
      // Animate out then remove from list
      setTimeout(() => {
        setItems(prev => prev.filter(p => p.slug !== slug))
        setRemovingSlugs(prev => { const s = new Set(prev); s.delete(slug); return s })
      }, 300)
    } catch (err) {
      setRemovingSlugs(prev => { const s = new Set(prev); s.delete(slug); return s })
      setDeleteError(err instanceof Error ? err.message : "Erreur inconnue")
    } finally {
      setConfirmSlug(null)
      setDeletingSlug(null)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const filterPills: { key: StatusFilter; label: string }[] = [
    { key: "all",      label: `Tous (${items.length})` },
    { key: "live",     label: `Live (${items.filter(p => p.status === "live").length})` },
    { key: "wip",      label: `WIP (${items.filter(p => p.status === "wip").length})` },
    { key: "archived", label: `Archivé (${items.filter(p => p.status === "archived").length})` },
  ]

  return (
    <div className="space-y-4">

      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Projets ({displayed.length})
        </h2>
        <Link
          href="/admin/projects/new"
          className="flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white px-3.5 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-700 dark:hover:bg-slate-100 transition"
        >
          <IconPlus size={15} />
          Nouveau projet
        </Link>
      </div>

      {/* Filtres statut */}
      <div className="flex flex-wrap gap-1.5">
        {filterPills.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition",
              filter === key
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Erreur de suppression */}
      {deleteError && (
        <p className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 px-4 py-2 text-sm text-red-600 dark:text-red-400">
          {deleteError}
          <button onClick={() => setDeleteError(null)} className="ml-2 underline text-xs">OK</button>
        </p>
      )}

      {/* Tableau */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {displayed.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
            Aucun projet dans cette catégorie.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 w-14" />
                <th className="px-4 py-3 text-left font-medium">
                  <button
                    onClick={() => handleSort("title")}
                    className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 transition"
                  >
                    Titre <SortIcon k="title" />
                  </button>
                </th>
                <th className="px-4 py-3 text-left font-medium">Statut</th>
                <th className="px-4 py-3 text-left font-medium hidden lg:table-cell">Tags</th>
                <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">
                  <button
                    onClick={() => handleSort("updated_at")}
                    className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 transition"
                  >
                    Modifié <SortIcon k="updated_at" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {displayed.map(p => {
                const isConfirming = confirmSlug  === p.slug
                const isRemoving   = removingSlugs.has(p.slug)
                const isDeleting   = deletingSlug === p.slug
                const badge        = STATUS_CONFIG[p.status] ?? STATUS_CONFIG.archived

                return isConfirming ? (
                  /* ── Confirmation row ── */
                  <tr key={p.slug} className="bg-red-50 dark:bg-red-950/20">
                    <td colSpan={6} className="px-4 py-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-sm text-red-700 dark:text-red-400">
                          Supprimer &laquo;{p.title}&raquo; ?
                        </span>
                        <button
                          onClick={() => handleDelete(p.slug)}
                          disabled={isDeleting}
                          className="flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 transition"
                        >
                          {isDeleting && <IconLoader2 size={12} className="animate-spin" />}
                          Supprimer
                        </button>
                        <button
                          onClick={() => setConfirmSlug(null)}
                          disabled={isDeleting}
                          className="rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          Annuler
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  /* ── Normal row ── */
                  <tr
                    key={p.slug}
                    className="transition-opacity duration-300"
                    style={{ opacity: isRemoving ? 0 : 1 }}
                  >
                    {/* Thumbnail */}
                    <td className="px-4 py-3 w-14">
                      {p.cover_url ? (
                        <Image
                          src={p.cover_url}
                          alt={p.title}
                          width={48}
                          height={36}
                          unoptimized
                          className="rounded object-cover w-12 h-9 bg-slate-100 dark:bg-slate-800"
                        />
                      ) : (
                        <div className="w-12 h-9 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                          <span className="text-xs text-slate-400">—</span>
                        </div>
                      )}
                    </td>

                    {/* Titre + tagline */}
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="font-medium text-slate-900 dark:text-white truncate">
                        {p.title}
                      </p>
                      {p.tagline && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                          {p.tagline}
                        </p>
                      )}
                    </td>

                    {/* Statut */}
                    <td className="px-4 py-3">
                      <span className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                        badge.cls,
                      )}>
                        {badge.label}
                      </span>
                    </td>

                    {/* Tags */}
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {p.tags.slice(0, 3).map(tag => (
                          <span
                            key={tag}
                            className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-400"
                          >
                            {tag}
                          </span>
                        ))}
                        {p.tags.length > 3 && (
                          <span className="text-xs text-slate-400">+{p.tags.length - 3}</span>
                        )}
                      </div>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-slate-400 dark:text-slate-500 text-xs whitespace-nowrap hidden sm:table-cell">
                      {relativeDate(p.updated_at ?? p.created_at)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/projects/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Voir"
                          className="rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <IconEye size={16} />
                        </Link>
                        <Link
                          href={`/admin/projects/${p.slug}/edit`}
                          title="Éditer"
                          className="rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <IconEdit size={16} />
                        </Link>
                        <button
                          onClick={() => setConfirmSlug(p.slug)}
                          title="Supprimer"
                          className="rounded-md p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                        >
                          <IconTrash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
