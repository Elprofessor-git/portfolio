import { TechStack } from '@/types/project';

interface StackBadgeProps {
  tech: TechStack;
}

/** Badge coloré pour une technologie du stack */
export default function StackBadge({ tech }: StackBadgeProps) {
  const badge = (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors"
      style={
        tech.color
          ? {
              borderColor: `${tech.color}55`,
              backgroundColor: `${tech.color}15`,
              color: tech.color,
            }
          : undefined
      }
    >
      {tech.iconUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tech.iconUrl}
          alt=""
          aria-hidden="true"
          className="h-4 w-4 object-contain"
        />
      )}
      {tech.name}
    </span>
  );

  if (tech.docsUrl) {
    return (
      <a
        href={tech.docsUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Voir la doc ${tech.name}`}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded-full"
      >
        {badge}
      </a>
    );
  }

  return badge;
}
