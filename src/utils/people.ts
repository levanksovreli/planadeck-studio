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
