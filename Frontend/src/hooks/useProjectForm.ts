"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useForm, type UseFormReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import {
  ProjectAdminSchema,
  type ProjectAdminFormData,
} from "@/lib/validations/project-admin"

// ─── Types ────────────────────────────────────────────────────────────────────

export type SaveStatus = "idle" | "saving" | "saved" | "error"

export interface UseProjectFormReturn {
  form:        UseFormReturn<ProjectAdminFormData>
  status:      SaveStatus
  isDirty:     boolean
  lastSaved:   Date | null
  onSubmit:    (data: ProjectAdminFormData) => Promise<void>
  autoSave:    () => Promise<void>
  resetStatus: () => void
}

interface Options {
  projectId?:     string
  defaultValues?: Partial<ProjectAdminFormData>
  onCreated?:    (slug: string) => void
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useProjectForm({
  projectId,
  defaultValues,
  onCreated,
}: Options = {}): UseProjectFormReturn {
  const [status,    setStatus]    = useState<SaveStatus>("idle")
  const [lastSaved, setLastSaved] = useState<Date | null>(null)

  const debounceRef   = useRef<ReturnType<typeof setTimeout> | null>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savingRef     = useRef(false)

  // Keep latest callbacks in refs to avoid stale closures in async callbacks
  const onCreatedRef  = useRef(onCreated)
  const projectIdRef  = useRef(projectId)
  useEffect(() => { onCreatedRef.current  = onCreated  }, [onCreated])
  useEffect(() => { projectIdRef.current  = projectId  }, [projectId])

  const form = useForm<ProjectAdminFormData>({
    resolver: zodResolver(ProjectAdminSchema),
    defaultValues: {
      title:       "",
      tagline:     "",
      description: "",
      status:      "wip",
      cover_url:   "",
      github_url:  "",
      demo_url:    "",
      tags:        [],
      stack:       [],
      content:     "",
      ...defaultValues,
    },
  })

  // ── Server error mapping ──────────────────────────────────────────────────

  const mapErrors = useCallback(
    (json: Record<string, unknown>) => {
      // FastAPI validation errors: { detail: [{loc: [..., 'field'], msg: '...'}] }
      if (Array.isArray(json.detail)) {
        ;(json.detail as Array<{ loc: string[]; msg: string }>).forEach((err) => {
          const field = err.loc.at(-1) as keyof ProjectAdminFormData
          if (field in ProjectAdminSchema.shape) {
            form.setError(field, { message: err.msg })
          } else {
            form.setError("root.serverError", { message: err.msg })
          }
        })
      }
      // Custom errors: { error: 'slug_already_exists', message: '...' }
      if (json.error === "slug_already_exists") {
        form.setError("title", { message: json.message as string })
      }
    },
    [form],
  )

  // ── Core save ─────────────────────────────────────────────────────────────

  const performSave = useCallback(
    async (data: ProjectAdminFormData, silent = false): Promise<void> => {
      if (savingRef.current) return
      savingRef.current = true
      if (!silent) setStatus("saving")

      const pid    = projectIdRef.current
      const isEdit = Boolean(pid)
      const url    = isEdit ? `/api/admin/projects/${pid}` : "/api/admin/projects"
      const method = isEdit ? "PUT" : "POST"

      // Normalize empty URL strings to undefined before sending to the backend
      const payload = {
        ...data,
        cover_url:  data.cover_url  || undefined,
        github_url: data.github_url || undefined,
        demo_url:   data.demo_url   || undefined,
      }

      try {
        const res  = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify(payload),
        })
        const json: Record<string, unknown> = await res.json().catch(() => ({}))

        if (!res.ok) {
          mapErrors(json)
          if (!silent) toast.error("Erreur lors de la sauvegarde")
          setStatus(silent ? "idle" : "error")
          return
        }

        // Mark form clean against saved values (keepValues = don't overwrite
        // what the user may have typed since the save started)
        form.reset(data, { keepValues: true })

        setLastSaved(new Date())
        setStatus("saved")

        if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
        resetTimerRef.current = setTimeout(
          () => setStatus((s) => (s === "saved" ? "idle" : s)),
          3000,
        )

        if (!isEdit) {
          toast.success("Projet créé avec succès ✓")
          if (typeof json.slug === "string") onCreatedRef.current?.(json.slug)
        } else if (!silent) {
          toast.success("Modifications sauvegardées ✓")
        }
      } catch {
        setStatus(silent ? "idle" : "error")
      } finally {
        savingRef.current = false
      }
    },
    [form, mapErrors],
  )

  // ── Public API ────────────────────────────────────────────────────────────

  // Manual submit — cancels any pending autosave and saves immediately
  const onSubmit = useCallback(
    async (data: ProjectAdminFormData) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      await performSave(data, false)
    },
    [performSave],
  )

  // Autosave — validates silently, skips if form is clean or already saving
  const autoSave = useCallback(async () => {
    const pid = projectIdRef.current
    if (!pid || !form.formState.isDirty) return
    const parsed = ProjectAdminSchema.safeParse(form.getValues())
    if (!parsed.success) return
    await performSave(parsed.data, true)
  }, [form, performSave])

  const resetStatus = useCallback(() => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    setStatus("idle")
  }, [])

  // ── Debounced autosave on form changes (edit mode only) ───────────────────

  useEffect(() => {
    if (!projectId) return
    const sub = form.watch(() => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(autoSave, 3000)
    })
    return () => {
      sub.unsubscribe()
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [form, autoSave, projectId])

  // ── Cleanup ───────────────────────────────────────────────────────────────

  useEffect(
    () => () => {
      if (debounceRef.current)   clearTimeout(debounceRef.current)
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    },
    [],
  )

  return {
    form,
    status,
    isDirty:     form.formState.isDirty,
    lastSaved,
    onSubmit,
    autoSave,
    resetStatus,
  }
}
