import React from 'react';
import {
  ArrowRight,
  Compass,
  FolderKanban,
  Layers,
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
    const starterOptions: ReadonlyArray<{
      kind: BoardKind;
      title: string;
      description: string;
      Icon: React.ComponentType<{ className?: string }>;
    }> = [
      {
        kind: 'kanban',
        title: 'Kanban Board',
        description: 'Visual columns for daily flow, tasks, and delivery.',
        Icon: FolderKanban,
      },
      {
        kind: 'scrum',
        title: 'Scrum Sprint',
        description: 'Structured backlog and sprint planning for iterations.',
        Icon: Layers,
      },
      {
        kind: 'discovery',
        title: 'Product Discovery',
        description: 'Capture opportunities, hypotheses, and validation.',
        Icon: Compass,
      },
    ];

    return (
      <main className="mx-auto flex min-h-[calc(100vh-8.5rem)] max-w-3xl flex-col items-center justify-center overflow-x-hidden px-4 py-12 text-center sm:px-6 sm:py-16">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {accountWorkspaceName} · PlanaDeck Studio
        </div>
        <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance] dark:text-white">
          Start your studio from a clean slate
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Calm Kanban boards, Scrum sprints, and Product Discovery in one studio
          - built for solo work today and shared company workspaces as you grow.
        </p>

        <div className="mt-8 grid w-full grid-cols-1 gap-3.5 text-left sm:grid-cols-3">
          {starterOptions.map(({ kind, title, description, Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => onOpenCreate(kind)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300 hover:bg-slate-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/60 dark:focus-visible:outline-slate-200"
            >
              <div>
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Icon className="h-4 w-4 shrink-0" />
                </div>
                <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 dark:text-slate-100">
                <span>Create</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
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
          <span>New Studio</span>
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
                    aria-label={`Delete studio ${ws.name}`}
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
