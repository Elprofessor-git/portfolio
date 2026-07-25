import type { TimelineItem, SkillCategory } from '@/types/about';

// ─── Timeline ─────────────────────────────────────────────────────────────────

export const timeline: TimelineItem[] = [
  {
    id: 'exp-fullstack-2023',
    type: 'experience',
    title: 'Développeur Full-Stack',
    organization: 'Freelance',
    location: 'Remote',
    period: { start: '2023-01', end: 'present' },
    description:
      "Conception et développement de solutions web sur mesure pour des clients variés (startups, PME). " +
      "Architecture d'APIs REST avec FastAPI, frontends réactifs en Next.js, déploiement sur VPS et cloud.",
    highlights: [
      'Livraison de 6+ projets end-to-end en production',
      'Mise en place de pipelines CI/CD avec GitHub Actions',
      'Intégration de recherche sémantique via pgvector + OpenAI Embeddings',
      'Réduction du temps de chargement de 40 % grâce à ISR et CDN Cloudflare',
    ],
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'pgvector', 'Docker', 'Tailwind'],
  },
  {
    id: 'exp-backend-2021',
    type: 'experience',
    title: 'Développeur Back-End',
    organization: 'Agence Digital Plus',
    location: 'Tunis, TN · Hybrid',
    period: { start: '2021-06', end: '2022-12' },
    description:
      "Développement et maintenance d'APIs REST pour des plateformes e-commerce et SaaS B2B. " +
      "Participation aux revues de code, rédaction de tests d'intégration et optimisation des requêtes SQL.",
    highlights: [
      "Refactoring d'un monolithe Django vers une architecture microservices",
      'Implémentation d\'un système de notifications temps réel (WebSocket)',
      'Optimisation de requêtes PostgreSQL — gain de 60 % sur les temps de réponse',
    ],
    stack: ['Django', 'Django REST Framework', 'PostgreSQL', 'Redis', 'Celery'],
  },
  {
    id: 'edu-master-2021',
    type: 'education',
    title: 'Master Génie Logiciel',
    organization: "ESPRIT — École Supérieure Privée d'Ingénierie",
    location: 'Tunis, TN',
    period: { start: '2019-09', end: '2021-06' },
    description:
      "Formation orientée architecture logicielle, génie des systèmes distribués et intelligence artificielle. " +
      "Mémoire de fin d'études portant sur la détection d'anomalies dans les séries temporelles via LSTM.",
    highlights: [
      'Mention Bien — classé 3e de promotion',
      "Projet de fin d'études : anomaly detection avec PyTorch + FastAPI",
      'Encadrement de TD pour les étudiants de Licence (algorithmique)',
    ],
    stack: ['Python', 'PyTorch', 'Scikit-learn', 'FastAPI', 'Java EE'],
  },
  {
    id: 'ach-aws-2022',
    type: 'achievement',
    title: 'AWS Certified Developer – Associate',
    organization: 'Amazon Web Services',
    location: 'En ligne',
    period: { start: '2022-09', end: '2025-09' },
    description:
      "Certification validant les compétences de déploiement, de sécurisation et de monitoring d'applications " +
      "sur AWS — EC2, Lambda, RDS, S3, CloudWatch, IAM.",
    highlights: [
      'Score : 842 / 1000',
      'Maîtrise de l\'architecture serverless avec Lambda + API Gateway',
    ],
    stack: ['AWS EC2', 'AWS Lambda', 'AWS RDS', 'S3', 'CloudWatch', 'IAM'],
  },
  {
    id: 'edu-licence-2019',
    type: 'education',
    title: 'Licence Informatique',
    organization: "Institut Supérieur d'Informatique",
    location: 'Tunis, TN',
    period: { start: '2016-09', end: '2019-06' },
    description:
      "Fondamentaux de l'informatique : algorithmique, structures de données, bases de données relationnelles, " +
      "développement web et systèmes d'exploitation.",
    highlights: [
      'Projet de fin de cycle : application de gestion de bibliothèque (Spring Boot + Angular)',
      'Participation au concours national IICPC 2018',
    ],
    stack: ['Java', 'Spring Boot', 'Angular', 'MySQL', 'C'],
  },
];

// ─── Skills (fallback statique) ───────────────────────────────────────────────
//
// Ces données sont utilisées quand l'API FastAPI (GET /skills) est indisponible.
// La version dynamique est chargée via lib/api.ts → getSkills().

export const skillCategories: SkillCategory[] = [
  {
    category: 'frontend',
    label: 'Frontend',
    icon: 'brand-react',
    color: 'bg-cyan-500',
    skills: [
      { name: 'React', level: 5, icon: 'brand-react', years: 4 },
      { name: 'Next.js', level: 5, icon: 'brand-nextjs', years: 3 },
      { name: 'TypeScript', level: 4, icon: 'brand-typescript', years: 3 },
      { name: 'Tailwind CSS', level: 5, icon: 'brand-tailwind', years: 3 },
      { name: 'Framer Motion', level: 3, years: 2 },
    ],
  },
  {
    category: 'backend',
    label: 'Backend',
    icon: 'server',
    color: 'bg-emerald-500',
    skills: [
      { name: 'Python', level: 5, icon: 'brand-python', years: 5 },
      { name: 'FastAPI', level: 5, years: 3 },
      { name: 'Django', level: 4, years: 3 },
      { name: 'Node.js', level: 3, icon: 'brand-nodejs', years: 2 },
      { name: 'REST API', level: 5, years: 5 },
    ],
  },
  {
    category: 'database',
    label: 'Bases de données',
    icon: 'database',
    color: 'bg-violet-500',
    skills: [
      { name: 'PostgreSQL', level: 5, years: 4 },
      { name: 'pgvector', level: 4, years: 2 },
      { name: 'Redis', level: 3, years: 2 },
      { name: 'MySQL', level: 3, years: 3 },
    ],
  },
  {
    category: 'devops',
    label: 'DevOps & Cloud',
    icon: 'cloud',
    color: 'bg-orange-500',
    skills: [
      { name: 'Docker', level: 4, icon: 'brand-docker', years: 3 },
      { name: 'GitHub Actions', level: 4, icon: 'brand-github', years: 3 },
      { name: 'AWS', level: 3, icon: 'brand-aws', years: 2 },
      { name: 'Linux', level: 4, years: 5 },
    ],
  },
  {
    category: 'other',
    label: 'Autres',
    icon: 'tool',
    color: 'bg-slate-500',
    skills: [
      { name: 'Git', level: 5, icon: 'brand-git', years: 6 },
      { name: 'OpenAI API', level: 4, years: 2 },
      { name: 'LangChain', level: 3, years: 1 },
      { name: 'PyTorch', level: 3, years: 2 },
    ],
  },
];
