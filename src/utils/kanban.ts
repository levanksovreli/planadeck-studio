import { KanbanBoardData, KanbanColumn, KanbanTicket } from '../types/models';

export function reorderByIndex<T extends { order: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= sorted.length ||
    toIndex >= sorted.length ||
    fromIndex === toIndex
  ) {
    return sorted;
  }
  const [moved] = sorted.splice(fromIndex, 1);
  sorted.splice(toIndex, 0, moved);
  return sorted.map((item, idx) => ({ ...item, order: idx }));
}

export function reorderKanbanColumns(
  columns: KanbanColumn[],
  columnId: string,
  direction: 'left' | 'right'
): KanbanColumn[] {
  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((c) => c.id === columnId);
  if (idx === -1) return sorted;
  const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
  return reorderByIndex(sorted, idx, targetIdx);
}

export function moveKanbanColumnById(
  columns: KanbanColumn[],
  sourceColumnId: string,
  targetColumnId: string
): KanbanColumn[] {
  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const fromIdx = sorted.findIndex((c) => c.id === sourceColumnId);
  const toIdx = sorted.findIndex((c) => c.id === targetColumnId);
  if (fromIdx === -1 || toIdx === -1) return sorted;
  return reorderByIndex(sorted, fromIdx, toIdx);
}

export function moveKanbanTicketToColumn(
  tickets: KanbanTicket[],
  ticketId: string,
  targetColumnId: string,
  nowIso: string = new Date().toISOString()
): KanbanTicket[] {
  const targetCount = tickets.filter(
    (t) => t.columnId === targetColumnId && t.id !== ticketId
  ).length;

  return tickets.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          columnId: targetColumnId,
          order: targetCount,
          updatedAt: nowIso,
        }
      : t
  );
}

export function addCustomTicketType(
  board: KanbanBoardData,
  rawTypeName: string
): KanbanBoardData {
  const trimmed = rawTypeName.trim();
  if (!trimmed) return board;
  const exists = board.ticketTypes.some(
    (t) => t.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) return board;
  return {
    ...board,
    ticketTypes: [...board.ticketTypes, trimmed],
  };
}
