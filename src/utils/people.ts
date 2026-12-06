import type { Workspace } from '../types/models';

/**
 * Shared helpers for ticket Assignee and Reporter fields across boards.
 */

export function collectWorkspaceMembers(
  currentUserName: string,
  items: ReadonlyArray<{ assignee?: string; reporter?: string }>
): string[] {
  const seen = new Set<string>();
  const trimmedCurrent = currentUserName.trim();
  if (trimmedCurrent) {
    seen.add(trimmedCurrent);
  }
  for (const item of items) {
    const a = item.assignee?.trim();
    if (a) seen.add(a);
    const r = item.reporter?.trim();
    if (r) seen.add(r);
  }
  return Array.from(seen).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );
}

export function matchesAssigneeFilter(
  assignee: string | undefined,
  filterValue: string
): boolean {
  if (!filterValue || filterValue === 'all') return true;
  const trimmed = assignee?.trim() ?? '';
  if (filterValue === 'unassigned') return trimmed === '';
  return trimmed === filterValue;
}

function backfillItemReporter<T extends { reporter?: string }>(
  item: T,
  defaultReporter: string
): T {
  if (item.reporter?.trim()) return item;
  return { ...item, reporter: defaultReporter };
}

/**
 * Backfills missing `reporter` on legacy tickets/items to the current user,
 * while preserving any existing or manually edited `reporter` value.
 */
export function backfillMissingReporters(
  workspaces: Workspace[],
  defaultReporter: string
): Workspace[] {
  const fallback = defaultReporter.trim();
  if (!fallback) return workspaces;

  return workspaces.map((ws) => {
    if (ws.kind === 'kanban') {
      const hasMissing = ws.data.tickets.some((t) => !t.reporter?.trim());
      if (!hasMissing) return ws;
      return {
        ...ws,
        data: {
          ...ws.data,
          tickets: ws.data.tickets.map((t) =>
            backfillItemReporter(t, fallback)
          ),
        },
      };
    }
    if (ws.kind === 'scrum') {
      const hasMissing = ws.data.items.some((i) => !i.reporter?.trim());
      if (!hasMissing) return ws;
      return {
        ...ws,
        data: {
          ...ws.data,
          items: ws.data.items.map((i) => backfillItemReporter(i, fallback)),
        },
      };
    }
    if (ws.kind === 'discovery') {
      const hasMissing = ws.data.items.some((i) => !i.reporter?.trim());
      if (!hasMissing) return ws;
      return {
        ...ws,
        data: {
          ...ws.data,
          items: ws.data.items.map((i) => backfillItemReporter(i, fallback)),
        },
      };
    }
    const hasMissing = ws.data.items.some((i) => !i.reporter?.trim());
    if (!hasMissing) return ws;
    return {
      ...ws,
      data: {
        ...ws.data,
        items: ws.data.items.map((i) => backfillItemReporter(i, fallback)),
      },
    };
  });
}
