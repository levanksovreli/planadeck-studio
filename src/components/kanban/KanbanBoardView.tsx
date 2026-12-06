import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Columns3,
  Download,
  List,
  Pencil,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  KanbanBoardData,
  KanbanColumn,
  KanbanTicket,
  KanbanWorkspace,
  Priority,
  TicketAttachment,
} from '../../types/models';
import { createId } from '../../storage/repository';
import {
  addCustomTicketType,
  moveKanbanColumnById,
  moveKanbanTicketToColumn,
  reorderKanbanColumns,
} from '../../utils/kanban';
import { generateKanbanCsv, triggerCsvDownload } from '../../utils/csv';
import { isTicketOverdue } from '../../utils/dueDate';
import { getUserInitials } from '../../utils/auth';
import {
  collectWorkspaceMembers,
  matchesAssigneeFilter,
} from '../../utils/people';
import {
  DEFAULT_PRIORITY,
  priorityColorClass,
  priorityDotClass,
} from '../../utils/priority';
import { BoardFilterBar, FilteredEmptyState } from '../BoardFilterBar';
import { InlineDeleteButton } from '../InlineDeleteButton';
import { ColumnActionsMenu } from '../ColumnActionsMenu';
import { CustomFieldCell } from '../CustomFieldCell';
import { CustomFieldsModal } from '../CustomFieldsModal';
import { DueDateBadge } from '../DueDateBadge';
import { ManageColumnsModal } from '../ManageColumnsModal';
import { CurrentUserInfo, TicketDetailView } from '../TicketDetailView';
import { BoardAnalyticsView } from '../analytics/BoardAnalyticsView';
import { KanbanTicketModal } from './KanbanTicketModal';

type KanbanTab = 'board' | 'list' | 'analytics';

interface KanbanBoardViewProps {
  workspace: KanbanWorkspace;
  currentUser?: CurrentUserInfo;
  canEdit: boolean;
  quickCreateSignal?: number;
  onRequireEdit: () => boolean;
  onUpdateData: (updater: (data: KanbanBoardData) => KanbanBoardData) => void;
  onRenameWorkspace: (name: string) => void;
  onNotify?: (message: string) => void;
}

