import {
  IconCode,
  IconUsers,
  IconRocket,
  IconBulb,
} from '@tabler/icons-react';
import type { ElementType } from 'react';

// ─── Config ───────────────────────────────────────────────────────────────────

interface Value {
  Icon:        ElementType;
  iconBg:      string;
  iconColor:   string;
  cardBg:      string;
  title:       string;
  description: string;
}

const VALUES: Value[] = [
  {
    Icon:        IconCode,
    iconBg:      'bg-violet-100 dark:bg-violet-900/40',
    iconColor:   'text-violet-600 dark:text-violet-400',
    cardBg:      'bg-violet-50 dark:bg-violet-950/20 border-violet-100 dark:border-violet-900/50',
    title:       'Code maintenable',
    description:
      "Je privilégie la lisibilité et la testabilité sur la quantité de code produite. " +
      "Un module bien nommé, correctement découpé et couvert par des tests coûte moins cher à " +
      "faire évoluer qu'une solution brillante impossible à relire six mois plus tard.",
  },
  {
    Icon:        IconUsers,
    iconBg:      'bg-sky-100 dark:bg-sky-900/40',
    iconColor:   'text-sky-600 dark:text-sky-400',
    cardBg:      'bg-sky-50 dark:bg-sky-950/20 border-sky-100 dark:border-sky-900/50',
    title:       'Communication transparente',
    description:
      "Un projet réussi passe par une communication claire dès le premier jour. " +
      "Je pose les bonnes questions en amont, documente les décisions prises et " +
      "signale les blocages sans attendre — parce que les surprises en fin de sprint " +
      "coûtent toujours plus cher qu'un message envoyé tôt.",
  },
  {
    Icon:        IconRocket,
    iconBg:      'bg-emerald-100 dark:bg-emerald-900/40',
    iconColor:   'text-emerald-600 dark:text-emerald-400',
    cardBg:      'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50',
    title:       'Livraison continue',
    description:
      "Je travaille en cycles courts avec des démos régulières et des déploiements " +
      "fréquents en staging. Chaque incrément livré est fonctionnel et observable — " +
      "cela permet d'ajuster le cap rapidement plutôt que de découvrir les problèmes " +
      "en fin de projet.",
  },
  {
    Icon:        IconBulb,
    iconBg:      'bg-amber-100 dark:bg-amber-900/40',
    iconColor:   'text-amber-600 dark:text-amber-400',
    cardBg:      'bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/50',
    title:       'Curiosité technique',
    description:
      "Je consacre du temps à la veille et à l'expérimentation — nouveaux outils, " +
      "papiers de recherche, projets open-source. Cette curiosité me permet d'apporter " +
      "des solutions adaptées plutôt que de répliquer systématiquement les mêmes " +
      "patterns sur tous les projets.",
  },
];

// ─── ValueCard ────────────────────────────────────────────────────────────────

function ValueCard({ Icon, iconBg, iconColor, cardBg, title, description }: Value) {
  return (
    <div
      className={`flex flex-col gap-4 rounded-xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${cardBg}`}
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon size={24} stroke={1.75} className={iconColor} aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          {description}
        </p>
      </div>
    </div>
  );
}

// ─── WorkValues ───────────────────────────────────────────────────────────────

export default function WorkValues() {
  return (
    <section aria-labelledby="work-values-heading">
      <div className="mb-8 flex flex-col gap-2">
        <h2
          id="work-values-heading"
          className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl"
        >
          Comment je travaille
        </h2>
        <p className="text-base text-gray-500 dark:text-gray-400">
          Les principes qui guident mes choix au quotidien.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
        {VALUES.map((value) => (
          <ValueCard key={value.title} {...value} />
        ))}
      </div>
    </section>
  );
}
