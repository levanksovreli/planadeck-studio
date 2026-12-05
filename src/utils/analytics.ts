import { KanbanBoardData } from '../types/models';

export interface AnalyticsBucket {
  id: string;
  label: string;
  count: number;
  percentage: number;
}

export interface KanbanAnalyticsSummary {
  totalTickets: number;
  byColumn: AnalyticsBucket[];
  byType: AnalyticsBucket[];
}

export function computePercentage(count: number, total: number): number {
  if (total <= 0 || count <= 0) return 0;
  return Math.round((count / total) * 1000) / 10;
}

export function computeKanbanAnalytics(board: KanbanBoardData): KanbanAnalyticsSummary {
  const totalTickets = board.tickets.length;
  const sortedColumns = [...board.columns].sort((a, b) => a.order - b.order);

  const byColumn: AnalyticsBucket[] = sortedColumns.map((col) => {
    const count = board.tickets.filter((t) => t.columnId === col.id).length;
    return {
      id: col.id,
      label: col.name,
      count,
      percentage: computePercentage(count, totalTickets),
    };
  });

  // Include all configured types plus any legacy/custom type present on tickets
  const typeSet = new Set<string>(board.ticketTypes);
  board.tickets.forEach((t) => typeSet.add(t.ticketType));

  const byType: AnalyticsBucket[] = Array.from(typeSet).map((typeName) => {
    const count = board.tickets.filter((t) => t.ticketType === typeName).length;
    return {
      id: typeName,
      label: typeName,
      count,
      percentage: computePercentage(count, totalTickets),
    };
  });

  return {
    totalTickets,
    byColumn,
    byType,
  };
}
