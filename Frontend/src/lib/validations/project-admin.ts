import { z } from "zod"

// Accepte '' (champ vide) ou une URL https/http valide.
// La conversion '' → undefined est faite dans useProjectForm avant envoi au backend.
const optionalUrl = z
  .string()
  .refine(
    (v) => !v || /^https?:\/\/.+/.test(v),
    { message: "URL invalide (ex : https://…)" },
  )
  .optional()

export const ProjectAdminSchema = z.object({
  title: z
    .string()
    .min(3,   { message: "Titre trop court (min 3 caractères)" })
    .max(300, { message: "Titre trop long (max 300 caractères)" }),

  tagline: z
    .string()
    .min(10,  { message: "Accroche trop courte (min 10 caractères)" })
    .max(500, { message: "Accroche trop longue (max 500 caractères)" }),

  description: z
    .string()
    .min(20,   { message: "Description trop courte (min 20 caractères)" })
    .max(1000, { message: "Description trop longue (max 1000 caractères)" }),

  status: z.enum(["live", "wip", "archived"], {
    error: "Statut invalide",
  }),

  cover_url:  optionalUrl,
  github_url: optionalUrl,
  demo_url:   optionalUrl,

  tags: z
    .array(z.string().min(1).max(50))
    .max(10, { message: "Maximum 10 tags" }),

  stack: z.array(
    z.object({
      name:     z.string().min(1, { message: "Nom requis" }),
      category: z.enum([
        "frontend", "backend", "language", "framework", "library",
        "database", "devops", "tool", "cloud", "other",
      ], { error: "Catégorie invalide" }),
      icon: z.string().optional(),
    }),
  ),

  content: z
    .string()
    .min(50, { message: "Contenu trop court (min 50 caractères)" }),
})

export type ProjectAdminFormData = z.infer<typeof ProjectAdminSchema>
