import {
  BOARD_LABELS,
  CustomProductBoardData,
  DiscoveryBoardData,
  KanbanBoardData,
  TRACK_LABELS,
  TicketAttachment,
  Workspace,
} from '../types/models';

function formatAttachmentsSummary(
  attachments?: TicketAttachment[]
): string {
  if (!attachments || attachments.length === 0) return '';
  return attachments
    .map((att) => (att.url ? `${att.name} (${att.url})` : att.name))
    .join('; ');
}

/**
 * Escapes a value according to RFC 4180 CSV rules.
 */
export function escapeCsvCell(
  value: string | number | null | undefined
): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(',');
}

/**
 * Generates CSV for Minimal Kanban organized/grouped by column order:
 * Column Order, Column Name, Ticket ID, Title, Type, Priority, Due Date, Description, Attachments
 */
export function generateKanbanCsv(board: KanbanBoardData): string {
  const customFields = board.customFields ?? [];
  const headers = [
    'Column Order',
    'Column Name',
    'Ticket ID',
    'Title',
    'Type',
    'Priority',
    'Assignee',
    'Reporter',
    'Due Date',
    'Description',
    'Attachments',
    ...customFields.map((f) => f.name),
  ];

  const sortedColumns = [...board.columns].sort((a, b) => a.order - b.order);
  const rows: string[] = [toCsvRow(headers)];

  sortedColumns.forEach((column, idx) => {
    const columnOrder = idx + 1;
    const columnTickets = board.tickets
      .filter((t) => t.columnId === column.id)
      .sort((a, b) => a.order - b.order);

    columnTickets.forEach((ticket) => {
      rows.push(
        toCsvRow([
          columnOrder,
          column.name,
          ticket.ticketKey,
          ticket.title,
          ticket.ticketType,
          ticket.priority,
          ticket.assignee ?? '',
          ticket.reporter ?? '',
          ticket.dueDate ?? '',
          ticket.description,
          formatAttachmentsSummary(ticket.attachments),
          ...customFields.map((f) => ticket.customValues?.[f.id] ?? ''),
        ])
      );
    });
  });

  return rows.join('\r\n');
}

export function generateDiscoveryCsv(board: DiscoveryBoardData): string {
  const customFields = board.customFields ?? [];
  const headers = [
    'Problem / Opportunity',
    'User Insight / Evidence',
    'Status',
    'Next Step',
    'Assignee',
    'Reporter',
    ...customFields.map((f) => f.name),
  ];
  const rows: string[] = [toCsvRow(headers)];
  board.items.forEach((item) => {
    rows.push(
      toCsvRow([
        item.problemOrOpportunity,
        item.insightOrEvidence,
        item.status,
        item.nextStep,
        item.assignee ?? '',
        item.reporter ?? '',
        ...customFields.map((f) => item.customValues?.[f.id] ?? ''),
      ])
    );
  });
  return rows.join('\r\n');
}

export function generateCustomProductCsv(
  board: CustomProductBoardData
): string {
  const sortedStages = [...board.stages].sort((a, b) => a.order - b.order);
  const headers = [
    'Stage Order',
    'Stage Name',
    'Title',
    'Description',
    'Assignee',
    'Reporter',
    'Tags',
    ...board.customFields.map((f) => f.name),
  ];

  const rows: string[] = [toCsvRow(headers)];
  sortedStages.forEach((stage, idx) => {
    const stageItems = board.items
      .filter((item) => item.stageId === stage.id)
      .sort((a, b) => a.order - b.order);

    stageItems.forEach((item) => {
      rows.push(
        toCsvRow([
          idx + 1,
          stage.name,
          item.title,
          item.description,
          item.assignee ?? '',
          item.reporter ?? '',
          item.tags.join('; '),
          ...board.customFields.map((f) => item.customValues[f.id] ?? ''),
        ])
      );
    });
  });

  return rows.join('\r\n');
}

/**
 * Generates a complete account-wide CSV export across all workspaces and board types
 * so users can download 100% of their workspace data at any time (including after trial expiration).
 */
