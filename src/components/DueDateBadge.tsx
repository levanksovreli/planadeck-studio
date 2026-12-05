import React from 'react';
import { Calendar } from 'lucide-react';
import { formatDueDateLabel, getDueDateStatus } from '../utils/dueDate';

interface DueDateBadgeProps {
  dueDate?: string | null;
}

export function DueDateBadge({ dueDate }: DueDateBadgeProps) {
  const status = getDueDateStatus(dueDate);
  if (status === 'none' || !dueDate) return null;

  const badgeStyle =
    status === 'overdue'
      ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
      : status === 'today'
        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300'
        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

  const label =
    status === 'today'
      ? `Today · ${formatDueDateLabel(dueDate)}`
      : formatDueDateLabel(dueDate);

  return (
    <span
      title={`Due ${dueDate}${status === 'overdue' ? ' (Overdue)' : status === 'today' ? ' (Due today)' : ''}`}
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${badgeStyle}`}
    >
      <Calendar className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
