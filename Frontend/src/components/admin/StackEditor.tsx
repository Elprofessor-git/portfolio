"use client"

import { useEffect, useRef, useState } from "react"
import {
  IconChevronDown,
  IconChevronUp,
  IconGripVertical,
  IconPlus,
  IconX,
} from "@tabler/icons-react"
import type { TechCategory, TechStack } from "@/types/project"
import { cn } from "@/lib/utils"

// ─── Data ─────────────────────────────────────────────────────────────────────

const TECH_SUGGESTIONS: Record<string, TechCategory> = {
  // Languages
  "TypeScript":     "language",
  "JavaScript":     "language",
  "Python":         "language",
  "Go":             "language",
  "Rust":           "language",
  "Java":           "language",
  "C#":             "language",
  "PHP":            "language",
  "Ruby":           "language",
  "Swift":          "language",
  "Kotlin":         "language",
  "HTML":           "language",
  "CSS":            "language",
  // Frontend
  "React":          "frontend",
  "Next.js":        "frontend",
  "Vue.js":         "frontend",
  "Nuxt.js":        "frontend",
  "Angular":        "frontend",
  "Svelte":         "frontend",
  "SvelteKit":      "frontend",
  "Tailwind CSS":   "frontend",
  "shadcn/ui":      "frontend",
  "Astro":          "frontend",
  // Backend
  "FastAPI":        "backend",
  "Node.js":        "backend",
  "Express.js":     "backend",
  "NestJS":         "backend",
  "Django":         "backend",
  "Flask":          "backend",
  "Spring Boot":    "backend",
  "Laravel":        "backend",
  "Ruby on Rails":  "backend",
  "Hono":           "backend",
  // Database
  "PostgreSQL":     "database",
  "MySQL":          "database",
  "SQLite":         "database",
  "MongoDB":        "database",
  "Redis":          "database",
  "Elasticsearch":  "database",
  "Supabase":       "database",
  "pgvector":       "database",
  "PlanetScale":    "database",
  // Libraries
  "Prisma":         "library",
  "SQLAlchemy":     "library",
  "Zustand":        "library",
  "SWR":            "library",
  "React Query":    "library",
  "Zod":            "library",
  "Pydantic":       "library",
  // DevOps
  "Docker":         "devops",
  "Kubernetes":     "devops",
  "GitHub Actions": "devops",
  "GitLab CI":      "devops",
  "Terraform":      "devops",
  "Nginx":          "devops",
  // Cloud
  "AWS":            "cloud",
  "GCP":            "cloud",
  "Azure":          "cloud",
  "Vercel":         "cloud",
  "Netlify":        "cloud",
  "Cloudflare":     "cloud",
  // Tools
  "GraphQL":        "tool",
  "REST API":       "tool",
  "WebSockets":     "tool",
  "OpenAI":         "tool",
  "Stripe":         "tool",
  "Cloudinary":     "tool",
  "Vite":           "tool",
  "Git":            "tool",
}

const CATEGORY_OPTIONS: { value: TechCategory; label: string }[] = [
  { value: "frontend",  label: "Frontend" },
  { value: "backend",   label: "Backend" },
  { value: "language",  label: "Langage" },
  { value: "framework", label: "Framework" },
  { value: "library",   label: "Bibliothèque" },
  { value: "database",  label: "Base de données" },
  { value: "devops",    label: "DevOps" },
  { value: "tool",      label: "Outil" },
  { value: "cloud",     label: "Cloud" },
  { value: "other",     label: "Autre" },
]

const CATEGORY_COLOR: Record<string, string> = {
  language:  "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  framework: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
  library:   "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300",
  frontend:  "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  backend:   "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  database:  "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  devops:    "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  tool:      "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  cloud:     "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  other:     "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
}

