import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { KanbanBoardData } from '../../types/models';
import { computeKanbanAnalytics } from '../../utils/analytics';

interface KanbanAnalyticsViewProps {
  board: KanbanBoardData;
}

export function KanbanAnalyticsView({ board }: KanbanAnalyticsViewProps) {
  const analytics = useMemo(() => computeKanbanAnalytics(board), [board]);
  const usedTypeCount = useMemo(
    () => analytics.byType.filter((t) => t.count > 0).length,
    [analytics.byType]
  );

  if (analytics.totalTickets === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <BarChart3 className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          No analytics yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add columns and tickets to see counts and percentages by column and
          ticket type.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top summary row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Tickets
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {analytics.totalTickets}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Columns
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {board.columns.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ticket Types Used
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {usedTypeCount}
          </div>
        </div>
      </div>

      {/* Breakdown grids */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* By Column */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tickets by Column
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Distribution across your current workflow stages
          </p>

          <div className="mt-5 space-y-4">
            {analytics.byColumn.map((bucket) => (
              <div key={bucket.id}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="font-medium text-slate-800 truncate dark:text-slate-200">
                    {bucket.label}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {bucket.count} ({bucket.percentage}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all duration-200 dark:bg-slate-100"
                    style={{ width: `${bucket.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* By Ticket Type */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Tickets by Type
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Mix of tasks, bugs, features, and custom types
          </p>

          <div className="mt-5 space-y-4">
            {analytics.byType.map((bucket) => (
              <div key={bucket.id}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="font-medium text-slate-800 truncate dark:text-slate-200">
                    {bucket.label}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {bucket.count} ({bucket.percentage}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-700 transition-all duration-200 dark:bg-blue-500"
                    style={{ width: `${bucket.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
