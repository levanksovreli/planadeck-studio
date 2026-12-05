import React from 'react';
import {
  ArrowRight,
  Columns3,
  Compass,
  Layers,
  ListChecks,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  BOARD_LABELS,
  BoardKind,
  TRACK_LABELS,
  Workspace,
} from '../types/models';

interface EmptyHomeViewProps {
  accountWorkspaceName: string;
  workspaces: Workspace[];
  canEdit: boolean;
  onOpenCreate: (presetKind?: BoardKind) => void;
  onSelectWorkspace: (id: string) => void;
  onDeleteWorkspace: (id: string) => void;
}

function getWorkspaceSummaryText(ws: Workspace): string {
  switch (ws.kind) {
    case 'kanban':
      return `${ws.data.columns.length} columns · ${ws.data.tickets.length} tickets`;
    case 'scrum': {
      const activeSprint = ws.data.sprints.find((s) => s.status === 'active');
      return `${ws.data.items.length} items · ${
        activeSprint
          ? `Active: ${activeSprint.name}`
          : `${ws.data.sprints.length} sprints`
      }`;
    }
    case 'discovery':
      return `${ws.data.items.length} discovery items`;
    case 'custom_product':
      return `${ws.data.stages.length} stages · ${ws.data.items.length} items`;
  }
}

export function EmptyHomeView({
  accountWorkspaceName,
  workspaces,
  canEdit,
  onOpenCreate,
  onSelectWorkspace,
  onDeleteWorkspace,
}: EmptyHomeViewProps) {
  if (workspaces.length === 0) {
    return (
      <main className="mx-auto max-w-4xl overflow-x-hidden px-4 py-10 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {accountWorkspaceName} · PlanaDeck Studio
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance] dark:text-white">
            Start your workspace from a clean slate
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            PlanaDeck Studio begins with no sample projects or fake tickets.
            Pick a Project Management or Product Management workflow to start
            with ready-to-use, customizable columns.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => onOpenCreate()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:outline-slate-200"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Create Workspace</span>
            </button>
          </div>
        </div>

        {/* Clean 2-Track Directory */}
        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 sm:mt-12 md:grid-cols-2 dark:border-slate-800">
          {/* Track 1: Project Management */}
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              01. Project Management
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Deliver work cleanly with customizable Kanban or lightweight Scrum.
            </p>
            <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onOpenCreate('kanban')}
                className="group flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50 first:rounded-t-xl dark:hover:bg-slate-800/70"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Columns3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-white" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Minimal Kanban
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Custom columns, tickets, list view, simple analytics, and
                      grouped CSV export.
                    </p>
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:text-slate-600 dark:group-hover:text-slate-300" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCreate('scrum')}
                className="group flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50 last:rounded-b-xl dark:hover:bg-slate-800/70"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-white" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Scrum Board
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Backlog prioritization, sprint planning, active sprint
                      board, and completion summary.
                    </p>
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:text-slate-600 dark:group-hover:text-slate-300" />
              </button>
            </div>
          </div>

          {/* Track 2: Product Management */}
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              02. Product Management
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Capture user discovery or shape your own custom product board.
            </p>
            <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onOpenCreate('discovery')}
                className="group flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50 first:rounded-t-xl dark:hover:bg-slate-800/70"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Compass className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-white" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Discovery
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Track problems, user insights, validation status, and
                      concrete next steps.
                    </p>
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:text-slate-600 dark:group-hover:text-slate-300" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCreate('custom_product')}
                className="group flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50 last:rounded-b-xl dark:hover:bg-slate-800/70"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-white" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Custom Product Board
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Design your own stages, custom tags, and custom fields for
                      any workflow.
                    </p>
                  </div>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:text-slate-600 dark:group-hover:text-slate-300" />
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl overflow-x-hidden px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            PlanaDeck Studio
          </div>
          <h1 className="mt-0.5 truncate font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {accountWorkspaceName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums dark:text-slate-400">
            {workspaces.length} {workspaces.length === 1 ? 'board' : 'boards'}{' '}
            saved
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenCreate()}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Workspace</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {workspaces.map((ws) => (
          <div
            key={ws.id}
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
                  <span>{TRACK_LABELS[ws.track]}</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{BOARD_LABELS[ws.kind]}</span>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteWorkspace(ws.id)}
                    aria-label={`Delete workspace ${ws.name}`}
                    className="inline-flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </div>
              <h2 className="mt-2 truncate font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {ws.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {getWorkspaceSummaryText(ws)}
              </p>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onSelectWorkspace(ws.id)}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-900 transition-colors hover:text-slate-600 dark:text-slate-100 dark:hover:text-slate-300"
              >
                <span>Open Board</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
