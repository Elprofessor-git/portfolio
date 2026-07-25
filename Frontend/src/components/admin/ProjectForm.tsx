"use client"

import dynamic              from "next/dynamic"
import Link                 from "next/link"
import { useRouter }        from "next/navigation"
import { useState }         from "react"
import { Controller }       from "react-hook-form"
import {
  IconAlertTriangle,
  IconDeviceFloppy,
  IconExternalLink,
  IconRocket,
} from "@tabler/icons-react"

import { useProjectForm, type SaveStatus } from "@/hooks/useProjectForm"
import type { Project, ProjectImage, TechStack } from "@/types/project"
import type { ProjectAdminFormData } from "@/lib/validations/project-admin"
import { cn } from "@/lib/utils"
import StackEditor   from "@/components/admin/StackEditor"
import TagsEditor    from "@/components/admin/TagsEditor"

// ─── Dynamic imports ──────────────────────────────────────────────────────────

const ImageUploader = dynamic(() => import("@/components/admin/ImageUploader"), {
  ssr:     false,
  loading: () => (
    <div
      className="rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 px-6 py-8 text-center"
    >
      <span className="text-sm text-slate-500">Chargement…</span>
    </div>
  ),
})

const MDXEditor = dynamic(() => import("@/components/admin/MDXEditor"), {
  ssr:     false,
  loading: () => (
    <div
      className="flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900"
      style={{ minHeight: 500 }}
    >
      <span className="text-sm text-slate-500">Chargement de l&apos;éditeur…</span>
    </div>
  ),
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "wip",      label: "WIP",     desc: "Non visible dans la galerie publique" },
  { value: "live",     label: "Live",    desc: "Visible par tous les visiteurs" },
  { value: "archived", label: "Archivé", desc: "Masqué mais conservé" },
] as const

function mapStatus(s: string): "live" | "wip" | "archived" {
  if (s === "live" || s === "completed") return "live"
  if (s === "archived") return "archived"
  return "wip"
}

function projectToForm(p: Project): Partial<ProjectAdminFormData> {
  return {
    title:       p.title,
    tagline:     p.tagline,
    description: p.excerpt ?? "",
    status:      mapStatus(p.status),
    cover_url:   p.images.find((i) => i.isCover)?.src ?? p.images[0]?.src ?? "",
    github_url:  p.github_url ?? "",
    demo_url:    p.demo_url   ?? "",
    tags:        p.tags,
    stack:       p.stack as unknown as ProjectAdminFormData["stack"],
    content:     p.content,
  }
}

function formatTime(d: Date): string {
  const h = d.getHours().toString().padStart(2, "0")
  const m = d.getMinutes().toString().padStart(2, "0")
  return `${h}h${m}`
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {children}
    </p>
  )
}

function SidebarCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </h3>
      {children}
    </div>
  )
}

function SaveIndicator({ status, lastSaved }: { status: SaveStatus; lastSaved: Date | null }) {
  if (status === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
        <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        Enregistrement…
      </span>
    )
  }
  if (status === "saved" && lastSaved) {
    return (
      <span className="text-xs text-green-600 dark:text-green-400">
        • Sauvegardé à {formatTime(lastSaved)}
      </span>
    )
  }
  if (status === "error") {
    return (
      <span className="text-xs text-red-500 dark:text-red-400">
        Erreur lors de la sauvegarde
      </span>
    )
  }
  return null
}

// ─── Field class helper ───────────────────────────────────────────────────────

