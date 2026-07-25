import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconCheck,
  IconMail,
  IconMapPin,
  IconQuote,
} from '@tabler/icons-react';

// ─── Constants ────────────────────────────────────────────────────────────────

const MISSION_TYPES = ['Freelance', 'CDI', 'Consulting'] as const;

const CONTACT_LINKS = [
  {
    Icon:    IconMail,
    label:   'Email direct',
    value:   'boubaker.dev@zohomail.com',
    href:    'mailto:boubaker.dev@zohomail.com',
    extern:  false,
  },
  {
    Icon:    IconBrandLinkedin,
    label:   'LinkedIn',
    value:   'linkedin.com/in/boubaker-dev',
    href:    'https://linkedin.com/in/boubaker-dev',
    extern:  true,
  },
  {
    Icon:    IconBrandGithub,
    label:   'GitHub',
    value:   'github.com/boubaker-dev',
    href:    'https://github.com/boubaker-dev',
    extern:  true,
  },
  {
    Icon:    IconMapPin,
    label:   'Localisation',
    value:   'Paris, FR · Remote OK',
    href:    null,
    extern:  false,
  },
] as const;

const ASPIRATIONS = [
  'Projets avec impact technique réel',
  'Équipes bienveillantes et autonomes',
  'Stack moderne (pas de legacy pur)',
  'Remote partiel ou total',
] as const;

const TESTIMONIAL = {
  quote:
    "Boubaker a livré une intégration FastAPI + pgvector en 4 semaines, avec une documentation claire et zéro incident en production. C'est le genre de collaborateur avec qui on renouvelle le contrat.",
  author: 'Sarah M.',
  role:   'CTO · Startup EdTech',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getAvailableFrom(): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })
    .format(new Date());
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const cardCls = 'rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900';

const headingCls = 'mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500';

// ─── Section components ───────────────────────────────────────────────────────

function AvailabilityCard({ availableFrom }: { availableFrom: string }) {
  return (
    <section className={cardCls} aria-labelledby="availability-heading">

      <h2 id="availability-heading" className={headingCls}>
        Disponibilité
      </h2>

      {/* Status row */}
      <div className="mb-4 flex items-center gap-3">
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
        </span>
        <p className="text-sm font-medium text-gray-900 dark:text-white">
          Disponible dès{' '}
          <span className="text-green-600 dark:text-green-400">{availableFrom}</span>
        </p>
      </div>

      {/* Mission types */}
      <div className="mb-4 flex flex-wrap gap-2" role="list" aria-label="Types de missions">
        {MISSION_TYPES.map((type) => (
          <span
            key={type}
            role="listitem"
            className="
              rounded-full border border-green-200 bg-green-50
              px-3 py-0.5 text-xs font-medium text-green-700
              dark:border-green-900/40 dark:bg-green-900/20 dark:text-green-400
            "
          >
            {type}
          </span>
        ))}
      </div>

      {/* Response time */}
      <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
        Délai de réponse ·{' '}
        <span className="font-medium text-gray-700 dark:text-gray-300">
          Sous 48h ouvrées en général
        </span>
      </p>

    </section>
  );
}

function ContactLinksCard() {
  return (
    <section className={cardCls} aria-labelledby="contact-links-heading">

      <h2 id="contact-links-heading" className={headingCls}>
        Me contacter
      </h2>

      <ul className="space-y-1">
        {CONTACT_LINKS.map(({ Icon, label, value, href, extern }) => {
          const inner = (
            <>
              <span
                className="
                  flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                  border border-gray-200 bg-gray-50 text-gray-500
                  transition-colors
                  group-hover:border-indigo-300 group-hover:bg-indigo-50 group-hover:text-indigo-600
                  dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400
                  dark:group-hover:border-indigo-700 dark:group-hover:bg-indigo-900/20 dark:group-hover:text-indigo-400
                "
              >
                <Icon size={15} stroke={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-gray-400 dark:text-gray-500">{label}</p>
                <p
                  className="
                    truncate text-sm font-medium text-gray-800
                    transition-colors group-hover:text-indigo-600
                    dark:text-gray-200 dark:group-hover:text-indigo-400
                  "
                >
                  {value}
                </p>
              </div>
            </>
          );

          const rowCls = `
            group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2
            transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/60
          `;

          return (
            <li key={label}>
              {href ? (
                <a
                  href={href}
                  target={extern ? '_blank' : undefined}
                  rel={extern ? 'noopener noreferrer' : undefined}
                  aria-label={`${label} : ${value}`}
                  className={rowCls}
                >
                  {inner}
                </a>
              ) : (
                <div className={rowCls} aria-label={`${label} : ${value}`}>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>

    </section>
  );
}

function AspirationsCard() {
  return (
    <section className={cardCls} aria-labelledby="aspirations-heading">

      <h2 id="aspirations-heading" className={headingCls}>
        Ce que je recherche
      </h2>

      <ul className="space-y-2.5">
        {ASPIRATIONS.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <span
              className="
                mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center
                rounded-full bg-indigo-100 dark:bg-indigo-900/30
              "
              aria-hidden="true"
            >
              <IconCheck size={11} stroke={3} className="text-indigo-600 dark:text-indigo-400" />
            </span>
            <span className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {item}
            </span>
          </li>
        ))}
      </ul>

    </section>
  );
}

function TestimonialCard() {
  return (
    <section className={cardCls} aria-labelledby="testimonial-heading">

      <h2 id="testimonial-heading" className={headingCls}>
        Ce qu&apos;on dit de moi
      </h2>

      <figure>
        <div className="mb-2 text-indigo-200 dark:text-indigo-900/60" aria-hidden="true">
          <IconQuote size={28} stroke={1.5} />
        </div>

        <blockquote>
          <p className="text-sm italic leading-relaxed text-gray-600 dark:text-gray-400">
            &ldquo;{TESTIMONIAL.quote}&rdquo;
          </p>
        </blockquote>

        <figcaption className="mt-4 flex items-center gap-3">
          <div
            className="
              flex h-8 w-8 shrink-0 items-center justify-center
              rounded-full bg-gradient-to-br from-indigo-400 to-violet-500
              text-xs font-bold text-white
            "
            aria-hidden="true"
          >
            {TESTIMONIAL.author.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {TESTIMONIAL.author}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {TESTIMONIAL.role}
            </p>
          </div>
        </figcaption>
      </figure>

    </section>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function ContactSidebar() {
  const availableFrom = getAvailableFrom();

  return (
    <aside className="flex flex-col gap-4" aria-label="Informations complémentaires">
      <AvailabilityCard availableFrom={availableFrom} />
      <ContactLinksCard />
      <AspirationsCard />
      <TestimonialCard />
    </aside>
  );
}
