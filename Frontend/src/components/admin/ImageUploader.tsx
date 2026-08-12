"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useDropzone }  from "react-dropzone"
import Image            from "next/image"
import { toast }        from "sonner"
import { IconCloudUpload, IconGripVertical, IconX } from "@tabler/icons-react"
import type { ProjectImage } from "@/types/project"
import { useStorageUpload, type UploadPhase } from "@/hooks/useStorageUpload"

// ─── Types ────────────────────────────────────────────────────────────────────

type FilePhase = UploadPhase | "error"

interface PendingFile {
  id:       string
  name:     string    // truncated filename
  phase:    FilePhase
  progress: number    // 0-100
  error?:   string
  file:     File      // kept for retry
}

interface ImageUploaderProps {
  images:     ProjectImage[]
  onChange:   (images: ProjectImage[]) => void
  projectId?: string
  maxImages?: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function truncate(s: string, max = 20): string {
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`
}

function keyFromUrl(url: string): string {
  // Supabase public URL: .../object/public/{bucket}/{key} → {key}
  const match = url.match(/\/object\/public\/[^/]+\/(.+)$/)
  if (match) return match[1]
  try { return new URL(url).pathname.slice(1) } catch { return url }
}

function phaseLabel(phase: FilePhase, progress: number): string {
  if (phase === "presigning") return "Presign…"
  if (phase === "uploading")  return `${progress}%…`
  if (phase === "confirming") return "Confirmation…"
  return ""
}

// Progress bar width: fake 5% sentinel for presigning, 95% for confirming
function barWidth(phase: FilePhase, progress: number): number {
  if (phase === "presigning") return 5
  if (phase === "confirming") return 95
  if (phase === "uploading")  return progress
  return 0
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ImageUploader({
  images,
  onChange,
  projectId,
  maxImages = 8,
}: ImageUploaderProps) {
  const { uploadFile } = useStorageUpload()

  const [pending,       setPending]       = useState<Map<string, PendingFile>>(new Map())
  const [deletingKeys,  setDeletingKeys]  = useState<Set<string>>(new Set())
  const [dragIndex,     setDragIndex]     = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [fadingIn,      setFadingIn]      = useState<Set<string>>(new Set())

  // Always-fresh refs to avoid stale closures in parallel uploads
  const imagesRef = useRef(images)
  const pendingRef = useRef(pending)
  useEffect(() => { imagesRef.current  = images  }, [images])
  useEffect(() => { pendingRef.current = pending }, [pending])

  const activeUploads = Array.from(pending.values()).filter((p) => p.phase !== "error").length
  const remaining     = maxImages - images.length - activeUploads
  const maxReached    = images.length >= maxImages

  // ── Per-file state helper ─────────────────────────────────────────────────

  const patchPending = useCallback((id: string, patch: Partial<PendingFile>) => {
    setPending((prev) => {
      const next = new Map(prev)
      const curr = next.get(id)
      if (curr) next.set(id, { ...curr, ...patch })
      return next
    })
  }, [])

  // ── Upload one file ───────────────────────────────────────────────────────

  const uploadOne = useCallback(
    async (file: File, existingId?: string) => {
      const id   = existingId ?? crypto.randomUUID()
      const name = truncate(file.name)

      // Create or reset placeholder
      setPending((prev) => {
        const next = new Map(prev)
        next.set(id, { id, name, phase: "presigning", progress: 0, file })
        return next
      })

      try {
        const result = await uploadFile(file, {
          folder:     "projects",
          projectId,
          onProgress: (phase, progress) => patchPending(id, { phase, progress }),
        })

        // Success: add to images list, remove placeholder, trigger fade-in
        const newImage: ProjectImage = {
          src:     result.url,
          alt:     file.name.replace(/\.[^.]+$/, ""),
          width:   1200,
          height:  800,
          isCover: imagesRef.current.length === 0,
        }
        const updated = [...imagesRef.current, newImage]
        imagesRef.current = updated
        onChange(updated)

        setFadingIn((prev) => new Set(prev).add(result.url))
        setTimeout(
          () => setFadingIn((prev) => { const n = new Set(prev); n.delete(result.url); return n }),
          600,
        )
        setPending((prev) => { const n = new Map(prev); n.delete(id); return n })
      } catch (err) {
        patchPending(id, {
          phase: "error",
          error: err instanceof Error ? err.message : "Erreur inattendue",
        })
      }
    },
    [uploadFile, projectId, patchPending, onChange],
  )

  // ── Drop zone ─────────────────────────────────────────────────────────────

  const onDrop = useCallback(
    (accepted: File[]) => {
      const active   = Array.from(pendingRef.current.values()).filter((p) => p.phase !== "error").length
      const slots    = Math.max(0, maxImages - imagesRef.current.length - active)
      accepted.slice(0, slots).forEach((f) => uploadOne(f))
    },
    [maxImages, uploadOne],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png":  [".png"],
      "image/webp": [".webp"],
      "image/gif":  [".gif"],
    },
    maxSize:  5 * 1024 * 1024,
    disabled: remaining <= 0,
    multiple: remaining > 1,
    noClick:  false,
  })

  // ── Reorder (drag between thumbnails) ─────────────────────────────────────

  const handleThumbDragStart = (e: React.DragEvent, idx: number) => {
    e.stopPropagation()
    setDragIndex(idx)
  }
  const handleThumbDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragIndex !== null) setDragOverIndex(idx)
  }
  const handleThumbDrop = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    e.stopPropagation()
    if (dragIndex === null || dragIndex === idx) {
      setDragIndex(null); setDragOverIndex(null); return
    }
    const reordered   = [...images]
    const [moved]     = reordered.splice(dragIndex, 1)
    reordered.splice(idx, 0, moved)
    onChange(reordered.map((img, i) => ({ ...img, isCover: i === 0 })))
    setDragIndex(null); setDragOverIndex(null)
  }
  const handleThumbDragEnd = () => { setDragIndex(null); setDragOverIndex(null) }

  // ── Delete committed image ────────────────────────────────────────────────

  const removeImage = useCallback(
    async (idx: number) => {
      const img = images[idx]
      const key = keyFromUrl(img.src)

      setDeletingKeys((prev) => new Set(prev).add(key))
      try {
        await fetch(`/api/admin/upload/${key}`, { method: "DELETE" })
      } catch {
        // network failure — still remove from UI
      } finally {
        setDeletingKeys((prev) => { const n = new Set(prev); n.delete(key); return n })
      }

      const next = images.filter((_, i) => i !== idx)
      onChange(next.map((img, i) => ({ ...img, isCover: i === 0 })))
      toast.success("Image supprimée")
    },
    [images, onChange],
  )

  const setCover = (idx: number) => {
    if (idx === 0) return
    const reordered = [...images]
    const [chosen]  = reordered.splice(idx, 1)
    reordered.unshift(chosen)
    onChange(reordered.map((img, i) => ({ ...img, isCover: i === 0 })))
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const pendingList = Array.from(pending.values())
  const hasItems    = images.length > 0 || pendingList.length > 0

  return (
    <div className="flex flex-col gap-3">

      {/* ── Drop zone / max-reached banner ── */}
      {maxReached ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-center">
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Maximum de {maxImages} images atteint.
            Supprimez une image pour en ajouter une nouvelle.
          </p>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={[
            "rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors",
            "cursor-pointer select-none outline-none",
            isDragActive
              ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30"
              : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50",
            !isDragActive &&
              "hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800",
          ].join(" ")}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-2 pointer-events-none">
            <IconCloudUpload
              size={32}
              stroke={1.5}
              className={
                isDragActive ? "text-blue-500" : "text-slate-400 dark:text-slate-500"
              }
            />
            <p
              className={[
                "text-sm font-medium",
                isDragActive
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-slate-600 dark:text-slate-300",
              ].join(" ")}
            >
              {isDragActive
                ? "Relâche pour uploader"
                : "Glisse des images ici ou clique pour sélectionner"}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              JPG, PNG, WebP, GIF · max 5 Mo
              {remaining < maxImages && (
                <>
                  {" "}· {remaining} emplacement
                  {remaining !== 1 ? "s" : ""} restant
                  {remaining !== 1 ? "s" : ""}
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* ── Thumbnails grid ── */}
      {hasItems && (
        <div className="grid grid-cols-4 gap-2">

          {/* Committed images */}
          {images.map((img, idx) => {
            const key      = keyFromUrl(img.src)
            const deleting = deletingKeys.has(key)
            const isNew    = fadingIn.has(img.src)
            return (
              <div
                key={img.src}
                draggable={!deleting}
                onDragStart={(e) => handleThumbDragStart(e, idx)}
                onDragOver={(e)  => handleThumbDragOver(e, idx)}
                onDrop={(e)      => handleThumbDrop(e, idx)}
                onDragEnd={handleThumbDragEnd}
                onClick={() => !deleting && setCover(idx)}
                className={[
                  "group relative aspect-square rounded-lg overflow-hidden border-2",
                  "cursor-pointer transition-all select-none",
                  isNew ? "animate-fade-slide-in" : "",
                  dragOverIndex === idx && dragIndex !== idx
                    ? "border-blue-500 ring-2 ring-blue-300 dark:ring-blue-700 scale-105"
                    : dragIndex === idx
                    ? "opacity-40 border-slate-300 dark:border-slate-600"
                    : idx === 0
                    ? "border-blue-500 dark:border-blue-400"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500",
                ].join(" ")}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover"
                  sizes="80px"
                  unoptimized={img.src.startsWith("blob:")}
                />

                {/* Hover overlay (hidden while deleting) */}
                {!deleting && (
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="absolute top-1 left-1 text-white/80 cursor-grab active:cursor-grabbing">
                      <IconGripVertical size={14} />
                    </span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeImage(idx) }}
                      title="Supprimer"
                      className="absolute top-0.5 right-0.5 text-white hover:text-red-300 transition-colors"
                    >
                      <IconX size={16} />
                    </button>
                  </div>
                )}

                {/* Deletion spinner */}
                {deleting && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                    <Spinner />
                  </div>
                )}

                {/* Cover badge */}
                {idx === 0 && !deleting && (
                  <div className="absolute bottom-0 inset-x-0 py-0.5 bg-blue-500/80 text-center text-white text-[9px] font-bold uppercase tracking-widest pointer-events-none">
                    Couverture
                  </div>
                )}
              </div>
            )
          })}

          {/* Pending placeholders */}
          {pendingList.map((item) =>
            item.phase === "error" ? (
              /* ── Error placeholder ── */
              <div
                key={item.id}
                className="relative aspect-square rounded-lg overflow-hidden border-2 border-red-400 dark:border-red-500"
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-2 bg-red-900/85">
                  <span
                    className="text-[10px] text-red-200 text-center leading-tight"
                    title={item.error}
                  >
                    {truncate(item.error ?? "Erreur", 32)}
                  </span>
                  <button
                    type="button"
                    onClick={() => uploadOne(item.file, item.id)}
                    className="text-[10px] font-semibold text-white bg-red-600 hover:bg-red-500 transition-colors rounded px-2 py-0.5"
                  >
                    Réessayer
                  </button>
                </div>
              </div>
            ) : (
              /* ── Uploading placeholder ── */
              <div
                key={item.id}
                className="relative aspect-square rounded-lg overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center gap-1"
              >
                <span className="text-[10px] text-slate-500 dark:text-slate-400 text-center px-1 leading-tight">
                  {item.name}
                </span>
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                  {phaseLabel(item.phase, item.progress)}
                </span>

                {/* Progress bar */}
                <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-green-500 transition-all duration-200"
                    style={{ width: `${barWidth(item.phase, item.progress)}%` }}
                  />
                </div>
              </div>
            ),
          )}
        </div>
      )}

      {/* ── Counter ── */}
      <p className="text-[11px] text-slate-400 dark:text-slate-500 text-right tabular-nums">
        {images.length} / {maxImages} image{maxImages !== 1 ? "s" : ""}
      </p>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg className="w-5 h-5 text-white animate-spin" viewBox="0 0 24 24" fill="none">
      <circle
        cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="3" strokeOpacity="0.25"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor" strokeWidth="3" strokeLinecap="round"
      />
    </svg>
  )
}
