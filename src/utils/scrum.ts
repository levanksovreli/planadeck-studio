import {
  SCRUM_STATUSES,
  ScrumBoardData,
  ScrumItem,
  SprintCompletionSnapshot,
} from '../types/models';

export function getScrumStatuses(board: ScrumBoardData): string[] {
  return board.statuses && board.statuses.length > 0
    ? board.statuses
    : [...SCRUM_STATUSES];
}

export function getScrumDoneStatus(statuses: string[]): string {
  const exactDone = statuses.find((s) => s.toLowerCase() === 'done');
  return exactDone ?? statuses[statuses.length - 1] ?? 'Done';
}

export function computeSprintCompletionPreview(
  sprintId: string,
  items: ScrumItem[],
  completedAt: string = new Date().toISOString(),
  statuses: string[] = [...SCRUM_STATUSES]
): SprintCompletionSnapshot {
  const doneStatus = getScrumDoneStatus(statuses);
  const sprintItems = items.filter((item) => item.sprintId === sprintId);
  const completedItems = sprintItems.filter(
    (item) => item.status === doneStatus
  );
  const unfinishedItems = sprintItems.filter(
    (item) => item.status !== doneStatus
  );

  const completedPoints = completedItems.reduce(
    (sum, item) =>
      sum + (Number.isFinite(item.storyPoints) ? item.storyPoints : 0),
    0
  );
  const unfinishedPoints = unfinishedItems.reduce(
    (sum, item) =>
      sum + (Number.isFinite(item.storyPoints) ? item.storyPoints : 0),
    0
  );

  return {
    completedCount: completedItems.length,
    completedPoints,
    unfinishedCount: unfinishedItems.length,
    unfinishedPoints,
    completedItemTitles: completedItems.map((i) => i.title),
    returnedItemTitles: unfinishedItems.map((i) => i.title),
    completedAt,
  };
}

/**
 * Completes an active sprint:
 * - Captures completion summary snapshot on the sprint
 * - Marks sprint status as 'completed'
 * - Returns all unfinished items (status !== doneStatus) to the Backlog (sprintId = null, status = firstStatus)
 * - Keeps completed items attached to the completed sprint for historical accuracy
 */
export function completeSprintTransition(
  board: ScrumBoardData,
  sprintId: string,
  completedAt: string = new Date().toISOString()
): ScrumBoardData {
  const sprint = board.sprints.find((s) => s.id === sprintId);
  if (!sprint) return board;

  const statuses = getScrumStatuses(board);
  const firstStatus = statuses[0] ?? 'To Do';
  const doneStatus = getScrumDoneStatus(statuses);
  const summary = computeSprintCompletionPreview(
    sprintId,
    board.items,
    completedAt,
    statuses
  );

  const updatedSprints = board.sprints.map((s) =>
    s.id === sprintId
      ? {
          ...s,
          status: 'completed' as const,
          completedAt,
          summary,
        }
      : s
  );

  const updatedItems = board.items.map((item) => {
    if (item.sprintId !== sprintId) return item;
    if (item.status === doneStatus) return item;
    return {
      ...item,
      sprintId: null,
      status: firstStatus,
      updatedAt: completedAt,
    };
  });

  return {
    ...board,
    sprints: updatedSprints,
    items: updatedItems,
  };
}
