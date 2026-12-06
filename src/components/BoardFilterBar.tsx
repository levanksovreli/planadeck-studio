import React from 'react';
import { CalendarClock, Search, X } from 'lucide-react';
import { PRIORITIES, Priority } from '../types/models';

export interface BoardFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  priorityFilter?: 'all' | Priority;
  onPriorityChange?: (value: 'all' | Priority) => void;
  typeFilter?: string;
  onTypeChange?: (value: string) => void;
  typeOptions?: string[];
  typeLabel?: string;
  assigneeFilter?: string;
  onAssigneeChange?: (value: string) => void;
  assigneeOptions?: string[];
  overdueOnly?: boolean;
  onOverdueToggle?: () => void;
  extraAction?: React.ReactNode;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export function BoardFilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search cards... (press /)',
  priorityFilter,
  onPriorityChange,
  typeFilter,
  onTypeChange,
  typeOptions,
  typeLabel = 'All types',
  assigneeFilter,
  onAssigneeChange,
  assigneeOptions,
  overdueOnly,
  onOverdueToggle,
  extraAction,
  onClearFilters,
  hasActiveFilters,
}: BoardFilterBarProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-white/[0.08] dark:bg-slate-900">
      <div className="relative w-full sm:w-auto sm:min-w-[200px] sm:flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
        <input
          id="board-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label="Search board"
          className="w-full rounded-lg border border-slate-200/80 bg-slate-50/60 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-slate-400 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-white/20 dark:focus:bg-slate-800 dark:focus-visible:ring-white/20"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition-colors duration-150 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {onPriorityChange && priorityFilter !== undefined && (
        <select
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value as 'all' | Priority)}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-200/80 bg-white py-1.5 pl-2.5 pr-7 text-xs font-medium text-slate-700 transition-colors duration-150 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-200 dark:focus:border-white/20 dark:focus-visible:ring-white/20"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      )}

      {onTypeChange && typeFilter !== undefined && typeOptions && (
        <select
          value={typeFilter}
          onChange={(e) => onTypeChange(e.target.value)}
          aria-label="Filter by type"
          className="rounded-lg border border-slate-200/80 bg-white py-1.5 pl-2.5 pr-7 text-xs font-medium text-slate-700 transition-colors duration-150 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-200 dark:focus:border-white/20 dark:focus-visible:ring-white/20"
        >
          <option value="all">{typeLabel}</option>
          {typeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      )}

      {onAssigneeChange && assigneeFilter !== undefined && (
        <select
          value={assigneeFilter}
          onChange={(e) => onAssigneeChange(e.target.value)}
          aria-label="Filter by assignee"
          className="rounded-lg border border-slate-200/80 bg-white py-1.5 pl-2.5 pr-7 text-xs font-medium text-slate-700 transition-colors duration-150 focus:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-200 dark:focus:border-white/20 dark:focus-visible:ring-white/20"
        >
          <option value="all">All assignees</option>
          <option value="unassigned">Unassigned</option>
          {(assigneeOptions ?? []).map((member) => (
            <option key={member} value={member}>
              {member}
            </option>
          ))}
        </select>
      )}

      {onOverdueToggle && overdueOnly !== undefined && (
        <button
          type="button"
          onClick={onOverdueToggle}
          aria-pressed={overdueOnly}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:focus-visible:ring-white/20 ${
            overdueOnly
              ? 'border-rose-300/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-300'
              : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5 shrink-0" />
          <span>Overdue</span>
        </button>
      )}

      {extraAction}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/20 whitespace-nowrap"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          <span>Clear filters</span>
        </button>
      )}
    </div>
  );
}

interface FilteredEmptyStateProps {
  message?: string;
  onClearFilters: () => void;
}

export function FilteredEmptyState({
  message = 'No items match your current filters.',
  onClearFilters,
}: FilteredEmptyStateProps) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-8 text-center text-xs text-slate-500 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-400">
      <span>{message}</span>
      <button
        type="button"
        onClick={onClearFilters}
        className="rounded font-medium text-slate-900 underline underline-offset-2 transition-colors duration-150 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-100 dark:hover:text-slate-300 dark:focus-visible:ring-white/25"
      >
        Clear filters
      </button>
    </div>
  );
}
