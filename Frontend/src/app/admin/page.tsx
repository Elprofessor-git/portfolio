import dynamic from "next/dynamic"
import Link from "next/link"
import type { Metadata } from "next"
import { IconPlus, IconMessageDots, IconClock } from "@tabler/icons-react"
import { requireAdmin } from "@/lib/auth-utils"
import {
  fetchOverviewStats,
  fetchChatActivity,
  fetchTopQueries,
  fetchProjectsEngagement,
} from "@/lib/admin-api"
import StatCard              from "@/components/admin/StatCard"
import TopQueriesTable       from "@/components/admin/TopQueriesTable"
import ReindexButton         from "@/components/admin/ReindexButton"
import DashboardRefreshButton from "@/components/admin/DashboardRefreshButton"

// ─── Recharts components need ssr:false (ResizeObserver / window usage) ───────

const ChatActivityChart = dynamic(
  () => import("@/components/admin/ChatActivityChart"),
  { ssr: false },
)
const ProjectsEngagementChart = dynamic(
  () => import("@/components/admin/ProjectsEngagementChart"),
  { ssr: false },
)

// ─── ISR — refresh every 60 s ────────────────────────────────────────────────

export const revalidate = 60

export const metadata: Metadata = { title: "Dashboard | Admin" }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso: string | null): string {
  if (!iso) return "jamais"
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1)  return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24)   return `il y a ${hours}h`
  return `il y a ${Math.floor(hours / 24)} j`
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDashboard() {
  await requireAdmin()

  let overview, chatActivity, topQueries, engagement
  let fetchError: string | null = null

  try {
    ;[overview, chatActivity, topQueries, engagement] = await Promise.all([
      fetchOverviewStats(),
      fetchChatActivity(30),
      fetchTopQueries(),
      fetchProjectsEngagement(),
    ])
  } catch (err) {
    fetchError = err instanceof Error ? err.message : "Backend inaccessible"
  }

  return (
    <div className="max-w-6xl space-y-8">

      {/* ── Page header ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Vue d&apos;ensemble de votre portfolio
          </p>
        </div>
        <DashboardRefreshButton />
      </div>

      {/* ── Backend error ─────────────────────────────────────────────────── */}
      {fetchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
          Impossible de charger les statistiques : {fetchError}
        </div>
      )}

      {overview && (
        <>
          {/* ── Ligne 1 — 4 StatCards ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon="IconFolder"
              iconBg="bg-violet-100 dark:bg-violet-900/30"
              iconColor="text-violet-600 dark:text-violet-400"
              title="Projets"
              value={overview.projects.total}
              trend={{
                value:    overview.projects.live,
                label:    "live",
                positive: true,
                unit:     "",
              }}
              subtitle={`${overview.projects.wip} en cours · ${overview.projects.archived} archivés`}
            />

            <StatCard
              icon="IconDatabase"
              iconBg="bg-blue-100 dark:bg-blue-900/30"
              iconColor="text-blue-600 dark:text-blue-400"
              title="Chunks indexés"
              value={overview.rag.chunks_total}
              subtitle="vecteurs pgvector indexés"
            />

            <StatCard
              icon="IconMessageDots"
              iconBg="bg-emerald-100 dark:bg-emerald-900/30"
              iconColor="text-emerald-600 dark:text-emerald-400"
              title="Conversations"
              value={overview.chat.total_conversations}
              trend={{
                value:    overview.chat.total_this_week,
                label:    "cette semaine",
                positive: true,
                unit:     "",
              }}
            />

            <StatCard
              icon="IconDownload"
              iconBg="bg-amber-100 dark:bg-amber-900/30"
              iconColor="text-amber-600 dark:text-amber-400"
              title="Téléch. CV"
              value={overview.cv_downloads}
              subtitle="depuis le lancement"
            />
          </div>

          {/* ── Ligne 2 — graphique activité (full width) ─────────────────── */}
          <ChatActivityChart data={chatActivity ?? []} />

          {/* ── Ligne 3 — 60% / 40% ──────────────────────────────────────── */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <TopQueriesTable queries={topQueries ?? []} />
            </div>
            <div className="lg:col-span-2">
              <ProjectsEngagementChart projects={engagement ?? []} />
            </div>
          </div>

          {/* ── Ligne 4 — Actions rapides + statut indexation ─────────────── */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Actions rapides
            </h2>

            {/* Boutons */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Link
                href="/admin/projects/new"
                className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
              >
                <IconPlus size={15} />
                Nouveau projet
              </Link>

              <div className="flex justify-center">
                <ReindexButton />
              </div>

              <Link
                href="/admin/chat-logs"
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <IconMessageDots size={15} />
                Voir les logs
              </Link>
            </div>

            {/* Statut indexation */}
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
              <IconClock size={14} className="shrink-0 text-slate-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dernière indexation :{" "}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {relativeTime(overview.rag.last_indexed_at)}
                </span>
                {" · "}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {overview.rag.chunks_total.toLocaleString("fr-FR")} chunks
                </span>
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
