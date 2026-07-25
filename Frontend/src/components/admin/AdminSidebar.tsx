"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import {
  IconLayoutDashboard,
  IconFolder,
  IconTargetArrow,
  IconMessageDots,
  IconLogout,
  IconX,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  { href: "/admin",             label: "Dashboard",  Icon: IconLayoutDashboard, exact: true },
  { href: "/admin/projects",    label: "Projets",    Icon: IconFolder },
  { href: "/admin/skills",      label: "Skills",     Icon: IconTargetArrow },
  { href: "/admin/chat-logs",   label: "Chat logs",  Icon: IconMessageDots },
]

interface AdminSidebarProps {
  open?: boolean
  onClose?: () => void
}

export default function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const pathname = usePathname()
  const [confirmLogout, setConfirmLogout] = useState(false)

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  const handleLogout = () => {
    if (confirmLogout) {
      signOut({ callbackUrl: "/" })
    } else {
      setConfirmLogout(true)
    }
  }

  return (
    <>
      {/* Overlay mobile */}
      {open !== undefined && open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "flex flex-col w-60 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full z-30",
          // Mobile : drawer
          "fixed inset-y-0 left-0 transition-transform duration-200 lg:static lg:translate-x-0",
          open === undefined || open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white flex items-center justify-center shrink-0">
              <span className="text-white dark:text-slate-900 font-bold text-sm select-none">A</span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-white text-sm">Admin</span>
          </div>
          {/* Bouton fermeture (mobile uniquement) */}
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              aria-label="Fermer le menu"
            >
              <IconX size={18} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ href, label, Icon, exact }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive(href, exact)
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-700 dark:hover:text-slate-200",
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bas de sidebar : déconnexion */}
        <div className="px-3 py-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
          {confirmLogout ? (
            <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40">
              <p className="text-xs text-red-600 dark:text-red-400 mb-2">Déconnecter ?</p>
              <div className="flex gap-2">
                <button
                  onClick={handleLogout}
                  className="flex-1 rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 transition"
                >
                  Oui
                </button>
                <button
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Non
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <IconLogout size={18} />
              Déconnexion
            </button>
          )}
        </div>
      </aside>
    </>
  )
}
