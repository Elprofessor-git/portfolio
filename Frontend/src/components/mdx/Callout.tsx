import React from 'react';
import {
  IconInfoCircle,
  IconAlertTriangle,
  IconBulb,
  IconAlertOctagon,
  type TablerIcon,
} from '@tabler/icons-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CalloutType = 'info' | 'warning' | 'tip' | 'danger';

interface CalloutProps {
  type?: CalloutType;
  title?: string;
  children: React.ReactNode;
}

// ─── Config par type ──────────────────────────────────────────────────────────

interface CalloutConfig {
  label: string;
  containerClass: string;
  iconClass: string;
  titleClass: string;
  Icon: TablerIcon;
}

const CONFIGS: Record<CalloutType, CalloutConfig> = {
  info: {
    label: 'Information',
    containerClass: 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40',
    iconClass:      'text-blue-500 dark:text-blue-400',
    titleClass:     'text-blue-800 dark:text-blue-300',
    Icon:           IconInfoCircle,
  },
  warning: {
    label: 'Attention',
    containerClass: 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40',
    iconClass:      'text-amber-500 dark:text-amber-400',
    titleClass:     'text-amber-800 dark:text-amber-300',
    Icon:           IconAlertTriangle,
  },
  tip: {
    label: 'Astuce',
    containerClass: 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
    iconClass:      'text-emerald-500 dark:text-emerald-400',
    titleClass:     'text-emerald-800 dark:text-emerald-300',
    Icon:           IconBulb,
  },
  danger: {
    label: 'Danger',
    containerClass: 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40',
    iconClass:      'text-red-500 dark:text-red-400',
    titleClass:     'text-red-800 dark:text-red-300',
    Icon:           IconAlertOctagon,
  },
};

// ─── Composant ────────────────────────────────────────────────────────────────

export default function Callout({ type = 'info', title, children }: CalloutProps) {
  const { label, containerClass, iconClass, titleClass, Icon } = CONFIGS[type];

  return (
    <aside
      role="note"
      aria-label={title ?? label}
      className={`my-6 flex gap-3 rounded-lg border p-4 ${containerClass}`}
    >
      <span className={`mt-0.5 shrink-0 ${iconClass}`}>
        <Icon size={20} aria-hidden />
      </span>

      <div className="min-w-0 flex-1 text-sm">
        <p className={`mb-1 font-semibold ${titleClass}`}>
          {title ?? label}
        </p>
        <div className="text-gray-700 dark:text-gray-300 [&>p]:m-0">
          {children}
        </div>
      </div>
    </aside>
  );
}
