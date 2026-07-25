"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconMenu2, IconExternalLink } from "@tabler/icons-react"
import AdminSidebar from "./AdminSidebar"

const PAGE_TITLES: Record<string, string> = {
  "/admin":            "Dashboard",
  "/admin/projects":   "Projets",
  "/admin/skills":     "Skills",
  "/admin/chat-logs":  "Chat logs",
}

function usePageTitle() {
  const pathname = usePathname()
  // Cherche le match exact en premier, puis le préfixe le plus long
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  const match = Object.keys(PAGE_TITLES)
    .filter(k => pathname.startsWith(k) && k !== "/admin")
    .sort((a, b) => b.length - a.length)[0]
  return match ? PAGE_TITLES[match] : "Admin"
}

interface AdminHeaderProps {
  email: string
}

export default function AdminHeader({ email }: AdminHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const title = usePageTitle()

  return (
    <>
      {/* Drawer mobile */}
      <AdminSidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <header className="flex items-center justify-between h-16 px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        {/* Gauche : hamburger (mobile) + titre */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            aria-label="Ouvrir le menu"
          >
            <IconMenu2 size={20} />
          </button>
          <h1 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h1>
        </div>

        {/* Droite : badge + email + lien portfolio */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Admin
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500 max-w-[180px] truncate">
              {email}
            </span>
          </div>

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Voir le portfolio
            <IconExternalLink size={13} />
          </Link>
        </div>
      </header>
    </>
  )
}
