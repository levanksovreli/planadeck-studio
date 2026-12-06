import React, { useId } from 'react';
import { UserPlus } from 'lucide-react';

interface AssigneeReporterFieldsProps {
  assignee: string;
  reporter: string;
  currentUserName: string;
  memberOptions?: string[];
  onAssigneeChange: (value: string) => void;
  onReporterChange: (value: string) => void;
  disabled?: boolean;
}

export function AssigneeReporterFields({
  assignee,
  reporter,
  currentUserName,
  memberOptions = [],
  onAssigneeChange,
  onReporterChange,
  disabled = false,
}: AssigneeReporterFieldsProps) {
  const assigneeId = useId();
  const reporterId = useId();
  const listId = useId();

  const suggestions = Array.from(
    new Set([currentUserName, ...memberOptions].map((s) => s.trim()).filter(Boolean))
  );

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={assigneeId}
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Assignee
          </label>
          {!disabled && currentUserName && assignee.trim() !== currentUserName && (
            <button
              type="button"
              onClick={() => onAssigneeChange(currentUserName)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <UserPlus className="h-3 w-3 shrink-0" />
              <span>Assign to me</span>
            </button>
          )}
        </div>
        <input
          id={assigneeId}
          type="text"
          list={listId}
          disabled={disabled}
          value={assignee}
          onChange={(e) => onAssigneeChange(e.target.value)}
          placeholder="Unassigned"
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={reporterId}
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Reporter
          </label>
          {!disabled && currentUserName && reporter.trim() !== currentUserName && (
            <button
              type="button"
              onClick={() => onReporterChange(currentUserName)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <span>Set to me</span>
            </button>
          )}
        </div>
        <input
          id={reporterId}
          type="text"
          list={listId}
          disabled={disabled}
          value={reporter}
          onChange={(e) => onReporterChange(e.target.value)}
          placeholder={currentUserName || 'Reporter'}
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
        />
      </div>
    </div>
  );
}