function categoryColor(cat: string): string {
  return CATEGORY_COLOR[cat] ?? CATEGORY_COLOR.other
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_TECH    = 15
const MAX_NAME    = 50

// ─── Props ────────────────────────────────────────────────────────────────────

interface StackEditorProps {
  value:    TechStack[]
  onChange: (stack: TechStack[]) => void
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function StackEditor({ value, onChange }: StackEditorProps) {
  const [nameInput,       setNameInput]       = useState("")
  const [category,        setCategory]        = useState<TechCategory>("other")
  const [error,           setError]           = useState<string | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [dragIndex,       setDragIndex]       = useState<number | null>(null)
  const [dragOverIndex,   setDragOverIndex]   = useState<number | null>(null)

  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", onMouseDown)
    return () => document.removeEventListener("mousedown", onMouseDown)
  }, [])

  const suggestions = Object.entries(TECH_SUGGESTIONS)
    .filter(([name]) =>
      nameInput.length > 0 &&
      name.toLowerCase().includes(nameInput.toLowerCase()) &&
      !value.some((t) => t.name.toLowerCase() === name.toLowerCase()),
    )
    .slice(0, 8)

  // ── Actions ───────────────────────────────────────────────────────────────

  const addTech = () => {
    const trimmed = nameInput.trim()
    setError(null)
    if (!trimmed)                { setError("Le nom est requis."); return }
    if (trimmed.length > MAX_NAME) { setError(`Nom trop long (max ${MAX_NAME} caractères).`); return }
    if (value.length >= MAX_TECH)  { setError(`Maximum ${MAX_TECH} technos.`); return }
    if (value.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) {
      setError("Cette techno est déjà dans la liste.")
      return
    }
    onChange([...value, { name: trimmed, category }])
    setNameInput("")
    setCategory("other")
    setShowSuggestions(false)
  }

  const removeTech = (idx: number) => onChange(value.filter((_, i) => i !== idx))

  const moveUp = (idx: number) => {
    if (idx === 0) return
    const next = [...value];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
    onChange(next)
  }

  const moveDown = (idx: number) => {
    if (idx === value.length - 1) return
    const next = [...value];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
    onChange(next)
  }

  const pickSuggestion = (name: string, cat: TechCategory) => {
    setNameInput(name)
    setCategory(cat)
    setShowSuggestions(false)
    setError(null)
  }

  // ── Drag & drop (reorder) ─────────────────────────────────────────────────

  const onDragStart = (e: React.DragEvent, idx: number) => {
    e.stopPropagation()
    setDragIndex(idx)
  }
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragIndex !== null) setDragOverIndex(idx)
  }
  const onDrop = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragIndex === null || dragIndex === idx) { resetDrag(); return }
    const next = [...value]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(idx, 0, moved)
    onChange(next)
    resetDrag()
  }
  const resetDrag = () => { setDragIndex(null); setDragOverIndex(null) }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-3">

      {/* ── Tech list ── */}
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((tech, idx) => (
            <li
              key={`${tech.name}-${idx}`}
              draggable
              onDragStart={(e) => onDragStart(e, idx)}
              onDragOver={(e)  => onDragOver(e, idx)}
              onDrop={(e)      => onDrop(e, idx)}
              onDragEnd={resetDrag}
              className={cn(
                "flex items-center gap-1 rounded-full border pl-1 pr-1.5 py-0.5 text-sm select-none",
                "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 transition-all",
                dragOverIndex === idx && dragIndex !== idx
                  ? "scale-105 border-blue-500 dark:border-blue-400"
                  : dragIndex === idx
                    ? "opacity-40"
                    : "",
              )}
            >
              <span className="cursor-grab active:cursor-grabbing text-slate-400 dark:text-slate-500">
                <IconGripVertical size={12} />
              </span>

              <span className="font-medium text-slate-700 dark:text-slate-200 px-0.5">
                {tech.name}
              </span>

              <span className={cn(
                "rounded-full px-1.5 py-px text-[10px] font-semibold",
                categoryColor(tech.category),
              )}>
                {tech.category}
              </span>

              <button
                type="button"
                onClick={() => moveUp(idx)}
                disabled={idx === 0}
                title="Monter"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20 transition-colors"
              >
                <IconChevronUp size={12} />
              </button>
              <button
                type="button"
                onClick={() => moveDown(idx)}
                disabled={idx === value.length - 1}
                title="Descendre"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20 transition-colors"
              >
                <IconChevronDown size={12} />
              </button>

              <button
                type="button"
                onClick={() => removeTech(idx)}
                title="Supprimer"
                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors ml-0.5"
              >
                <IconX size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* ── Inline form ── */}
      {value.length < MAX_TECH && (
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Autocomplete input */}
          <div ref={wrapperRef} className="relative flex-1 min-w-0">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value)
                setError(null)
                setShowSuggestions(true)
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter")  { e.preventDefault(); addTech() }
                if (e.key === "Escape") setShowSuggestions(false)
              }}
              placeholder="Nom de la techno"
              maxLength={MAX_NAME}
              className={cn(
                "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors",
                "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100",
                "placeholder:text-slate-400 dark:placeholder:text-slate-500",
                error
                  ? "border-red-400 dark:border-red-500 focus:ring-1 focus:ring-red-400"
                  : "border-slate-300 dark:border-slate-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500/30",
              )}
            />

            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg overflow-hidden">
                {suggestions.map(([name, cat]) => (
                  <li key={name}>
                    <button
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); pickSuggestion(name, cat) }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 text-left transition-colors"
                    >
                      <span className="flex-1 font-medium text-slate-700 dark:text-slate-200">{name}</span>
                      <span className={cn(
                        "rounded-full px-1.5 py-px text-[10px] font-semibold flex-shrink-0",
                        categoryColor(cat),
                      )}>
                        {cat}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Category select */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TechCategory)}
            className={cn(
              "rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm outline-none",
              "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100",
              "focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500/30",
              "sm:w-44",
            )}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Add button */}
          <button
            type="button"
            onClick={addTech}
            className="flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors"
          >
            <IconPlus size={14} />
            Ajouter
          </button>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {value.length >= MAX_TECH && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Maximum de {MAX_TECH} technos atteint.
        </p>
      )}
    </div>
  )
}
