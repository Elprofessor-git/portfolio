"use client"

import * as Icons from "@tabler/icons-react"
import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StatCardTrend {
  value:    number
  label:    string
  positive: boolean
  unit?:    string   // defaults to "%" — pass "" for absolute counts
}

export interface StatCardProps {
  title:      string
  value:      number | string
  icon:       string
  iconColor:  string
  iconBg:     string
  trend?:     StatCardTrend
  subtitle?:  string
  isLoading?: boolean
  onClick?:   () => void
}

type TablerIcon = React.ComponentType<{
  size?:   number
  stroke?: number
  className?: string
}>

// ─── Skeleton bar ─────────────────────────────────────────────────────────────

function Bone({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-slate-200 dark:bg-slate-700",
        className,
      )}
    />
  )
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

export default function StatCard({
  title,
  value,
  icon,
  iconColor,
  iconBg,
  trend,
  subtitle,
  isLoading = false,
  onClick,
}: StatCardProps) {
  // Displayed value — count-up on mount + on loading→data transition
  const [displayValue, setDisplayValue] = useState<number | string>(
    typeof value === "number" ? 0 : value,
  )
  const prevLoadingRef = useRef(isLoading)
  const mountedRef     = useRef(false)

  useEffect(() => {
    const wasLoading = prevLoadingRef.current
    prevLoadingRef.current = isLoading

    if (typeof value !== "number") {
      setDisplayValue(value)
      return
    }

    // Count-up on mount (first render with data) or on loading→data transition
    const shouldAnimate = (!mountedRef.current && !isLoading) || (wasLoading && !isLoading)
    mountedRef.current = true

    if (shouldAnimate && value > 0) {
      const duration = 600
      const startTime = performance.now()
      let raf: number

      const tick = (now: number) => {
        const t     = Math.min((now - startTime) / duration, 1)
        const eased = 1 - (1 - t) ** 3          // ease-out cubic
        setDisplayValue(Math.round(eased * (value as number)))
        if (t < 1) raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
      return () => cancelAnimationFrame(raf)
    }

    if (!isLoading) setDisplayValue(value)
  }, [value, isLoading])

  const IconComponent = (Icons as unknown as Record<string, TablerIcon>)[icon]

  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5",
        "dark:border-slate-800 dark:bg-slate-900",
        "transition-shadow duration-200",
        onClick && "cursor-pointer hover:shadow-md active:shadow-sm",
      )}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
    >
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="mb-3 flex items-start justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>

        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            iconBg,
          )}
        >
          {IconComponent && (
            <IconComponent size={18} stroke={1.8} className={iconColor} />
          )}
        </div>
      </div>

      {/* ── Value ─────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <Bone className="mb-2 h-9 w-28" />
      ) : (
        <p className="mb-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
          {typeof displayValue === "number"
            ? displayValue.toLocaleString("fr-FR")
            : displayValue}
        </p>
      )}

      {/* ── Trend ─────────────────────────────────────────────────────────── */}
      {trend !== undefined && (
        <div className="mb-2 h-4">
          {isLoading ? (
            <Bone className="h-4 w-36" />
          ) : (
            <div
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                trend.positive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-500 dark:text-red-400",
              )}
            >
              {trend.positive
                ? <IconTrendingUp  size={14} stroke={2} />
                : <IconTrendingDown size={14} stroke={2} />}
              <span>
                {trend.positive ? "+" : "−"}{Math.abs(trend.value)}{trend.unit ?? "%"}&nbsp;{trend.label}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── Subtitle ──────────────────────────────────────────────────────── */}
      {subtitle !== undefined && (
        isLoading ? (
          <Bone className="h-3 w-40 opacity-60" />
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>
        )
      )}
    </div>
  )
}
