"use client"

// ⚠️ Recharts uses ResizeObserver — never import from a Server Component.
// If the parent is a Server Component, wrap the import:
//   dynamic(() => import('@/components/admin/ChatActivityChart'), { ssr: false })

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import useSWR from "swr"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import type { DayActivity } from "@/lib/admin-api"

// ─── Types ────────────────────────────────────────────────────────────────────

type Period = 7 | 30 | 90

interface ChatActivityChartProps {
  data: DayActivity[]
}

interface TooltipPayload {
  active?:  boolean
  payload?: Array<{ value: number }>
  label?:   string
  isDark:   boolean
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PERIODS: { label: string; value: Period }[] = [
  { label: "7j",  value: 7  },
  { label: "30j", value: 30 },
  { label: "90j", value: 90 },
]

const GRADIENT_ID = "chat-activity-fill"
const VIOLET      = "#7C3AED"

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetcher(url: string): Promise<DayActivity[]> {
  const res = await fetch(url, { credentials: "include" })
  if (!res.ok) throw new Error(`chat-activity ${res.status}`)
  return res.json()
}

function formatAxisDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day:   "numeric",
    month: "short",
  })
}

function formatLongDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    weekday: "long",
    day:     "numeric",
    month:   "long",
  })
}

// interval de ticks XAxis : ~6 labels quelle que soit la période
function xInterval(period: Period): number {
  if (period === 7) return 0
  return Math.floor(period / 6) - 1  // 30→4 (tous les 5), 90→14 (tous les 15)
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label, isDark }: TooltipPayload) {
  if (!active || !payload?.length || !label) return null

  const count = payload[0].value

  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2 text-xs shadow-md",
        isDark
          ? "border-slate-700 bg-slate-900 text-white"
          : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <p className="font-semibold">
        {count} conversation{count !== 1 ? "s" : ""}
      </p>
      <p className={cn("mt-0.5", isDark ? "text-slate-400" : "text-slate-500")}>
        {formatLongDate(label)}
      </p>
    </div>
  )
}

// ─── ChatActivityChart ────────────────────────────────────────────────────────

export default function ChatActivityChart({ data: initialData }: ChatActivityChartProps) {
  const [period, setPeriod]   = useState<Period>(30)
  const [isDark,  setIsDark]  = useState(false)
  const [mounted, setMounted] = useState(false)

  // Detect system dark mode (Tailwind media-query strategy)
  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    setIsDark(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  const swrKey = `/api/admin/stats/chat-activity?days=${period}`
  const { data, isLoading } = useSWR<DayActivity[]>(swrKey, fetcher, {
    fallbackData:      period === 30 ? initialData : undefined,
    keepPreviousData:  true,
    revalidateOnFocus: false,
  })

  const chartData = data ?? []
  const isEmpty   = !isLoading && chartData.every((d) => d.count === 0)

  const gridColor   = isDark ? "#1e293b" : "#f1f5f9"
  const tickColor   = isDark ? "#94a3b8" : "#94a3b8"

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Activité de l&apos;assistant
        </h3>

        <div className="flex gap-1">
          {PERIODS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setPeriod(value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                period === value
                  ? "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                  : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Chart area (height fixed to prevent layout shift) ────────────────── */}
      <div className="h-[200px] w-full">

        {/* Pre-mount skeleton — avoids Recharts SSR issues */}
        {!mounted && (
          <div className="h-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        )}

        {mounted && isEmpty && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-400 dark:text-slate-500">
              Aucune conversation sur cette période
            </p>
          </div>
        )}

        {mounted && !isEmpty && (
          <div className={cn("h-full transition-opacity duration-200", isLoading && "opacity-40")}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
              >
                <defs>
                  <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor={VIOLET} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={VIOLET} stopOpacity={0}   />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke={gridColor}
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={formatAxisDate}
                  interval={xInterval(period)}
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tickCount={5}
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  content={(props) => (
                    <CustomTooltip
                      active={props.active}
                      payload={props.payload as unknown as Array<{ value: number }> | undefined}
                      label={props.label as string | undefined}
                      isDark={isDark}
                    />
                  )}
                  cursor={{
                    stroke:          VIOLET,
                    strokeWidth:     1,
                    strokeDasharray: "3 3",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="count"
                  stroke={VIOLET}
                  strokeWidth={2}
                  fill={`url(#${GRADIENT_ID})`}
                  dot={false}
                  activeDot={{ r: 4, fill: VIOLET, strokeWidth: 0 }}
                  isAnimationActive={true}
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
