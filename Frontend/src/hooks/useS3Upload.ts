"use client"

import { useState, useCallback } from "react"

const MAX_SIZE = 5 * 1024 * 1024

export interface UploadState {
  progress: number
  status:   "idle" | "presigning" | "uploading" | "confirming" | "done" | "error"
  url?:     string
  error?:   string
}

export type UploadPhase = "presigning" | "uploading" | "confirming"

interface UploadOptions {
  folder?:     string
  alt?:        string
  caption?:    string
  projectId?:  string
  onProgress?: (phase: UploadPhase, progress: number) => void
}

interface UploadResult {
  url:     string
  imageId: string
}

const initialState: UploadState = { progress: 0, status: "idle" }

export function useS3Upload() {
  const [state, setState] = useState<UploadState>(initialState)

  const reset = useCallback(() => setState(initialState), [])

  const uploadFile = useCallback(
    async (file: File, options: UploadOptions = {}): Promise<UploadResult> => {
      // ── Validation ──────────────────────────────────────────────────────────
      if (!file.type.startsWith("image/")) {
        const msg = "Seules les images sont acceptées (jpg, png, webp, gif)"
        setState({ progress: 0, status: "error", error: msg })
        throw new Error(msg)
      }
      if (file.size > MAX_SIZE) {
        const msg = "Le fichier dépasse la limite de 5 Mo"
        setState({ progress: 0, status: "error", error: msg })
        throw new Error(msg)
      }

      try {
        // ── Étape 1 : presign ────────────────────────────────────────────────
        setState({ progress: 0, status: "presigning" })
        options.onProgress?.("presigning", 0)

        const presignRes = await fetch("/api/admin/upload/presign", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename:     file.name,
            content_type: file.type,
            folder:       options.folder ?? "projects",
          }),
        })
        if (!presignRes.ok) {
          const err = await presignRes.json().catch(() => ({}))
          throw new Error(err.error ?? `Presign échoué (${presignRes.status})`)
        }
        const presign = await presignRes.json() as {
          url:        string
          fields:     Record<string, string>
          key:        string
          public_url: string
        }

        // ── Étape 2 : upload direct navigateur → S3 ─────────────────────────
        setState({ progress: 0, status: "uploading" })
        options.onProgress?.("uploading", 0)

        await new Promise<void>((resolve, reject) => {
          const formData = new FormData()
          Object.entries(presign.fields).forEach(([k, v]) =>
            formData.append(k, v),
          )
          // Le champ "file" DOIT être en dernier (exigence AWS presigned POST)
          formData.append("file", file)

          const xhr = new XMLHttpRequest()

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const p = Math.round((e.loaded / e.total) * 100)
              setState((prev) => ({ ...prev, progress: p }))
              options.onProgress?.("uploading", p)
            }
          }

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve()
            } else {
              reject(new Error(`Upload S3 échoué (${xhr.status})`))
            }
          }

          xhr.onerror  = () => reject(new Error("Erreur réseau lors de l'upload S3"))
          xhr.ontimeout = () => reject(new Error("Timeout lors de l'upload S3"))

          xhr.open("POST", presign.url)
          xhr.send(formData)
        })

        // ── Étape 3 : confirm ────────────────────────────────────────────────
        setState((prev) => ({ ...prev, status: "confirming" }))
        options.onProgress?.("confirming", 100)

        const confirmRes = await fetch("/api/admin/upload/confirm", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key:        presign.key,
            project_id: options.projectId,
            alt:        options.alt,
            caption:    options.caption,
          }),
        })
        if (!confirmRes.ok) {
          const err = await confirmRes.json().catch(() => ({}))
          throw new Error(err.error ?? `Confirm échoué (${confirmRes.status})`)
        }
        const confirmed = await confirmRes.json() as { url: string; image_id: string | null }

        setState({ progress: 100, status: "done", url: confirmed.url })

        return { url: confirmed.url, imageId: confirmed.image_id ?? "" }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inattendue"
        setState({ progress: 0, status: "error", error: message })
        throw err
      }
    },
    [],
  )

  return { uploadFile, state, reset }
}
