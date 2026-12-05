import React from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { ScrumSprint, SprintCompletionSnapshot } from '../../types/models';
import { Modal } from '../Modal';

interface CompleteSprintModalProps {
  open: boolean;
  sprint: ScrumSprint | null;
  preview: SprintCompletionSnapshot | null;
  onClose: () => void;
  onConfirmComplete: () => void;
}

export function CompleteSprintModal({
  open,
  sprint,
  preview,
  onClose,
  onConfirmComplete,
}: CompleteSprintModalProps) {
  if (!sprint || !preview) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Complete ${sprint.name}`}
      description="Review sprint outcomes. Any unfinished items will automatically return to the Backlog."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/60">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Completed</span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-emerald-950 tabular-nums dark:text-emerald-100">
              {preview.completedCount}
            </div>
            <div className="mt-0.5 font-mono text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {preview.completedPoints} pts
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/60">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Return to Backlog</span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-amber-950 tabular-nums dark:text-amber-100">
              {preview.unfinishedCount}
            </div>
            <div className="mt-0.5 font-mono text-xs text-amber-800 tabular-nums dark:text-amber-300">
              {preview.unfinishedPoints} pts
            </div>
          </div>
        </div>

        {preview.returnedItemTitles.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
              Moving back to Backlog (status reset to To Do):
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
              {preview.returnedItemTitles.map((title, idx) => (
                <li key={`${title}-${idx}`}>{title}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmComplete();
              onClose();
            }}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Complete Sprint
          </button>
        </div>
      </div>
    </Modal>
  );
}
