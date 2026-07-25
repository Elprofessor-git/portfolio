"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { IconSearch, IconCalendar } from "@tabler/icons-react"

interface ChatLogsFiltersProps {
  initialSearch:   string
  initialDateFrom: string
  initialDateTo:   string
}

export default function ChatLogsFilters({
  initialSearch,
  initialDateFrom,
  initialDateTo,
}: ChatLogsFiltersProps) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()

  const [search,   setSearch]   = useState(initialSearch)
  const [dateFrom, setDateFrom] = useState(initialDateFrom)
  const [dateTo,   setDateTo]   = useState(initialDateTo)

  const isFirst = useRef(true)

  // Debounce search → update URL
  useEffect(() => {
    if (isFirst.current) { isFirst.current = false; return }
    const timer = setTimeout(() => pushParams({ search }), 350)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  function pushParams(overrides: Record<string, string>) {
    const p = new URLSearchParams(searchParams.toString())
    Object.entries(overrides).forEach(([k, v]) => {
      if (v) p.set(k, v); else p.delete(k)
    })
    p.delete("page")
    router.replace(`${pathname}?${p.toString()}`, { scroll: false })
  }

  function handleDateFrom(v: string) {
    setDateFrom(v)
    pushParams({ search, date_from: v, date_to: dateTo })
  }

  function handleDateTo(v: string) {
    setDateTo(v)
    pushParams({ search, date_from: dateFrom, date_to: v })
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <div className="relative">
        <IconSearch
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher dans les questions…"
          className="h-9 w-64 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-500 dark:focus:ring-violet-900/30"
        />
      </div>

      {/* Date from */}
      <div className="relative">
        <IconCalendar
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => handleDateFrom(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-800 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-violet-500 dark:focus:ring-violet-900/30"
        />
      </div>

      <span className="text-xs text-slate-400">→</span>

      {/* Date to */}
      <input
        type="date"
        value={dateTo}
        min={dateFrom}
        onChange={(e) => handleDateTo(e.target.value)}
        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-violet-500 dark:focus:ring-violet-900/30"
      />

      {/* Reset */}
      {(search || dateFrom || dateTo) && (
        <button
          onClick={() => {
            setSearch(""); setDateFrom(""); setDateTo("")
            router.replace(pathname, { scroll: false })
          }}
          className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          Réinitialiser
        </button>
      )}
    </div>
  )
}
