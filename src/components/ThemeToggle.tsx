import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode, useTheme } from '../utils/theme';

const THEME_META: Record<
  ThemeMode,
  { label: string; nextLabel: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  light: {
    label: 'Light',
    nextLabel: 'Switch to Dark theme',
    Icon: Sun,
  },
  dark: {
    label: 'Dark',
    nextLabel: 'Switch to System theme',
    Icon: Moon,
  },
  system: {
    label: 'System',
    nextLabel: 'Switch to Light theme',
    Icon: Monitor,
  },
};

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { theme, cycleTheme } = useTheme();
  const { label, nextLabel, Icon } = THEME_META[theme];

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`Theme: ${label} (${nextLabel})`}
      aria-label={`Theme: ${label}. ${nextLabel}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/25 ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className={compact ? 'hidden sm:inline' : 'inline'}>{label}</span>
    </button>
  );
}