export function generateAllWorkspacesCsv(workspaces: Workspace[]): string {
  const headers = [
    'Board Name',
    'Track',
    'Board Type',
    'Column / Stage / Sprint',
    'Status',
    'Item ID',
    'Title / Problem',
    'Item Type',
    'Priority',
    'Due Date',
    'Story Points',
    'Tags',
    'Description / Evidence',
    'Notes / Next Step',
    'Custom Fields',
    'Attachments',
    'Updated At',
  ];

  const rows: string[] = [toCsvRow(headers)];

  for (const ws of workspaces) {
    const trackLabel = TRACK_LABELS[ws.track];
    const kindLabel = BOARD_LABELS[ws.kind];

    if (ws.kind === 'kanban') {
      const colMap = new Map(ws.data.columns.map((c) => [c.id, c]));
      const sortedTickets = [...ws.data.tickets].sort((a, b) => {
        const orderA = colMap.get(a.columnId)?.order ?? 0;
        const orderB = colMap.get(b.columnId)?.order ?? 0;
        return orderA !== orderB ? orderA - orderB : a.order - b.order;
      });

      if (sortedTickets.length === 0) {
        rows.push(
          toCsvRow([
            ws.name,
            trackLabel,
            kindLabel,
            ws.data.columns.map((c) => c.name).join(' | '),
            '',
            '',
            '(Empty board)',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            ws.updatedAt,
          ])
        );
      } else {
        for (const t of sortedTickets) {
          const colName = colMap.get(t.columnId)?.name ?? 'Unassigned';
          rows.push(
            toCsvRow([
              ws.name,
              trackLabel,
              kindLabel,
              colName,
              colName,
              t.ticketKey,
              t.title,
              t.ticketType,
              t.priority,
              t.dueDate ?? '',
              '',
              '',
              t.description,
              t.notes,
              '',
              formatAttachmentsSummary(t.attachments),
              t.updatedAt,
            ])
          );
        }
      }
    } else if (ws.kind === 'scrum') {
      const sprintMap = new Map(ws.data.sprints.map((s) => [s.id, s.name]));
      if (ws.data.items.length === 0) {
        rows.push(
          toCsvRow([
            ws.name,
            trackLabel,
            kindLabel,
            'Backlog',
            '',
            '',
            '(Empty board)',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            ws.updatedAt,
          ])
        );
      } else {
        for (const item of ws.data.items) {
          const placement = item.sprintId
            ? (sprintMap.get(item.sprintId) ?? 'Sprint')
            : 'Backlog';
          rows.push(
            toCsvRow([
              ws.name,
              trackLabel,
              kindLabel,
              placement,
              item.status,
              item.itemKey,
              item.title,
              item.itemType,
              item.priority,
              item.dueDate ?? '',
              item.storyPoints,
              '',
              '',
              item.notes,
              '',
              formatAttachmentsSummary(item.attachments),
              item.updatedAt,
            ])
          );
        }
      }
    } else if (ws.kind === 'discovery') {
      if (ws.data.items.length === 0) {
        rows.push(
          toCsvRow([
            ws.name,
            trackLabel,
            kindLabel,
            (ws.data.statuses ?? []).join(' | '),
            '',
            '',
            '(Empty board)',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            ws.updatedAt,
          ])
        );
      } else {
        for (const item of ws.data.items) {
          rows.push(
            toCsvRow([
              ws.name,
              trackLabel,
              kindLabel,
              item.status,
              item.status,
              item.id,
              item.problemOrOpportunity,
              'Discovery',
              '',
              '',
              '',
              '',
              item.insightOrEvidence,
              item.nextStep,
              '',
              '',
              item.updatedAt,
            ])
          );
        }
      }
    } else if (ws.kind === 'custom_product') {
      const stageMap = new Map(ws.data.stages.map((s) => [s.id, s]));
      const sortedItems = [...ws.data.items].sort((a, b) => {
        const orderA = stageMap.get(a.stageId)?.order ?? 0;
        const orderB = stageMap.get(b.stageId)?.order ?? 0;
        return orderA !== orderB ? orderA - orderB : a.order - b.order;
      });

      if (sortedItems.length === 0) {
        rows.push(
          toCsvRow([
            ws.name,
            trackLabel,
            kindLabel,
            ws.data.stages.map((s) => s.name).join(' | '),
            '',
            '',
            '(Empty board)',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            ws.updatedAt,
          ])
        );
      } else {
        for (const item of sortedItems) {
          const stageName = stageMap.get(item.stageId)?.name ?? 'Unassigned';
          const customPairs = ws.data.customFields
            .map((f) => {
              const v = item.customValues[f.id];
              return v ? `${f.name}: ${v}` : '';
            })
            .filter(Boolean)
            .join('; ');

          rows.push(
            toCsvRow([
              ws.name,
              trackLabel,
              kindLabel,
              stageName,
              stageName,
              item.id,
              item.title,
              'Product Item',
              '',
              '',
              '',
              item.tags.join('; '),
              item.description,
              '',
              customPairs,
              '',
              item.updatedAt,
            ])
          );
        }
      }
    }
  }

  return rows.join('\r\n');
}

export function triggerCsvDownload(
  filename: string,
  csvContent: string
): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