export function KanbanBoardView({
  workspace,
  currentUser = { id: 'local', name: 'Studio Owner' },
  canEdit,
  quickCreateSignal = 0,
  onRequireEdit,
  onUpdateData,
  onRenameWorkspace,
  onNotify,
}: KanbanBoardViewProps) {
  const { data } = workspace;
  const [activeTab, setActiveTab] = useState<KanbanTab>('board');
  const [detailTicketId, setDetailTicketId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Column create/edit state
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState('');
  const [columnError, setColumnError] = useState('');
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [editingColumnName, setEditingColumnName] = useState('');
  const [confirmDeleteColId, setConfirmDeleteColId] = useState<string | null>(
    null
  );

  // Workspace rename state
  const [renamingWs, setRenamingWs] = useState(false);
  const [wsNameDraft, setWsNameDraft] = useState(workspace.name);

  // Ticket modal state
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<KanbanTicket | null>(null);
  const [defaultColumnId, setDefaultColumnId] = useState<string>('');

  // Inline card creation & WIP limit state
  const [inlineAddColId, setInlineAddColId] = useState<string | null>(null);
  const [inlineAddTitle, setInlineAddTitle] = useState('');
  const [editingWipColId, setEditingWipColId] = useState<string | null>(null);
  const [wipDraft, setWipDraft] = useState('');
  const [customFieldsModalOpen, setCustomFieldsModalOpen] = useState(false);
  const [manageColumnsOpen, setManageColumnsOpen] = useState(false);

  // Drag-and-drop state
  const [draggedTicketId, setDraggedTicketId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [draggedColumnId, setDraggedColumnId] = useState<string | null>(null);

  // Search & filter state (shared across Board & List views)
  const [listSearch, setListSearch] = useState('');
  const [filterColumnId, setFilterColumnId] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<'all' | Priority>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterAssignee, setFilterAssignee] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const memberOptions = useMemo(
    () => collectWorkspaceMembers(currentUser.name, data.tickets),
    [currentUser.name, data.tickets]
  );

  const sortedColumns = useMemo(
    () => [...data.columns].sort((a, b) => a.order - b.order),
    [data.columns]
  );

  useEffect(() => {
    if (quickCreateSignal === 0) return;
    if (!onRequireEdit()) return;
    if (sortedColumns.length === 0) {
      setAddingColumn(true);
      setNewColumnName('');
      setColumnError('');
      return;
    }
    setEditingTicket(null);
    setDefaultColumnId(sortedColumns[0]?.id ?? '');
    setTicketModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreateSignal]);

  const columnMap = useMemo(() => {
    const map = new Map<string, KanbanColumn>();
    sortedColumns.forEach((c) => map.set(c.id, c));
    return map;
  }, [sortedColumns]);

  const hasActiveFilters =
    Boolean(listSearch.trim()) ||
    filterColumnId !== 'all' ||
    filterPriority !== 'all' ||
    filterType !== 'all' ||
    filterAssignee !== 'all' ||
    overdueOnly;

  const clearAllFilters = () => {
    setListSearch('');
    setFilterColumnId('all');
    setFilterPriority('all');
    setFilterType('all');
    setFilterAssignee('all');
    setOverdueOnly(false);
  };

  const { filteredTicketsByColumn, totalFilteredBoardTickets } = useMemo(() => {
    const query = listSearch.trim().toLowerCase();
    const byCol = new Map<string, KanbanTicket[]>();
    let total = 0;

    for (const ticket of data.tickets) {
      if (filterPriority !== 'all' && ticket.priority !== filterPriority) {
        continue;
      }
      if (filterType !== 'all' && ticket.ticketType !== filterType) {
        continue;
      }
      if (!matchesAssigneeFilter(ticket.assignee, filterAssignee)) {
        continue;
      }
      if (overdueOnly && !isTicketOverdue(ticket.dueDate)) {
        continue;
      }
      if (
        query &&
        !ticket.title.toLowerCase().includes(query) &&
        !ticket.ticketKey.toLowerCase().includes(query) &&
        !ticket.description.toLowerCase().includes(query) &&
        !(ticket.assignee ?? '').toLowerCase().includes(query) &&
        !(ticket.reporter ?? '').toLowerCase().includes(query)
      ) {
        continue;
      }
      total += 1;
      const list = byCol.get(ticket.columnId);
      if (list) {
        list.push(ticket);
      } else {
        byCol.set(ticket.columnId, [ticket]);
      }
    }

    for (const list of byCol.values()) {
      list.sort((a, b) => a.order - b.order);
    }

    return { filteredTicketsByColumn: byCol, totalFilteredBoardTickets: total };
  }, [
    data.tickets,
    filterPriority,
    filterType,
    filterAssignee,
    overdueOnly,
    listSearch,
  ]);

  const filteredListTickets = useMemo(() => {
    const tickets =
      filterColumnId === 'all'
        ? Array.from(filteredTicketsByColumn.values()).flat()
        : (filteredTicketsByColumn.get(filterColumnId) ?? []);
    return [...tickets].sort((a, b) => {
      const colA = columnMap.get(a.columnId)?.order ?? 999;
      const colB = columnMap.get(b.columnId)?.order ?? 999;
      if (colA !== colB) return colA - colB;
      return a.order - b.order;
    });
  }, [filteredTicketsByColumn, filterColumnId, columnMap]);

  const handleOpenAddColumn = () => {
    if (!onRequireEdit()) return;
    setAddingColumn(true);
    setNewColumnName('');
    setColumnError('');
  };

  const handleCreateColumn = (event: React.FormEvent) => {
    event.preventDefault();
    if (!onRequireEdit()) return;
    const trimmed = newColumnName.trim();
    if (!trimmed) {
      setColumnError('Enter a column name.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      columns: [
        ...prev.columns,
        {
          id: createId('col'),
          name: trimmed,
          order: prev.columns.length,
        },
      ],
    }));
    setNewColumnName('');
    setColumnError('');
    setAddingColumn(false);
  };

  const handleStartRenameColumn = (col: KanbanColumn) => {
    if (!onRequireEdit()) return;
    setEditingColumnId(col.id);
    setEditingColumnName(col.name);
  };

  const handleSaveRenameColumn = (colId: string) => {
    if (!onRequireEdit()) return;
    const trimmed = editingColumnName.trim();
    if (trimmed) {
      onUpdateData((prev) => ({
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, name: trimmed } : c
        ),
      }));
    }
    setEditingColumnId(null);
    setEditingColumnName('');
  };

  const handleReorderColumn = (colId: string, dir: 'left' | 'right') => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      columns: reorderKanbanColumns(prev.columns, colId, dir),
    }));
  };

  const handleDeleteColumn = (colId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => {
      const remaining = prev.columns
        .filter((c) => c.id !== colId)
        .sort((a, b) => a.order - b.order)
        .map((c, idx) => ({ ...c, order: idx }));
      return {
        ...prev,
        columns: remaining,
        tickets: prev.tickets.filter((t) => t.columnId !== colId),
      };
    });
    setConfirmDeleteColId(null);
  };

  const handleOpenNewTicket = (colId?: string) => {
    if (!onRequireEdit()) return;
    if (sortedColumns.length === 0) {
      setAddingColumn(true);
      return;
    }
    setEditingTicket(null);
    setDefaultColumnId(colId || sortedColumns[0].id);
    setTicketModalOpen(true);
  };

  const handleOpenEditTicket = (ticket: KanbanTicket) => {
    setDetailTicketId(ticket.id);
  };

  const detailTicket = useMemo(
    () => data.tickets.find((t) => t.id === detailTicketId) ?? null,
    [data.tickets, detailTicketId]
  );

  const handleSaveTicket = (values: {
    id?: string;
    columnId: string;
    title: string;
    description: string;
    ticketType: string;
    priority: Priority;
    assignee: string;
    reporter: string;
    dueDate: string | null;
    notes: string;
    tags: string[];
    checklist: ChecklistItem[];
    attachments: TicketAttachment[];
  }) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      if (values.id) {
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === values.id
              ? {
                  ...t,
                  columnId: values.columnId,
                  title: values.title,
                  description: values.description,
                  ticketType: values.ticketType,
                  priority: values.priority,
                  assignee: values.assignee,
                  reporter: values.reporter,
                  dueDate: values.dueDate,
                  notes: values.notes,
                  tags: values.tags,
                  checklist: values.checklist,
                  attachments: values.attachments,
                  updatedAt: nowIso,
                }
              : t
          ),
        };
      }
      const nextNum = prev.nextTicketNumber;
      const colTicketCount = prev.tickets.filter(
        (t) => t.columnId === values.columnId
      ).length;
      const prefix = prev.ticketKeyPrefix || 'KAN';
      const created: KanbanTicket = {
        id: createId('tkt'),
        ticketKey: `${prefix}-${nextNum}`,
        columnId: values.columnId,
        title: values.title,
        description: values.description,
        ticketType: values.ticketType,
        priority: values.priority,
        assignee: values.assignee,
        reporter: values.reporter,
        dueDate: values.dueDate,
        notes: values.notes,
        tags: values.tags,
        checklist: values.checklist,
        attachments: values.attachments,
        order: colTicketCount,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        nextTicketNumber: nextNum + 1,
        tickets: [...prev.tickets, created],
      };
    });
  };

  const handleInlineCreateTicket = (columnId: string) => {
    const trimmed = inlineAddTitle.trim();
    if (!trimmed) return;
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      const nextNum = prev.nextTicketNumber;
      const colTicketCount = prev.tickets.filter(
        (t) => t.columnId === columnId
      ).length;
      const prefix = prev.ticketKeyPrefix || 'KAN';
      const created: KanbanTicket = {
        id: createId('tkt'),
        ticketKey: `${prefix}-${nextNum}`,
        columnId,
        title: trimmed,
        description: '',
        ticketType: prev.ticketTypes[0] ?? 'Task',
        priority: DEFAULT_PRIORITY,
        assignee: '',
        reporter: currentUser.name,
        dueDate: null,
        notes: '',
        tags: [],
        checklist: [],
        attachments: [],
        order: colTicketCount,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        nextTicketNumber: nextNum + 1,
        tickets: [...prev.tickets, created],
      };
    });
    setInlineAddTitle('');
    setInlineAddColId(null);
  };

  const handleSaveWipLimit = (columnId: string) => {
    const trimmed = wipDraft.trim();
    const parsed = trimmed === '' ? null : Math.max(1, parseInt(trimmed, 10));
    if (trimmed !== '' && Number.isNaN(parsed)) {
      setEditingWipColId(null);
      return;
    }
    if (onRequireEdit()) {
      onUpdateData((prev) => ({
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === columnId ? { ...c, wipLimit: parsed } : c
        ),
      }));
    }
    setEditingWipColId(null);
    setWipDraft('');
  };

  const customFields = data.customFields ?? [];

  const handleAddCustomField = (field: CustomFieldDefinition) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      customFields: [...(prev.customFields ?? []), field],
    }));
  };

  const handleRenameCustomField = (fieldId: string, nextName: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      customFields: (prev.customFields ?? []).map((f) =>
        f.id === fieldId ? { ...f, name: nextName } : f
      ),
    }));
  };

  const handleRemoveCustomField = (fieldId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      customFields: (prev.customFields ?? []).filter((f) => f.id !== fieldId),
      tickets: prev.tickets.map((t) => {
        if (!t.customValues) return t;
        const nextValues = { ...t.customValues };
        delete nextValues[fieldId];
        return { ...t, customValues: nextValues };
      }),
    }));
  };

  const handleUpdateTicketCustomValue = (
    ticketId: string,
    fieldId: string,
    value: string
  ) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              customValues: { ...(t.customValues ?? {}), [fieldId]: value },
              updatedAt: nowIso,
            }
          : t
      ),
    }));
  };

  const handleDeleteTicket = (ticketId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((t) => t.id !== ticketId),
    }));
  };

  const handleMoveTicket = (ticketId: string, targetColumnId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      tickets: moveKanbanTicketToColumn(prev.tickets, ticketId, targetColumnId),
    }));
  };

  const handleAddCustomType = (typeName: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => addCustomTicketType(prev, typeName));
  };

  const handleExportCsv = () => {
    // Export remains accessible even if trial is expired
    const csv = generateKanbanCsv(data);
    const safeSlug = workspace.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    triggerCsvDownload(`${safeSlug || 'kanban'}-tickets.csv`, csv);
    onNotify?.('Kanban CSV export downloaded.');
  };

  const handleCommitWorkspaceName = () => {
    const trimmed = wsNameDraft.trim();
    if (trimmed && trimmed !== workspace.name) {
      onRenameWorkspace(trimmed);
    } else {
      setWsNameDraft(workspace.name);
    }
    setRenamingWs(false);
  };

  return (
    <main className="mx-auto max-w-[1440px] overflow-x-hidden px-4 py-6 sm:px-6">
      {/* Board Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 lg:flex-row lg:items-center lg:justify-between dark:border-white/[0.08]">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span>Project Management</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>Minimal Kanban</span>
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2">
            {renamingWs ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCommitWorkspaceName();
                }}
                className="flex min-w-0 flex-1 items-center gap-2"
              >
                <input
                  type="text"
                  value={wsNameDraft}
                  onChange={(e) => setWsNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      setWsNameDraft(workspace.name);
                      setRenamingWs(false);
                    }
                  }}
                  onBlur={handleCommitWorkspaceName}
                  autoFocus
                  aria-label="Studio name"
                  className="w-full max-w-xs sm:max-w-md min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 font-display text-xl font-bold text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-slate-400"
                />
              </form>
            ) : (
              <>
                <h1 className="truncate font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {workspace.name}
                </h1>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setWsNameDraft(workspace.name);
                      setRenamingWs(true);
                    }}
                    aria-label="Rename studio"
                    className="inline-flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* View Switcher & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div
            className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="tablist"
            aria-label="Kanban views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'board'}
              onClick={() => setActiveTab('board')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'board'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Columns3 className="h-4 w-4 shrink-0" />
              <span>Board</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'list'}
              onClick={() => setActiveTab('list')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'list'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4 shrink-0" />
              <span>List</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'analytics'}
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="h-4 w-4 shrink-0" />
              <span>Analytics</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </button>

          {sortedColumns.length > 0 && (
            <button
              type="button"
              onClick={() => handleOpenNewTicket()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>New Ticket</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Column Form (shown when adding) */}
      {addingColumn && activeTab === 'board' && (
        <form
          onSubmit={handleCreateColumn}
          className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="min-w-0 flex-1">
            <label
              htmlFor="new-kanban-column"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Column Name
            </label>
            <input
              id="new-kanban-column"
              type="text"
              value={newColumnName}
              onChange={(e) => {
                setNewColumnName(e.target.value);
                if (columnError) setColumnError('');
              }}
              placeholder="e.g., To Do, In Progress, Review, Done"
              autoFocus
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
            {columnError && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {columnError}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Save Column
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingColumn(false);
                setColumnError('');
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar (Board & List) */}
      {activeTab !== 'analytics' && sortedColumns.length > 0 && (
        <div className="mt-5">
          <BoardFilterBar
            searchQuery={listSearch}
            onSearchChange={setListSearch}
            searchPlaceholder="Search tickets by title, key, or description... (press /)"
            priorityFilter={filterPriority}
            onPriorityChange={setFilterPriority}
            typeFilter={filterType}
            onTypeChange={setFilterType}
            typeOptions={data.ticketTypes}
            typeLabel="All types"
            assigneeFilter={filterAssignee}
            onAssigneeChange={setFilterAssignee}
            assigneeOptions={memberOptions}
            overdueOnly={overdueOnly}
            onOverdueToggle={() => setOverdueOnly((prev) => !prev)}
            extraAction={
              activeTab === 'board' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!onRequireEdit()) return;
                    setManageColumnsOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/20"
                >
                  <Columns3 className="h-3.5 w-3.5 shrink-0" />
                  <span>Manage columns</span>
                </button>
              ) : activeTab === 'list' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!onRequireEdit()) return;
                    setCustomFieldsModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15 dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/20"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {customFields.length > 0
                      ? `Custom Fields (${customFields.length})`
                      : '+ Add Field'}
                  </span>
                </button>
              ) : undefined
            }
            onClearFilters={clearAllFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      )}

      {/* VIEW 1: BOARD VIEW */}
      {activeTab === 'board' && (
        <div className="mt-4">
          {sortedColumns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
              <Columns3 className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                No columns yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Add your first column to build your custom Kanban workflow (for
                example: To Do, In Progress, Done).
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleOpenAddColumn}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>Add First Column</span>
                </button>
              </div>
            </div>
          ) : hasActiveFilters &&
            data.tickets.length > 0 &&
            totalFilteredBoardTickets === 0 ? (
            <FilteredEmptyState
              message="No tickets match your current filters."
              onClearFilters={clearAllFilters}
            />
          ) : (
            <div className="-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:snap-none [-webkit-overflow-scrolling:touch]">
              {sortedColumns.map((column, colIndex) => {
                const colTickets = filteredTicketsByColumn.get(column.id) ?? [];

                const isDropTarget = dragOverColumnId === column.id;

                return (
                  <section
                    key={column.id}
                    draggable={canEdit}
                    onDragStart={(e) => {
                      if (draggedTicketId) return;
                      setDraggedColumnId(column.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDraggedColumnId(null);
                      setDragOverColumnId(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverColumnId(column.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverColumnId === column.id) {
                        setDragOverColumnId(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverColumnId(null);
                      if (draggedTicketId) {
                        handleMoveTicket(draggedTicketId, column.id);
                        setDraggedTicketId(null);
                      } else if (
                        draggedColumnId &&
                        draggedColumnId !== column.id
                      ) {
                        if (onRequireEdit()) {
                          onUpdateData((prev) => ({
                            ...prev,
                            columns: moveKanbanColumnById(
                              prev.columns,
                              draggedColumnId,
                              column.id
                            ),
                          }));
                        }
                        setDraggedColumnId(null);
                      }
                    }}
                    className={`flex w-[85vw] max-w-[330px] shrink-0 snap-start flex-col rounded-xl border transition-colors duration-150 md:w-[300px] md:max-w-none lg:w-80 dark:bg-slate-900/60 ${
                      isDropTarget
                        ? 'border-slate-400 bg-[#E4E9F0] dark:border-white/25 dark:bg-slate-800/80'
                        : 'border-[#DCE2EA] bg-[#EEF2F6] dark:border-white/[0.08]'
                    }`}
                  >
                    {/* Column Header */}
                    {(() => {
                      const isOverWip =
                        column.wipLimit != null &&
                        colTickets.length > column.wipLimit;
                      return (
                        <div
                          className={`flex items-center justify-between gap-2 border-b px-3.5 py-3 ${
                            isOverWip
                              ? 'border-amber-300/90 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/30'
                              : 'border-slate-200/80 dark:border-white/[0.08]'
                          }`}
                        >
                          {editingColumnId === column.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSaveRenameColumn(column.id);
                              }}
                              className="flex min-w-0 flex-1 items-center gap-1.5"
                            >
                              <input
                                type="text"
                                value={editingColumnName}
                                onChange={(e) =>
                                  setEditingColumnName(e.target.value)
                                }
                                onBlur={() => handleSaveRenameColumn(column.id)}
                                autoFocus
                                aria-label="Edit column name"
                                className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
                              />
                            </form>
                          ) : (
                            <div className="flex min-w-0 items-center gap-2">
                              <h2
                                onDoubleClick={() =>
                                  handleStartRenameColumn(column)
                                }
                                title="Double-click to rename"
                                className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
                              >
                                {column.name}
                              </h2>
                              {editingWipColId === column.id ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSaveWipLimit(column.id);
                                  }}
                                  className="inline-flex items-center"
                                >
                                  <input
                                    type="number"
                                    min={1}
                                    value={wipDraft}
                                    onChange={(e) =>
                                      setWipDraft(e.target.value)
                                    }
                                    onBlur={() =>
                                      handleSaveWipLimit(column.id)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Escape') {
                                        setEditingWipColId(null);
                                      }
                                    }}
                                    placeholder="WIP"
                                    autoFocus
                                    aria-label={`WIP limit for ${column.name}`}
                                    className="w-12 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                  />
                                </form>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingWipColId(column.id);
                                    setWipDraft(
                                      column.wipLimit != null
                                        ? String(column.wipLimit)
                                        : ''
                                    );
                                  }}
                                  title={
                                    isOverWip
                                      ? `WIP limit exceeded (${colTickets.length}/${column.wipLimit}) — click to adjust`
                                      : 'Click to set optional WIP limit'
                                  }
                                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                                    isOverWip
                                      ? 'bg-amber-200/70 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                                      : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                  }`}
                                >
                                  {column.wipLimit != null
                                    ? `${colTickets.length}/${column.wipLimit}`
                                    : colTickets.length}
                                </button>
                              )}
                            </div>
                          )}

                      <ColumnActionsMenu
                        columnName={column.name}
                        canMoveLeft={colIndex > 0}
                        canMoveRight={colIndex < sortedColumns.length - 1}
                        onRename={() => handleStartRenameColumn(column)}
                        onMoveLeft={() => handleReorderColumn(column.id, 'left')}
                        onMoveRight={() =>
                          handleReorderColumn(column.id, 'right')
                        }
                        onDelete={() => {
                          if (!onRequireEdit()) return;
                          if (colTickets.length === 0) {
                            handleDeleteColumn(column.id);
                          } else {
                            setConfirmDeleteColId(column.id);
                          }
                        }}
                      />
                    </div>
                      );
                    })()}

                    {/* Confirm column delete if non-empty */}
                    {confirmDeleteColId === column.id && (
                      <div className="border-b border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
                        <p>
                          Delete &ldquo;{column.name}&rdquo; and its{' '}
                          {colTickets.length}{' '}
                          {colTickets.length === 1 ? 'ticket' : 'tickets'}?
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteColumn(column.id)}
                            className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white hover:bg-rose-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteColId(null)}
                            className="rounded border border-rose-200 bg-white px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Ticket List inside Column */}
                    <div className="flex flex-1 flex-col gap-2.5 p-3">
                      {colTickets.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-300/80 bg-[#F8FAFC] px-3 py-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-transparent dark:text-slate-500">
                          {hasActiveFilters
                            ? 'No matching tickets'
                            : `No tickets in ${column.name}`}
                        </div>
                      ) : (
                        colTickets.map((ticket) => {
                          const primaryTag = ticket.tags?.[0];
                          const dotClass = priorityDotClass(ticket.priority);

                          return (
                            <article
                              key={ticket.id}
                              draggable={canEdit}
                              onClick={() => handleOpenEditTicket(ticket)}
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDraggedTicketId(ticket.id);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragEnd={() => {
                                setDraggedTicketId(null);
                                setDragOverColumnId(null);
                              }}
                              className={`group cursor-pointer rounded-lg border border-slate-200/80 bg-white p-3.5 transition-colors duration-150 hover:border-slate-300 dark:border-white/[0.08] dark:bg-slate-900 dark:hover:border-white/[0.16] ${
                                draggedTicketId === ticket.id
                                  ? 'opacity-60 shadow-sm'
                                  : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                                  {ticket.title}
                                </h3>
                                {canEdit && (
                                  <InlineDeleteButton
                                    revealOnGroupHover
                                    isConfirming={confirmDeleteId === ticket.id}
                                    onRequestConfirm={() =>
                                      setConfirmDeleteId(ticket.id)
                                    }
                                    onConfirm={() => {
                                      setConfirmDeleteId(null);
                                      handleDeleteTicket(ticket.id);
                                    }}
                                    onCancel={() => setConfirmDeleteId(null)}
                                  />
                                )}
                              </div>

                              <div className="mt-2.5 flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <div className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                                      aria-hidden="true"
                                    />
                                    <span className={priorityColorClass(ticket.priority)}>
                                      {ticket.priority}
                                    </span>
                                  </div>

                                  {primaryTag ? (
                                    <span className="max-w-[120px] truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-slate-800 dark:text-slate-300">
                                      {primaryTag}
                                    </span>
                                  ) : ticket.dueDate ? (
                                    <DueDateBadge dueDate={ticket.dueDate} />
                                  ) : null}
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  {ticket.assignee?.trim() && (
                                    <span
                                      title={`Assignee: ${ticket.assignee}`}
                                      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[9px] font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/10"
                                    >
                                      {getUserInitials(ticket.assignee)}
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                                    {ticket.ticketKey}
                                  </span>
                                </div>
                              </div>
                            </article>
                          );
                        })
                      )}

                      {inlineAddColId === column.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleInlineCreateTicket(column.id);
                          }}
                          className="mt-1 space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <input
                            type="text"
                            value={inlineAddTitle}
                            onChange={(e) => setInlineAddTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setInlineAddColId(null);
                                setInlineAddTitle('');
                              }
                            }}
                            placeholder="Ticket title..."
                            autoFocus
                            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:caret-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:bg-slate-900"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setInlineAddColId(null);
                                setInlineAddTitle('');
                              }}
                              className="rounded px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={!inlineAddTitle.trim()}
                              className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                            >
                              Add
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!onRequireEdit()) return;
                            setInlineAddColId(column.id);
                            setInlineAddTitle('');
                          }}
                          className="mt-0.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent py-2 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-900 dark:hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                          <span>Add ticket</span>
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: LIST VIEW */}
      {activeTab === 'list' && (
        <div className="mt-4 space-y-4">
          {sortedColumns.length > 1 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="kanban-list-column-filter"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                Column:
              </label>
              <select
                id="kanban-list-column-filter"
                value={filterColumnId}
                onChange={(e) => setFilterColumnId(e.target.value)}
                aria-label="Filter by column"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-slate-400"
              >
                <option value="all">All Columns</option>
                {sortedColumns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {data.tickets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
              <List className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                No tickets yet
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {sortedColumns.length === 0
                  ? 'Add a column in Board View first, then create your tickets.'
                  : 'Create your first ticket to populate this table.'}
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => {
                    if (sortedColumns.length === 0) {
                      setActiveTab('board');
                      handleOpenAddColumn();
                    } else {
                      handleOpenNewTicket();
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>
                    {sortedColumns.length === 0
                      ? 'Add First Column'
                      : 'New Ticket'}
                  </span>
                </button>
              </div>
            </div>
          ) : filteredListTickets.length === 0 ? (
            <FilteredEmptyState
              message="No tickets match your current filters."
              onClearFilters={clearAllFilters}
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white dark:border-white/[0.08] dark:bg-slate-900">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                    <th className="px-4 py-3 whitespace-nowrap">ID</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3 whitespace-nowrap">Column</th>
                    <th className="px-4 py-3 whitespace-nowrap">Type</th>
                    <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                    <th className="px-4 py-3 whitespace-nowrap">Assignee</th>
                    <th className="px-4 py-3 whitespace-nowrap">Reporter</th>
                    <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                    {customFields.map((field) => (
                      <th
                        key={field.id}
                        className="px-4 py-3 whitespace-nowrap"
                      >
                        {field.name}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredListTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums dark:text-slate-500">
                        {ticket.ticketKey}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {ticket.title}
                        </div>
                        {ticket.description && (
                          <div className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                            {ticket.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Column for ${ticket.title}`}
                          value={ticket.columnId}
                          onChange={(e) =>
                            handleMoveTicket(ticket.id, e.target.value)
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-slate-400"
                        >
                          {sortedColumns.map((col) => (
                            <option key={col.id} value={col.id}>
                              {col.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
                        {ticket.ticketType}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span className={priorityColorClass(ticket.priority)}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {ticket.assignee?.trim() ? (
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {ticket.assignee}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span className="text-slate-600 dark:text-slate-300">
                          {ticket.reporter?.trim() || currentUser.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {ticket.dueDate ? (
                          <DueDateBadge dueDate={ticket.dueDate} />
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">
                            —
                          </span>
                        )}
                      </td>
                      {customFields.map((field) => (
                        <td key={field.id} className="px-4 py-3 whitespace-nowrap">
                          <CustomFieldCell
                            field={field}
                            value={ticket.customValues?.[field.id] ?? ''}
                            canEdit={canEdit}
                            onChange={(val) =>
                              handleUpdateTicketCustomValue(
                                ticket.id,
                                field.id,
                                val
                              )
                            }
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditTicket(ticket)}
                            className="rounded px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/25"
                          >
                            Edit ticket
                          </button>
                          {canEdit && (
                            <InlineDeleteButton
                              isConfirming={confirmDeleteId === ticket.id}
                              onRequestConfirm={() =>
                                setConfirmDeleteId(ticket.id)
                              }
                              onConfirm={() => {
                                setConfirmDeleteId(null);
                                handleDeleteTicket(ticket.id);
                              }}
                              onCancel={() => setConfirmDeleteId(null)}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: ANALYTICS VIEW */}
      {activeTab === 'analytics' && (
        <div className="mt-6">
          <BoardAnalyticsView
            boardTitle={workspace.name}
            payload={{ kind: 'kanban', data }}
            onUpdateLayout={(analyticsLayout) =>
              onUpdateData((prev) => ({ ...prev, analyticsLayout }))
            }
          />
        </div>
      )}

      {/* Ticket Create/Edit Modal */}
      <KanbanTicketModal
        open={ticketModalOpen}
        ticket={editingTicket}
        defaultColumnId={defaultColumnId}
        columns={sortedColumns}
        ticketTypes={data.ticketTypes}
        currentUserName={currentUser.name}
        memberOptions={memberOptions}
        canEdit={canEdit}
        onRequireEdit={onRequireEdit}
        onClose={() => setTicketModalOpen(false)}
        onAddCustomType={handleAddCustomType}
        onSave={handleSaveTicket}
        onDelete={handleDeleteTicket}
      />

      <CustomFieldsModal
        open={customFieldsModalOpen}
        fields={customFields}
        onClose={() => setCustomFieldsModalOpen(false)}
        onAddField={handleAddCustomField}
        onRenameField={handleRenameCustomField}
        onRemoveField={handleRemoveCustomField}
      />

      <ManageColumnsModal
        open={manageColumnsOpen}
        columns={sortedColumns.map((col) => ({
          id: col.id,
          name: col.name,
          itemCount: data.tickets.filter((t) => t.columnId === col.id).length,
          wipLimit: col.wipLimit ?? null,
        }))}
        allowDeleteLast
        onClose={() => setManageColumnsOpen(false)}
        onAddColumn={(colName) => {
          if (
            data.columns.some(
              (c) => c.name.toLowerCase() === colName.toLowerCase()
            )
          ) {
            return 'A column with that name already exists.';
          }
          onUpdateData((prev) => ({
            ...prev,
            columns: [
              ...prev.columns,
              { id: createId('col'), name: colName, order: prev.columns.length },
            ],
          }));
        }}
        onRenameColumn={(colId, nextName) => {
          if (
            data.columns.some(
              (c) =>
                c.id !== colId &&
                c.name.toLowerCase() === nextName.toLowerCase()
            )
          ) {
            return;
          }
          onUpdateData((prev) => ({
            ...prev,
            columns: prev.columns.map((c) =>
              c.id === colId ? { ...c, name: nextName } : c
            ),
          }));
        }}
        onMoveColumn={(colId, dir) => handleReorderColumn(colId, dir)}
        onUpdateWipLimit={(colId, limit) => {
          onUpdateData((prev) => ({
            ...prev,
            columns: prev.columns.map((c) =>
              c.id === colId ? { ...c, wipLimit: limit } : c
            ),
          }));
        }}
        onDeleteColumn={(colId) => handleDeleteColumn(colId)}
      />

      {detailTicket && (
        <TicketDetailView
          boardName={workspace.name}
          currentUser={currentUser}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
          payload={{
            kind: 'kanban',
            item: detailTicket,
            columns: sortedColumns,
            ticketTypes: data.ticketTypes,
            customFields,
            onUpdate: (nextTicket) => {
              onUpdateData((prev) => ({
                ...prev,
                tickets: prev.tickets.map((t) =>
                  t.id === nextTicket.id ? nextTicket : t
                ),
              }));
            },
          }}
          onDelete={(id) => {
            handleDeleteTicket(id);
            setDetailTicketId(null);
          }}
          onClose={() => setDetailTicketId(null)}
        />
      )}
    </main>
  );
}
