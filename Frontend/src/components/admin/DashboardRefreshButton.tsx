"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { IconRefresh } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

export default function DashboardRefreshButton() {
  const router    = useRouter()
  const [spinning, setSpinning] = useState(false)

  function handleRefresh() {
    setSpinning(true)
    router.refresh()
    setTimeout(() => setSpinning(false), 1200)
  }

  return (
    <button
      onClick={handleRefresh}
      title="Rafraîchir le dashboard"
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700",
        "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200",
      )}
    >
      <IconRefresh size={15} className={spinning ? "animate-spin" : ""} />
    </button>
  )
}
