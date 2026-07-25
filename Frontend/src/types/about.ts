import type { SkillLevel } from '@/types/skill';

// ─── Timeline ─────────────────────────────────────────────────────────────────

export interface TimelineItem {
  id: string;
  type: 'experience' | 'education' | 'achievement';
  title: string;
  organization: string;
  location: string;
  period: {
    start: string;
    end: string | 'present';
  };
  description: string;
  highlights: string[];
  stack: string[];
  logo_url?: string;
}

// ─── Skills ───────────────────────────────────────────────────────────────────

export interface SkillItem {
  name: string;
  level: SkillLevel;
  icon?: string;
  years?: number;
}

export interface SkillCategory {
  category: 'frontend' | 'backend' | 'database' | 'devops' | 'other';
  label: string;
  /** Nom d'icône Tabler (ex: "brand-react") */
  icon: string;
  /** Classe Tailwind bg- pour la couleur d'accent (ex: "bg-cyan-500") */
  color: string;
  skills: SkillItem[];
}
