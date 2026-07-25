// ─── Skill ───────────────────────────────────────────────────────────────────

/** Catégories de compétences affichées dans la section Skills */
export type SkillCategory = 'frontend' | 'backend' | 'database' | 'devops';

/** Niveau de maîtrise de 1 (notions) à 5 (expert) */
export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export interface Skill {
  /** Nom de la technologie affiché */
  name: string;
  /** Niveau de 1 à 5 */
  level: SkillLevel;
  /** Catégorie fonctionnelle */
  category: SkillCategory;
  /** URL d'une icône (optionnel — non utilisée dans SkillsSection) */
  icon_url?: string;
}
