// ─── Image ───────────────────────────────────────────────────────────────────

export interface ProjectImage {
  /** Chemin relatif ou URL absolue de l'image */
  src: string;
  /** Texte alternatif accessible */
  alt: string;
  /** Légende optionnelle affichée sous l'image */
  caption?: string;
  /** Largeur intrinsèque en pixels (requis par next/image) */
  width: number;
  /** Hauteur intrinsèque en pixels (requis par next/image) */
  height: number;
  /** Désigne l'image principale du projet (hero / thumbnail) */
  isCover?: boolean;
  /**
   * Placeholder flou base64 pour next/image (placeholder="blur").
   * Si absent, un shimmer SVG généré automatiquement est utilisé.
   * L'API peut renvoyer un blurhash converti en data-URI ici.
   */
  blurDataURL?: string;
}

// ─── Stack technique ─────────────────────────────────────────────────────────

/** Catégories de technologies reconnues */
export type TechCategory =
  | 'language'
  | 'framework'
  | 'library'
  | 'database'
  | 'devops'
  | 'tool'
  | 'cloud'
  | 'other'
  // Aliases renvoyés par le backend FastAPI
  | 'backend'
  | 'frontend';

export interface TechStack {
  /** Nom affiché de la technologie (ex: "Next.js") */
  name: string;
  /** Catégorie fonctionnelle */
  category: TechCategory;
  /** URL du logo (pour next/image) */
  iconUrl?: string;
  /** Couleur de badge en hexadécimal ou CSS (ex: "#61DAFB") */
  color?: string;
  /** URL vers la documentation officielle */
  docsUrl?: string;
}

// ─── Statut ───────────────────────────────────────────────────────────────────

/** Cycle de vie du projet */
export type ProjectStatus =
  | 'in_progress'   // en cours de développement
  | 'completed'     // terminé et déployé
  | 'archived'      // plus maintenu
  | 'draft'         // pas encore publié
  // Aliases renvoyés par le backend FastAPI
  | 'live'          // alias de completed
  | 'wip';          // alias de in_progress

// ─── Projet ──────────────────────────────────────────────────────────────────

export interface Project {
  // --- Identification ---
  /** Identifiant URL unique (ex: "portfolio-v2") */
  slug: string;
  /** Titre court affiché en heading */
  title: string;
  /** Accroche d'une ligne affichée sous le titre */
  tagline: string;

  // --- Contenu ---
  /** Contenu MDX sérialisé (issu de next-mdx-remote/serialize) */
  content: string;
  /** Résumé en texte brut pour les previews / SEO (sans MDX) */
  excerpt?: string;

  // --- Taxonomie ---
  /** Technologies utilisées dans le projet */
  stack: TechStack[];
  /** Mots-clés libres pour filtrer / rechercher (ex: ["IA", "open-source"]) */
  tags: string[];

  // --- Médias ---
  /** Liste des images ; la première avec isCover=true sert de thumbnail */
  images: ProjectImage[];

  // --- Liens ---
  /** URL du dépôt GitHub (optionnel si projet privé) */
  github_url?: string;
  /** URL de la démo ou du site en production */
  demo_url?: string;

  // --- Métadonnées ---
  /** Statut du projet */
  status: ProjectStatus;
  /** Date de début au format ISO 8601 (ex: "2024-01-15") */
  startedAt?: string;
  /** Date de fin / mise en ligne au format ISO 8601 */
  completedAt?: string;
  /** Ordre d'affichage (plus petit = affiché en premier) */
  order?: number;
  /** Mis en avant sur la page d'accueil */
  featured?: boolean;
}

// ─── Table des matières ───────────────────────────────────────────────────────

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Version allégée utilisée dans les listings / cards */
export type ProjectPreview = Pick<
  Project,
  | 'slug'
  | 'title'
  | 'tagline'
  | 'stack'
  | 'tags'
  | 'status'
  | 'featured'
  | 'order'
  // Liens — optionnels dans Project donc optionnels ici aussi
  | 'github_url'
  | 'demo_url'
  // Dates — pour le footer de la card
  | 'startedAt'
  | 'completedAt'
> & {
  /** Image de couverture extraite de `images` */
  coverImage?: ProjectImage;
};
