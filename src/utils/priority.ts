import { DEFAULT_PRIORITY, PRIORITIES, Priority } from '../types/models';

export { DEFAULT_PRIORITY, PRIORITIES };

/**
 * Normalizes any raw, missing, empty, or legacy priority value to one of
 * Low, Medium, High, or Critical, defaulting to 'Low'.
 */
export function normalizePriority(value: unknown): Priority {
  if (typeof value !== 'string') return DEFAULT_PRIORITY;
  const trimmed = value.trim().toLowerCase();
  switch (trimmed) {
    case 'critical':
      return 'Critical';
    case 'high':
      return 'High';
    case 'medium':
      return 'Medium';
    case 'low':
      return 'Low';
    default:
      return DEFAULT_PRIORITY;
  }
}

export function priorityColorClass(priority: Priority): string {
  switch (normalizePriority(priority)) {
    case 'Critical':
      return 'text-red-700 font-semibold dark:text-red-400';
    case 'High':
      return 'text-orange-700 font-medium dark:text-orange-400';
    case 'Medium':
      return 'text-amber-700 font-medium dark:text-amber-400';
    case 'Low':
      return 'text-slate-500 dark:text-slate-400';
  }
}

export function priorityDotClass(priority: Priority): string {
  switch (normalizePriority(priority)) {
    case 'Critical':
      return 'bg-red-600 dark:bg-red-500';
    case 'High':
      return 'bg-orange-500 dark:bg-orange-400';
    case 'Medium':
      return 'bg-amber-400 dark:bg-amber-400';
    case 'Low':
      return 'bg-slate-400 dark:bg-slate-500';
  }
}
