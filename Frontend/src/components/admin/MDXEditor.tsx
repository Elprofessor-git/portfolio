"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { EditorView }           from "@codemirror/view"
import type { ReactCodeMirrorProps } from "@uiw/react-codemirror"

import ReactMarkdown from "react-markdown"
import remarkGfm     from "remark-gfm"

// ─── Types ────────────────────────────────────────────────────────────────────

interface MDXEditorProps {
  value:    string
  onChange: (value: string) => void
  error?:   string
}

type Tab = "edit" | "preview"

type ToolbarAction = {
  label: string
  title: string
  apply: (selected: string, line: string) => { text: string; cursorOffset: number }
}

// ─── Toolbar config ───────────────────────────────────────────────────────────

const TOOLBAR: ToolbarAction[] = [
  {
    label: "B",
    title: "Gras (Ctrl+B)",
    apply: (sel) => ({
      text:         sel ? `**${sel}**` : "**texte**",
      cursorOffset: sel ? 0 : 2,
    }),
  },
  {
    label: "I",
    title: "Italique (Ctrl+I)",
    apply: (sel) => ({
      text:         sel ? `*${sel}*` : "*texte*",
      cursorOffset: sel ? 0 : 1,
    }),
  },
  {
    label: "Code",
    title: "Code inline",
    apply: (sel) => ({
      text:         sel ? `\`${sel}\`` : "`code`",
      cursorOffset: sel ? 0 : 1,
    }),
  },
  {
    label: "H2",
    title: "Titre H2",
    apply: (_, line) => ({
      text:         line.startsWith("## ") ? line.slice(3) : `## ${line || "Titre"}`,
      cursorOffset: 0,
    }),
  },
  {
    label: "Link",
    title: "Lien",
    apply: (sel) => ({
      text:         sel ? `[${sel}](url)` : "[texte](url)",
      cursorOffset: sel ? sel.length + 3 : 7,
    }),
  },
  {
    label: "Callout",
    title: "Bloc callout",
    apply: () => ({
      text:         "\n\n> 💡 **Note** — \n",
      cursorOffset: 15,
    }),
  },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function readingTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const mins  = Math.max(1, Math.ceil(words / 200))
  return `~${mins} min de lecture`
}

// ─── Component ────────────────────────────────────────────────────────────────

type CMComponent = React.ComponentType<ReactCodeMirrorProps>

export default function MDXEditor({ value, onChange, error }: MDXEditorProps) {
  const [tab,        setTab]        = useState<Tab>("edit")
  const [extensions, setExtensions] = useState<unknown[]>([])
  const [CM,         setCM]         = useState<CMComponent | null>(null)
  const viewRef = useRef<EditorView | null>(null)

  // Load CodeMirror + extensions lazily (client-only — avoids next/dynamic type constraint)
  useEffect(() => {
    Promise.all([
      import("@uiw/react-codemirror"),
      import("@codemirror/lang-markdown").then((m) => m.markdown()),
      import("@codemirror/view").then((m) => [m.lineNumbers(), m.highlightActiveLine()]),
    ]).then(([cmMod, md, viewExts]) => {
      setCM(() => cmMod.default as CMComponent)
      setExtensions([md, ...(viewExts as unknown[])])
    })
  }, [])

  // Capture editor view via onCreateEditor (avoids forwardRef + dynamic typing issue)
  const handleCreateEditor = useCallback((view: EditorView) => {
    viewRef.current = view
  }, [])

  // ── Toolbar ─────────────────────────────────────────────────────────────

  const handleToolbar = useCallback((action: ToolbarAction) => {
    const view = viewRef.current
    if (!view) return

    const state   = view.state
    const range   = state.selection.main
    const sel     = state.sliceDoc(range.from, range.to)
    const lineObj = state.doc.lineAt(range.from)
    const line    = state.sliceDoc(lineObj.from, lineObj.to)

    const { text, cursorOffset } = action.apply(sel, line)

    if (action.label === "H2") {
      view.dispatch({
        changes:   { from: lineObj.from, to: lineObj.to, insert: text },
        selection: { anchor: lineObj.from + text.length },
      })
    } else {
      view.dispatch({
        changes:   { from: range.from, to: range.to, insert: text },
        selection: { anchor: range.from + (sel ? text.length : cursorOffset) },
      })
    }
    view.focus()
  }, [])

  // ── Render ───────────────────────────────────────────────────────────────

  const charCount = value.length

  return (
    <div className="flex flex-col gap-2">

      {/* Mobile tabs */}
      <div className="flex lg:hidden rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden self-start">
        {(["edit", "preview"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={[
              "px-4 py-1.5 text-sm font-medium transition",
              tab === t
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800",
            ].join(" ")}
          >
            {t === "edit" ? "Éditer" : "Aperçu"}
          </button>
        ))}
      </div>

      {/* Split view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* ── Left — Editor ── */}
        <div className={tab === "preview" ? "hidden lg:flex lg:flex-col" : "flex flex-col"}>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 rounded-t-lg border border-b-0 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            {TOOLBAR.map((action) => (
              <button
                key={action.label}
                type="button"
                title={action.title}
                onMouseDown={(e) => {
                  e.preventDefault() // keep editor focus
                  handleToolbar(action)
                }}
                className="rounded px-2 py-0.5 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition select-none"
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* CodeMirror */}
          <div
            className={[
              "rounded-b-lg border overflow-hidden",
              error
                ? "border-red-400 dark:border-red-500"
                : "border-slate-200 dark:border-slate-700",
            ].join(" ")}
          >
            {CM ? (
              <CM
                value={value}
                onChange={onChange}
                onCreateEditor={handleCreateEditor as ReactCodeMirrorProps["onCreateEditor"]}
                extensions={extensions as ReactCodeMirrorProps["extensions"]}
                theme="dark"
                basicSetup={{
                  lineNumbers:               true,
                  highlightActiveLine:       true,
                  foldGutter:                false,
                  dropCursor:                false,
                  allowMultipleSelections:   false,
                  indentOnInput:             false,
                  closeBrackets:             false,
                  autocompletion:            false,
                  rectangularSelection:      false,
                  crosshairCursor:           false,
                  highlightActiveLineGutter: true,
                }}
                style={{
                  minHeight:  500,
                  maxHeight:  "80vh",
                  fontSize:   14,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  overflow:   "auto",
                }}
              />
            ) : (
              <div
                style={{ minHeight: 500 }}
                className="flex items-center justify-center bg-slate-900"
              >
                <span className="text-sm text-slate-500">Chargement de l&apos;éditeur…</span>
              </div>
            )}
          </div>

          {error && (
            <p className="mt-1 text-xs text-red-500">{error}</p>
          )}
        </div>

        {/* ── Right — Preview ── */}
        <div className={tab === "edit" ? "hidden lg:flex lg:flex-col" : "flex flex-col"}>

          {/* Header */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-t-lg border border-b-0 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Aperçu
            </span>
            <span className="rounded-full bg-green-100 dark:bg-green-950/50 px-2 py-0.5 text-xs font-medium text-green-700 dark:text-green-400">
              Temps réel
            </span>
          </div>

          {/* Content */}
          <div
            className="flex-1 rounded-b-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-y-auto p-5"
            style={{ minHeight: 500, maxHeight: "80vh" }}
          >
            {value.trim() ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {value}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full" style={{ minHeight: 460 }}>
                <p className="text-sm text-slate-300 dark:text-slate-600 select-none">
                  Commence à écrire…
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <p className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
        {charCount.toLocaleString("fr-FR")} caractère{charCount !== 1 ? "s" : ""} · {readingTime(value)}
      </p>
    </div>
  )
}
