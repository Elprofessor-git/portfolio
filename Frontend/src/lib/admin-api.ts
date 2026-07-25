import type { Project } from "@/types/project"
import { env, backendUrl } from '@/lib/env'

const API_BASE    = backendUrl
const ADMIN_KEY   = env.server.ADMIN_API_KEY

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TopQuery {
  query:         string
  count:         number
  avg_ms:        number
  last_response: string | null
}

export interface RecentProject {
  id:         string
  slug:       string
  title:      string
  status:     "live" | "wip" | "archived"
  updated_at: string | null
}

export interface AdminStats {
  projects_count:  number
  live_count:      number
  wip_count:       number
  chunks_count:    number
  chat_logs_count: number
  last_indexed_at: string | null
  top_queries:     TopQuery[]
  recent_projects: RecentProject[]
}

export interface ReindexResult {
  total:   number
  success: number
  errors:  string[]
}

export interface AdminProject {
  id:         string
  slug:       string
  title:      string
  tagline:    string | null
  cover_url:  string | null
  tags:       string[]
  status:     "live" | "wip" | "archived"
  created_at: string
  updated_at: string | null
}

// ─── Fetch helpers (server-side only — ADMIN_KEY is secret) ──────────────────

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await fetch(`${API_BASE}/admin/stats`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next: { revalidate: 60 },
  })
  if (!res.ok) throw new Error(`admin/stats ${res.status}`)
  return res.json()
}

export interface OverviewStats {
  projects: {
    total:           number
    live:            number
    wip:             number
    archived:        number
    last_created_at: string | null
  }
  rag: {
    chunks_total:           number
    chunks_per_project_avg: number
    last_indexed_at:        string | null
  }
  chat: {
    total_conversations:  number
    total_this_week:      number
    avg_response_time_ms: number
    unique_sessions:      number
  }
  cv_downloads: number
}

export interface DayActivity {
  date:  string
  count: number
}

export interface ProjectEngagement {
  title:         string
  slug:          string
  mention_count: number
}

// ─── Client-side fetch helpers (call Next.js API routes with session cookie) ──

export interface ChunkProject {
  slug:  string
  title: string
}

export interface ChatLogDetail {
  id:               string
  session_id_short: string
  query:            string
  response_preview: string
  response_full:    string | null
  chunks_projects:  ChunkProject[]
  response_time_ms: number | null
  created_at:       string
}

export interface ChatLogsPaginated {
  items:    ChatLogDetail[]
  total:    number
  limit:    number
  offset:   number
  has_more: boolean
}

export async function fetchOverviewStats(): Promise<OverviewStats> {
  const res = await fetch(`${API_BASE}/admin/stats/overview`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next:    { revalidate: 60 },
  })
  if (!res.ok) throw new Error(`admin/stats/overview ${res.status}`)
  return res.json()
}

export async function fetchChatActivity(days: number): Promise<DayActivity[]> {
  const res = await fetch(`${API_BASE}/admin/stats/chat-activity?days=${days}`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next:    { revalidate: 300 },
  })
  if (!res.ok) throw new Error(`admin/stats/chat-activity ${res.status}`)
  return res.json()
}

export async function fetchTopQueries(): Promise<TopQuery[]> {
  const res = await fetch(`${API_BASE}/admin/stats/top-queries?limit=10`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next:    { revalidate: 300 },
  })
  if (!res.ok) throw new Error(`admin/stats/top-queries ${res.status}`)
  return res.json()
}

export async function fetchProjectsEngagement(): Promise<ProjectEngagement[]> {
  const res = await fetch(`${API_BASE}/admin/stats/projects-engagement`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next:    { revalidate: 600 },
  })
  if (!res.ok) throw new Error(`admin/stats/projects-engagement ${res.status}`)
  return res.json()
}

export async function fetchAdminProject(slug: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${slug}`, {
    headers: { "X-API-Key": ADMIN_KEY },
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`project ${res.status}`)
  return res.json() as Promise<Project>
}

export async function fetchAdminProjects(): Promise<AdminProject[]> {
  const res = await fetch(`${API_BASE}/projects?limit=100`, {
    headers: { "X-API-Key": ADMIN_KEY },
    next: { revalidate: 0 },
  })
  if (!res.ok) throw new Error(`projects ${res.status}`)
  const data = await res.json()
  return (data.items ?? data) as AdminProject[]
}