function fieldCls(hasError?: boolean) {
  return cn(
    "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors",
    "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100",
    "placeholder:text-slate-400 dark:placeholder:text-slate-500",
    hasError
      ? "border-red-400 dark:border-red-500 focus:ring-1 focus:ring-red-400"
      : "border-slate-300 dark:border-slate-600 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500/30",
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ProjectFormProps {
  project?: Project
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProjectForm({ project }: ProjectFormProps) {
  const router = useRouter()

  const { form, status, isDirty, lastSaved, onSubmit } = useProjectForm({
    projectId:     project?.slug,
    defaultValues: project ? projectToForm(project) : undefined,
    onCreated:    (slug) => router.push(`/admin/projects/${slug}/edit`),
  })

  const [images, setImages] = useState<ProjectImage[]>(project?.images ?? [])

  const { errors } = form.formState

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleImagesChange = (imgs: ProjectImage[]) => {
    setImages(imgs)
    form.setValue("cover_url", imgs[0]?.src ?? "", { shouldDirty: true })
  }

  const handleSave = form.handleSubmit(onSubmit)

  const handlePublish = () => {
    form.setValue("status", "live", { shouldDirty: true })
    form.handleSubmit(onSubmit)()
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4">

      {/* ── Dirty banner ── */}
      {isDirty && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
            <IconAlertTriangle size={16} />
            Modifications non sauvegardées
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={status === "saving"}
            className="text-sm font-medium text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 transition-colors disabled:opacity-50"
          >
            Sauvegarder
          </button>
        </div>
      )}

      {/* ── Server error ── */}
      {errors.root?.serverError && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {errors.root.serverError.message}
        </div>
      )}

      {/* ── Form ── */}
      <form
        onSubmit={handleSave}
        className="grid gap-6 lg:grid-cols-[1fr_320px] items-start"
      >

        {/* ── Main column ── */}
        <div className="flex flex-col gap-5">

          {/* Title */}
          <div>
            <input
              {...form.register("title")}
              placeholder="Nom du projet"
              className={cn(
                "w-full rounded-lg border px-4 py-3 text-2xl font-bold outline-none transition-colors",
                "bg-white dark:bg-slate-800 text-slate-900 dark:text-white",
                "placeholder:text-slate-300 dark:placeholder:text-slate-600",
                errors.title
                  ? "border-red-400 dark:border-red-500 focus:ring-1 focus:ring-red-400"
                  : "border-slate-200 dark:border-slate-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-1 focus:ring-blue-500/30",
              )}
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-500">{errors.title.message}</p>
            )}
          </div>

          {/* Tagline */}
          <div>
            <input
              {...form.register("tagline")}
              placeholder="Une phrase qui résume"
              className={fieldCls(!!errors.tagline)}
            />
            {errors.tagline && (
              <p className="mt-1 text-sm text-red-500">{errors.tagline.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <FieldLabel>Description</FieldLabel>
            <textarea
              {...form.register("description")}
              rows={3}
              placeholder="Résumé affiché dans les cards de projet…"
              className={cn(fieldCls(!!errors.description), "resize-none")}
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-500">{errors.description.message}</p>
            )}
          </div>

          {/* MDX Content */}
          <div>
            <FieldLabel>Contenu</FieldLabel>
            <Controller
              control={form.control}
              name="content"
              render={({ field }) => (
                <MDXEditor
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.content?.message}
                />
              )}
            />
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">

          {/* Statut */}
          <SidebarCard label="Statut">
            <div className="flex flex-col gap-0.5">
              {STATUS_OPTIONS.map(({ value, label, desc }) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  <input
                    type="radio"
                    value={value}
                    {...form.register("status")}
                    className="mt-0.5 accent-blue-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {label}
                    </span>
                    <p className="text-xs text-slate-400 dark:text-slate-500">{desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </SidebarCard>

          {/* Images */}
          <SidebarCard label="Images">
            <ImageUploader images={images} onChange={handleImagesChange} />
            {errors.cover_url && (
              <p className="mt-2 text-xs text-red-500">{errors.cover_url.message}</p>
            )}
          </SidebarCard>

          {/* Liens */}
          <SidebarCard label="Liens">
            <div className="flex flex-col gap-2">
              <div>
                <input
                  {...form.register("github_url")}
                  placeholder="https://github.com/..."
                  className={fieldCls(!!errors.github_url)}
                />
                {errors.github_url && (
                  <p className="mt-1 text-xs text-red-500">{errors.github_url.message}</p>
                )}
              </div>
              <div>
                <input
                  {...form.register("demo_url")}
                  placeholder="https://..."
                  className={fieldCls(!!errors.demo_url)}
                />
                {errors.demo_url && (
                  <p className="mt-1 text-xs text-red-500">{errors.demo_url.message}</p>
                )}
              </div>
            </div>
          </SidebarCard>

          {/* Stack technique */}
          <SidebarCard label="Stack technique">
            <Controller
              control={form.control}
              name="stack"
              render={({ field }) => (
                <StackEditor
                  value={field.value as unknown as TechStack[]}
                  onChange={(v) => field.onChange(v as unknown as ProjectAdminFormData["stack"])}
                />
              )}
            />
          </SidebarCard>

          {/* Tags */}
          <SidebarCard label="Tags">
            <Controller
              control={form.control}
              name="tags"
              render={({ field }) => (
                <TagsEditor value={field.value} onChange={field.onChange} />
              )}
            />
          </SidebarCard>

          {/* Actions */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex flex-col gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={status === "saving"}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                  "border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200",
                  "hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50",
                )}
              >
                <IconDeviceFloppy size={15} />
                Brouillon
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={status === "saving"}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  "bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600",
                  "disabled:opacity-50",
                )}
              >
                <IconRocket size={15} />
                Publier
              </button>
            </div>
            <SaveIndicator status={status} lastSaved={lastSaved} />
          </div>

          {/* Lien page publique */}
          {project?.slug && (
            <Link
              href={`/projects/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Voir la page publique
              <IconExternalLink size={14} />
            </Link>
          )}
        </div>
      </form>
    </div>
  )
}
