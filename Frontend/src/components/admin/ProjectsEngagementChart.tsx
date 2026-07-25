"use client"

// ⚠️ Recharts uses ResizeObserver — import from Server Components via:
//   dynamic(() => import('@/components/admin/ProjectsEngagementChart'), { ssr: false })

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import type { ProjectEngagement } from "@/lib/admin-api"

// ─── Types ────────────────────────────────────────────────────────────────────

interface ProjectsEngagementChartProps {
  projects: ProjectEngagement[]
}

interface CustomTooltipProps {
  active?:  boolean
  payload?: Array<{ payload: ProjectEngagement }>
  isDark:   boolean
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GRADIENT_ID  = "engagement-bar-fill"
const VIOLET_START = "#7C3AED"
const VIOLET_END   = "#a78bfa"
const BAR_HEIGHT   = 44          // px per row
const MIN_HEIGHT   = 120         // px floor when 1–2 projects

const LABEL_AREA   = 130         // px reserved for project names on the left
const VALUE_MARGIN = 80          // px reserved for "{N} mentions" on the right

// ─── Helpers ──────────────────────────────────────────────────────────────────

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + "…" : text
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, isDark }: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  const { title, mention_count } = payload[0].payload

  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2 text-xs shadow-md",
        isDark
          ? "border-slate-700 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <span className="font-semibold">{title}</span>
      <span className={isDark ? "text-slate-400" : "text-slate-500"}>
        {" "}— cité dans{" "}
        <strong className={isDark ? "text-white" : "text-slate-900"}>
          {mention_count}
        </strong>{" "}
        conversation{mention_count !== 1 ? "s" : ""}
      </span>
    </div>
  )
}

// ─── Custom Y-axis tick (truncated project name) ──────────────────────────────

interface TickProps {
  x?:      number
  y?:      number
  payload?: { value: string }
  isDark:  boolean
}

function ProjectTick({ x = 0, y = 0, payload, isDark }: TickProps) {
  if (!payload) return null
  return (
    <text
      x={x}
      y={y}
      textAnchor="end"
      dominantBaseline="middle"
      fontSize={11}
      fill={isDark ? "#94a3b8" : "#64748b"}
    >
      {truncate(payload.value, 20)}
    </text>
  )
}

// ─── ProjectsEngagementChart ──────────────────────────────────────────────────

export default function ProjectsEngagementChart({
  projects,
}: ProjectsEngagementChartProps) {
  const [isDark,  setIsDark]  = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    setIsDark(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  const chartHeight = Math.max(projects.length * BAR_HEIGHT, MIN_HEIGHT)

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Projets les plus cités par l&apos;assistant
        </h3>
      </div>

      {/* ── Chart / Empty ───────────────────────────────────────────────────── */}
      <div className="p-5">
        {!mounted && (
          <div
            className="animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
            style={{ height: Math.max(projects.length * BAR_HEIGHT, MIN_HEIGHT) }}
          />
        )}

        {mounted && projects.length === 0 && (
          <div
            className="flex items-center justify-center"
            style={{ height: MIN_HEIGHT }}
          >
            <p className="max-w-xs text-center text-sm text-slate-400 dark:text-slate-500">
              Les projets apparaîtront ici après les premières conversations
              avec l&apos;assistant
            </p>
          </div>
        )}

        {mounted && projects.length > 0 && (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={projects}
              layout="vertical"
              margin={{ top: 2, right: VALUE_MARGIN, bottom: 2, left: 0 }}
              barCategoryGap="30%"
            >
              <defs>
                <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%"   stopColor={VIOLET_START} stopOpacity={0.7} />
                  <stop offset="100%" stopColor={VIOLET_END}   stopOpacity={1}   />
                </linearGradient>
              </defs>

              <XAxis type="number" hide />

              <YAxis
                type="category"
                dataKey="title"
                width={LABEL_AREA}
                axisLine={false}
                tickLine={false}
                tick={(props: object) => (
                  <ProjectTick
                    {...(props as TickProps)}
                    isDark={isDark}
                  />
                )}
              />

              <Tooltip
                content={(props) => (
                  <CustomTooltip
                    active={props.active}
                    payload={props.payload as unknown as Array<{ payload: ProjectEngagement }>}
                    isDark={isDark}
                  />
                )}
                cursor={{
                  fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                }}
              />

              <Bar
                dataKey="mention_count"
                fill={`url(#${GRADIENT_ID})`}
                radius={[0, 4, 4, 0]}
                maxBarSize={24}
                isAnimationActive={true}
                animationDuration={600}
                animationEasing="ease-out"
              >
                <LabelList
                  dataKey="mention_count"
                  position="right"
                  formatter={(v: unknown) => {
                    const n = v as number
                    return `${n} mention${n !== 1 ? "s" : ""}`
                  }}
                  style={{
                    fontSize: 11,
                    fill:     isDark ? "#94a3b8" : "#64748b",
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
