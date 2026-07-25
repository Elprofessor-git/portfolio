"use client"

import { useEffect, useRef, useState } from "react"
import { IconTag, IconX } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_TAGS    = 10
const MAX_TAG_LEN = 30

// ─── Props ────────────────────────────────────────────────────────────────────

interface TagsEditorProps {
  value:    string[]
  onChange: (tags: string[]) => void
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TagsEditor({ value, onChange }: TagsEditorProps) {
  const [input,           setInput]           = useState("")
  const [allTags,         setAllTags]         = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [error,           setError]           = useState<string | null>(null)

  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch("/api/projects/tags")
      .then((r) => r.json())
      .then((tags: unknown) => {
        if (Array.isArray(tags)) setAllTags(tags.filter((t): t is string => typeof t === "string"))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", onMouseDown)
    return () => document.removeEventListener("mousedown", onMouseDown)
  }, [])

  const suggestions = allTags
    .filter((t) =>
      input.length > 0 &&
      t.toLowerCase().includes(input.toLowerCase()) &&
      !value.includes(t),
    )
    .slice(0, 8)

  // ── Actions ───────────────────────────────────────────────────────────────

  const addTag = (raw = input) => {
    const tag = raw.trim()
    setError(null)
    if (!tag) return
    if (tag.length > MAX_TAG_LEN) { setError(`Tag trop long (max ${MAX_TAG_LEN} caractères).`); return }
    if (value.length >= MAX_TAGS) { setError(`Maximum ${MAX_TAGS} tags.`); return }
    if (value.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setError("Ce tag est déjà dans la liste.")
      return
    }
    onChange([...value, tag])
    setInput("")
    setShowSuggestions(false)
  }

  const removeTag = (idx: number) => onChange(value.filter((_, i) => i !== idx))

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter")  { e.preventDefault(); addTag() }
    if (e.key === "Escape") setShowSuggestions(false)
    if (e.key === "Backspace" && input === "" && value.length > 0) {
      removeTag(value.length - 1)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-2">

      {/* ── Tag pills ── */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag, idx) => (
            <span
              key={tag}
              className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 pl-2 pr-1.5 py-0.5 text-sm text-slate-700 dark:text-slate-200"
            >
              <IconTag size={11} className="text-slate-400 flex-shrink-0" />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(idx)}
                title="Supprimer"
                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors ml-0.5"
              >
                <IconX size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ── Input with autocomplete ── */}
      {value.length < MAX_TAGS && (
        <div ref={wrapperRef} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setError(null)
              setShowSuggestions(true)
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            placeholder="Ajouter un tag, puis Entrée"
            maxLength={MAX_TAG_LEN}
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
              {suggestions.map((tag) => (
                <li key={tag}>
                  <button
                    type="button"
                    onMouseDown={(e) => { e.preventDefault(); addTag(tag) }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 text-left transition-colors"
                  >
                    <IconTag size={12} className="text-slate-400 flex-shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200">{tag}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {value.length >= MAX_TAGS && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Maximum de {MAX_TAGS} tags atteint.
        </p>
      )}
    </div>
  )
}
