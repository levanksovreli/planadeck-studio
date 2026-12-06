import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Columns3,
  History,
  Kanban,
  ListChecks,
  Paperclip,
  Pencil,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  Priority,
  ScrumBoardData,
  ScrumItem,
  ScrumSprint,
  ScrumStatus,
  ScrumWorkspace,
  TicketAttachment,
} from '../../types/models';
import { createId } from '../../storage/repository';
import {
  DEFAULT_PRIORITY,
  priorityColorClass,
  priorityDotClass,
} from '../../utils/priority';
import {
  completeSprintTransition,
  computeSprintCompletionPreview,
  getScrumDoneStatus,
  getScrumStatuses,
} from '../../utils/scrum';
import { isTicketOverdue } from '../../utils/dueDate';
import { getUserInitials } from '../../utils/auth';
import {
  collectWorkspaceMembers,
  matchesAssigneeFilter,
} from '../../utils/people';
import { BoardFilterBar, FilteredEmptyState } from '../BoardFilterBar';
import { InlineDeleteButton } from '../InlineDeleteButton';
import { ColumnActionsMenu } from '../ColumnActionsMenu';
import { CustomFieldCell } from '../CustomFieldCell';
import { CustomFieldsModal } from '../CustomFieldsModal';
import { DueDateBadge } from '../DueDateBadge';
import { ManageColumnsModal } from '../ManageColumnsModal';
import { CurrentUserInfo, TicketDetailView } from '../TicketDetailView';
import { BoardAnalyticsView } from '../analytics/BoardAnalyticsView';
import { ScrumItemModal } from './ScrumItemModal';
import { CreateSprintModal } from './CreateSprintModal';
import { CompleteSprintModal } from './CompleteSprintModal';

type ScrumTab = 'planning' | 'active_sprint' | 'history' | 'analytics';

interface ScrumBoardViewProps {
  workspace: ScrumWorkspace;
  currentUser?: CurrentUserInfo;
  canEdit: boolean;
  quickCreateSignal?: number;
  onRequireEdit: () => boolean;
  onUpdateData: (updater: (data: ScrumBoardData) => ScrumBoardData) => void;
  onRenameWorkspace: (name: string) => void;
}

export function ScrumBoardView({
  workspace,
  currentUser = { id: 'local', name: 'Studio Owner' },
  canEdit,
  quickCreateSignal = 0,
  onRequireEdit,
  onUpdateData,
  onRenameWorkspace,
}: ScrumBoardViewProps) {
  const { data } = workspace;
  const [activeTab, setActiveTab] = useState<ScrumTab>('planning');
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Workspace rename
  const [renamingWs, setRenamingWs] = useState(false);
  const [wsNameDraft, setWsNameDraft] = useState(workspace.name);

  // Modals
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScrumItem | null>(null);
  const [defaultSprintId, setDefaultSprintId] = useState<string | null>(null);
  const [sprintModalOpen, setSprintModalOpen] = useState(false);
  const [completingSprintId, setCompletingSprintId] = useState<string | null>(
    null
  );
  const [lastCompletedBanner, setLastCompletedBanner] = useState<{
    sprintName: string;
    completedCount: number;
    completedPoints: number;
    unfinishedCount: number;
  } | null>(null);

  // Drag-and-drop in Active Sprint
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<ScrumStatus | null>(
    null
  );

  // Customizable Scrum Sprint columns
  const [addingStatus, setAddingStatus] = useState(false);
  const [newStatusName, setNewStatusName] = useState('');
  const [statusError, setStatusError] = useState('');
  const [editingStatus, setEditingStatus] = useState<string | null>(null);
  const [editingStatusDraft, setEditingStatusDraft] = useState('');
  const [editingWipStatus, setEditingWipStatus] = useState<string | null>(null);
  const [wipDraft, setWipDraft] = useState('');
  const [inlineAddStatus, setInlineAddStatus] = useState<string | null>(null);
  const [inlineAddTitle, setInlineAddTitle] = useState('');
  const [customFieldsModalOpen, setCustomFieldsModalOpen] = useState(false);
  const [manageColumnsOpen, setManageColumnsOpen] = useState(false);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<'all' | Priority>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterAssignee, setFilterAssignee] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const memberOptions = useMemo(
    () => collectWorkspaceMembers(currentUser.name, data.items),
    [currentUser.name, data.items]
  );

  const statuses = useMemo(() => getScrumStatuses(data), [data]);
  const doneStatus = useMemo(() => getScrumDoneStatus(statuses), [statuses]);

  const activeSprint = useMemo(
    () => data.sprints.find((s) => s.status === 'active') ?? null,
    [data.sprints]
  );

  useEffect(() => {
    if (quickCreateSignal === 0) return;
    if (!onRequireEdit()) return;
    setEditingItem(null);
    setDefaultSprintId(
      activeTab === 'active_sprint' && activeSprint ? activeSprint.id : null
    );
    setItemModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreateSignal]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    filterPriority !== 'all' ||
    filterType !== 'all' ||
    filterAssignee !== 'all' ||
    overdueOnly;

  const clearAllFilters = () => {
    setSearchQuery('');
    setFilterPriority('all');
    setFilterType('all');
    setFilterAssignee('all');
    setOverdueOnly(false);
  };

  const {
    filteredScrumItems,
    itemsBySprintId,
    filteredItemsBySprintId,
    filteredBacklogItems,
  } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered: ScrumItem[] = [];
    const bySprint = new Map<string, ScrumItem[]>();
    const filteredBySprint = new Map<string, ScrumItem[]>();
    const filteredBacklog: ScrumItem[] = [];

    for (const item of data.items) {
      if (item.sprintId !== null) {
        const list = bySprint.get(item.sprintId);
        if (list) list.push(item);
        else bySprint.set(item.sprintId, [item]);
      }

      if (filterPriority !== 'all' && item.priority !== filterPriority) {
        continue;
      }
      if (filterType !== 'all' && item.itemType !== filterType) {
        continue;
      }
      if (!matchesAssigneeFilter(item.assignee, filterAssignee)) {
        continue;
      }
      if (overdueOnly && !isTicketOverdue(item.dueDate)) {
        continue;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.itemKey.toLowerCase().includes(q) &&
        !(item.description ?? '').toLowerCase().includes(q) &&
        !item.notes.toLowerCase().includes(q) &&
        !(item.assignee ?? '').toLowerCase().includes(q) &&
        !(item.reporter ?? '').toLowerCase().includes(q)
      ) {
        continue;
      }

      filtered.push(item);
      if (item.sprintId === null) {
        filteredBacklog.push(item);
      } else {
        const fList = filteredBySprint.get(item.sprintId);
        if (fList) fList.push(item);
        else filteredBySprint.set(item.sprintId, [item]);
      }
    }

    return {
      filteredScrumItems: filtered,
      itemsBySprintId: bySprint,
      filteredItemsBySprintId: filteredBySprint,
      filteredBacklogItems: filteredBacklog,
    };
  }, [
    data.items,
    filterPriority,
    filterType,
    filterAssignee,
    overdueOnly,
    searchQuery,
  ]);

  const activeSprintBoard = useMemo(() => {
    if (!activeSprint) {
      return {
        hasAnyItems: false,
        totalFiltered: 0,
        byStatus: new Map<string, { items: ScrumItem[]; points: number }>(),
      };
    }
    const allSprintItems = itemsBySprintId.get(activeSprint.id) ?? [];
    const filteredSprintItems =
      filteredItemsBySprintId.get(activeSprint.id) ?? [];
    const byStatus = new Map<string, { items: ScrumItem[]; points: number }>();

    for (const item of filteredSprintItems) {
      const entry = byStatus.get(item.status);
      if (entry) {
        entry.items.push(item);
        entry.points += item.storyPoints;
      } else {
        byStatus.set(item.status, {
          items: [item],
          points: item.storyPoints,
        });
      }
    }

    return {
      hasAnyItems: allSprintItems.length > 0,
      totalFiltered: filteredSprintItems.length,
      byStatus,
    };
  }, [activeSprint, itemsBySprintId, filteredItemsBySprintId]);

  const plannedSprints = useMemo(
    () => data.sprints.filter((s) => s.status === 'planned'),
    [data.sprints]
  );

  const completedSprints = useMemo(
    () =>
      [...data.sprints]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    [data.sprints]
  );

  const backlogItems = useMemo(
    () => data.items.filter((item) => item.sprintId === null),
    [data.items]
  );

  const assignableSprints = useMemo(
    () => data.sprints.filter((s) => s.status !== 'completed'),
    [data.sprints]
  );

  const completingSprint = useMemo(
    () => data.sprints.find((s) => s.id === completingSprintId) ?? null,
    [data.sprints, completingSprintId]
  );

  const completionPreview = useMemo(() => {
    if (!completingSprint) return null;
    return computeSprintCompletionPreview(
      completingSprint.id,
      data.items,
      new Date().toISOString(),
      statuses
    );
  }, [completingSprint, data.items, statuses]);

  const handleAddSprintColumn = (event: React.FormEvent) => {
    event.preventDefault();
    if (!onRequireEdit()) return;
    const trimmed = newStatusName.trim();
    if (!trimmed) {
      setStatusError('Enter a column name.');
      return;
    }
    if (statuses.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setStatusError('A column with that name already exists.');
      return;
    }
    onUpdateData((prev) => {
      const current = getScrumStatuses(prev);
      return {
        ...prev,
        statuses: [...current, trimmed],
      };
    });
    setNewStatusName('');
    setStatusError('');
    setAddingStatus(false);
  };

  const handleRenameSprintColumn = (oldName: string) => {
    if (!onRequireEdit()) return;
    const trimmed = editingStatusDraft.trim();
    if (
      trimmed &&
      trimmed !== oldName &&
      !statuses.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      onUpdateData((prev) => {
        const current = getScrumStatuses(prev);
        return {
          ...prev,
          statuses: current.map((s) => (s === oldName ? trimmed : s)),
          items: prev.items.map((item) =>
            item.status === oldName ? { ...item, status: trimmed } : item
          ),
        };
      });
    }
    setEditingStatus(null);
    setEditingStatusDraft('');
  };

  const handleReorderSprintColumn = (
    colName: string,
    dir: 'left' | 'right'
  ) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => {
      const current = [...getScrumStatuses(prev)];
      const idx = current.indexOf(colName);
      if (idx === -1) return prev;
      const target = dir === 'left' ? idx - 1 : idx + 1;
      if (target < 0 || target >= current.length) return prev;
      const [moved] = current.splice(idx, 1);
      current.splice(target, 0, moved);
      return { ...prev, statuses: current };
    });
  };

  const handleDeleteSprintColumn = (colName: string) => {
    if (!onRequireEdit()) return;
    if (statuses.length <= 1) return;
    onUpdateData((prev) => {
      const current = getScrumStatuses(prev);
      const nextStatuses = current.filter((s) => s !== colName);
      const fallback = nextStatuses[0] ?? 'To Do';
      return {
        ...prev,
        statuses: nextStatuses,
        items: prev.items.map((item) =>
          item.status === colName ? { ...item, status: fallback } : item
        ),
      };
    });
  };

  const handleOpenNewItem = (sprintId: string | null = null) => {
    if (!onRequireEdit()) return;
    setEditingItem(null);
    setDefaultSprintId(sprintId);
    setItemModalOpen(true);
  };

  const handleOpenEditItem = (item: ScrumItem) => {
    setDetailItemId(item.id);
  };

  const detailItem = useMemo(
    () => data.items.find((i) => i.id === detailItemId) ?? null,
    [data.items, detailItemId]
  );

  const handleSaveItem = (values: {
    id?: string;
    title: string;
    description: string;
    itemType: string;
    storyPoints: number;
    priority: Priority;
    assignee: string;
    reporter: string;
    dueDate: string | null;
    notes: string;
    tags: string[];
    checklist: ChecklistItem[];
    attachments: TicketAttachment[];
    sprintId: string | null;
    status: ScrumStatus;
  }) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      if (values.id) {
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === values.id
              ? {
                  ...item,
                  title: values.title,
                  description: values.description,
                  itemType: values.itemType,
                  storyPoints: values.storyPoints,
                  priority: values.priority,
                  assignee: values.assignee,
                  reporter: values.reporter,
                  dueDate: values.dueDate,
                  notes: values.notes,
                  tags: values.tags,
                  checklist: values.checklist,
                  attachments: values.attachments,
                  sprintId: values.sprintId,
                  status: values.status,
                  updatedAt: nowIso,
                }
              : item
          ),
        };
      }
      const nextNum = prev.nextItemNumber;
      const prefix = prev.ticketKeyPrefix || 'SCR';
      const newItem: ScrumItem = {
        id: createId('scr'),
        itemKey: `${prefix}-${nextNum}`,
        title: values.title,
        description: values.description,
        itemType: values.itemType,
        storyPoints: values.storyPoints,
        priority: values.priority,
        assignee: values.assignee,
        reporter: values.reporter,
        dueDate: values.dueDate,
        notes: values.notes,
        tags: values.tags,
        checklist: values.checklist,
        attachments: values.attachments,
        sprintId: values.sprintId,
        status: values.status,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        nextItemNumber: nextNum + 1,
        items: [...prev.items, newItem],
      };
    });
  };

  const handleInlineCreateSprintItem = (
    statusCol: ScrumStatus,
    sprintId: string
  ) => {
    const trimmed = inlineAddTitle.trim();
    if (!trimmed) return;
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      const nextNum = prev.nextItemNumber;
      const prefix = prev.ticketKeyPrefix || 'SCR';
      const newItem: ScrumItem = {
        id: createId('scr'),
        itemKey: `${prefix}-${nextNum}`,
        title: trimmed,
        description: '',
        itemType: prev.itemTypes[0] ?? 'Story',
        storyPoints: 1,
        priority: DEFAULT_PRIORITY,
        assignee: '',
        reporter: currentUser.name,
        dueDate: null,
        notes: '',
        tags: [],
        checklist: [],
        attachments: [],
        sprintId,
        status: statusCol,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        nextItemNumber: nextNum + 1,
        items: [...prev.items, newItem],
      };
    });
    setInlineAddTitle('');
    setInlineAddStatus(null);
  };

  const handleSaveWipLimit = (statusCol: string) => {
    const trimmed = wipDraft.trim();
    const parsed = trimmed === '' ? null : Math.max(1, parseInt(trimmed, 10));
    if (trimmed !== '' && Number.isNaN(parsed)) {
      setEditingWipStatus(null);
      return;
    }
    if (onRequireEdit()) {
      onUpdateData((prev) => ({
        ...prev,
        statusWipLimits: {
          ...(prev.statusWipLimits ?? {}),
          [statusCol]: parsed,
        },
      }));
    }
    setEditingWipStatus(null);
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
      items: prev.items.map((item) => {
        if (!item.customValues) return item;
        const nextValues = { ...item.customValues };
        delete nextValues[fieldId];
        return { ...item, customValues: nextValues };
      }),
    }));
  };

  const handleUpdateItemCustomValue = (
    itemId: string,
    fieldId: string,
    value: string
  ) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              customValues: { ...(item.customValues ?? {}), [fieldId]: value },
              updatedAt: nowIso,
            }
          : item
      ),
    }));
  };

  const handleDeleteItem = (itemId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
  };

  const handleAddCustomType = (typeName: string) => {
    if (!onRequireEdit()) return;
    const trimmed = typeName.trim();
    if (!trimmed) return;
    onUpdateData((prev) => {
      if (prev.itemTypes.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, itemTypes: [...prev.itemTypes, trimmed] };
    });
  };

  const handleCreateSprint = (values: {
    name: string;
    goal: string;
    startDate: string;
    endDate: string;
  }) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    const newSprint: ScrumSprint = {
      id: createId('sp'),
      name: values.name,
      goal: values.goal,
      startDate: values.startDate,
      endDate: values.endDate,
      status: 'planned',
      createdAt: nowIso,
      startedAt: null,
      completedAt: null,
      summary: null,
    };
    onUpdateData((prev) => ({
      ...prev,
      sprints: [...prev.sprints, newSprint],
    }));
  };

  const handleDeletePlannedSprint = (sprintId: string) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      sprints: prev.sprints.filter((s) => s.id !== sprintId),
      items: prev.items.map((item) =>
        item.sprintId === sprintId
          ? { ...item, sprintId: null, status: 'To Do', updatedAt: nowIso }
          : item
      ),
    }));
  };

  const handleStartSprint = (sprintId: string) => {
    if (!onRequireEdit()) return;
    if (activeSprint) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      sprints: prev.sprints.map((s) =>
        s.id === sprintId
          ? { ...s, status: 'active', startedAt: nowIso }
          : s
      ),
    }));
    setActiveTab('active_sprint');
  };

  const handleAssignItemToSprint = (itemId: string, sprintId: string | null) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              sprintId,
              status: sprintId === null ? 'To Do' : item.status,
              updatedAt: nowIso,
            }
          : item
      ),
    }));
  };

  const handleChangeItemStatus = (itemId: string, status: ScrumStatus) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, status, updatedAt: nowIso } : item
      ),
    }));
  };

  const handleConfirmCompleteSprint = () => {
    if (!onRequireEdit()) return;
    if (!completingSprint || !completionPreview) return;
    const sprintName = completingSprint.name;
    const snap = completionPreview;
    onUpdateData((prev) =>
      completeSprintTransition(prev, completingSprint.id, new Date().toISOString())
    );
    setLastCompletedBanner({
      sprintName,
      completedCount: snap.completedCount,
      completedPoints: snap.completedPoints,
      unfinishedCount: snap.unfinishedCount,
    });
    setActiveTab('planning');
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

  const renderSprintSection = (sprint: ScrumSprint) => {
    const sprintItems = itemsBySprintId.get(sprint.id) ?? [];
    const filteredSprintItems = filteredItemsBySprintId.get(sprint.id) ?? [];
    const totalPoints = sprintItems.reduce((sum, i) => sum + i.storyPoints, 0);
    const isActive = sprint.status === 'active';

    return (
      <section
        key={sprint.id}
        className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.06] px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {sprint.name}
              </h2>
              <span
                className={`text-xs font-medium shrink-0 ${
                  isActive ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {isActive ? 'Active Sprint' : 'Planned'}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {sprintItems.length}{' '}
                {sprintItems.length === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{totalPoints} pts</span>
              {(sprint.startDate || sprint.endDate) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {sprint.startDate || 'TBD'} to {sprint.endDate || 'TBD'}
                  </span>
                </>
              )}
              {sprint.goal && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-600 dark:text-slate-400">Goal: {sprint.goal}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenNewItem(sprint.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Item</span>
            </button>

            {isActive ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('active_sprint')}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Open Board
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!onRequireEdit()) return;
                    setCompletingSprintId(sprint.id);
                  }}
                  className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
                >
                  Complete Sprint
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={Boolean(activeSprint)}
                  onClick={() => handleStartSprint(sprint.id)}
                  title={
                    activeSprint
                      ? 'Complete the current active sprint before starting another.'
                      : 'Start this sprint'
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <Play className="h-4 w-4 shrink-0" />
                  <span>Start Sprint</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePlannedSprint(sprint.id)}
                  aria-label={`Delete sprint ${sprint.name}`}
                  className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                </button>
              </>
            )}
          </div>
        </div>

        {sprintItems.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400 sm:px-5">
            No items in {sprint.name} yet. Move items from the Backlog below or
            click &ldquo;Add Item&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSprintItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70 sm:px-5 dark:hover:bg-slate-800/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {item.itemKey}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.itemType}</span>
                    <span aria-hidden="true">·</span>
                    <span className={priorityColorClass(item.priority)}>
                      {item.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {item.storyPoints} pts
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.status}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.title}
                    </span>
                    <DueDateBadge dueDate={item.dueDate} />
                    {item.attachments && item.attachments.length > 0 && (
                      <span
                        title={`${item.attachments.length} ${item.attachments.length === 1 ? 'attachment' : 'attachments'}`}
                        className="inline-flex items-center gap-1 rounded border border-slate-200/80 bg-slate-50/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300"
                      >
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span>{item.attachments.length}</span>
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAssignItemToSprint(item.id, null)}
                    className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  >
                    Move to Backlog
                  </button>
                  {customFields.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {customFields.map((field) => (
                        <div
                          key={field.id}
                          className="inline-flex items-center gap-1 text-[11px]"
                        >
                          <span className="text-slate-400 dark:text-slate-500">
                            {field.name}:
                          </span>
                          <CustomFieldCell
                            field={field}
                            value={item.customValues?.[field.id] ?? ''}
                            canEdit={canEdit}
                            onChange={(val) =>
                              handleUpdateItemCustomValue(
                                item.id,
                                field.id,
                                val
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                    <button
                      type="button"
                      onClick={() => handleOpenEditItem(item)}
                      className="rounded px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/25"
                    >
                      Edit ticket
                    </button>
                    {canEdit && (
                      <InlineDeleteButton
                        isConfirming={confirmDeleteId === item.id}
                        onRequestConfirm={() => setConfirmDeleteId(item.id)}
                        onConfirm={() => {
                          setConfirmDeleteId(null);
                          handleDeleteItem(item.id);
                        }}
                        onCancel={() => setConfirmDeleteId(null)}
                      />
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <main className="mx-auto max-w-[1440px] overflow-x-hidden px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span>Project Management</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>Scrum Board</span>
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
                  className="w-full max-w-xs sm:max-w-md min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                />
              </form>
            ) : (
              <>
                <h1 className="truncate font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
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
                    className="inline-flex shrink-0 items-center justify-center rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Navigation & Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div
            className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
            role="tablist"
            aria-label="Scrum views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'planning'}
              onClick={() => setActiveTab('planning')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                activeTab === 'planning'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <ListChecks className="h-4 w-4 shrink-0" />
              <span>Backlog &amp; Planning</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'active_sprint'}
              onClick={() => setActiveTab('active_sprint')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                activeTab === 'active_sprint'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Kanban className="h-4 w-4 shrink-0" />
              <span>Active Sprint</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                activeTab === 'history'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <History className="h-4 w-4 shrink-0" />
              <span>History</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'analytics'}
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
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
            onClick={() => {
              if (!onRequireEdit()) return;
              setSprintModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Create Sprint</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenNewItem(null)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 whitespace-nowrap hover:bg-slate-800 dark:hover:bg-white"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Backlog Item</span>
          </button>
        </div>
      </div>

      {/* Completion Confirmation Banner */}
      {lastCompletedBanner && (
        <div
          role="status"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              <strong>{lastCompletedBanner.sprintName}</strong> completed:{' '}
              <span className="tabular-nums">
                {lastCompletedBanner.completedCount} done (
                {lastCompletedBanner.completedPoints} pts)
              </span>
              {lastCompletedBanner.unfinishedCount > 0 && (
                <span>
                  {' '}
                  · {lastCompletedBanner.unfinishedCount} unfinished{' '}
                  {lastCompletedBanner.unfinishedCount === 1 ? 'item' : 'items'}{' '}
                  returned to Backlog
                </span>
              )}
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastCompletedBanner(null)}
            className="text-xs font-medium text-emerald-800 underline hover:text-emerald-950"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: BACKLOG & PLANNING */}
      {activeTab === 'planning' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <BoardFilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder="Search Scrum items by title, key, or description... (press /)"
                priorityFilter={filterPriority}
                onPriorityChange={setFilterPriority}
                typeFilter={filterType}
                onTypeChange={setFilterType}
                typeOptions={data.itemTypes}
                typeLabel="All types"
                assigneeFilter={filterAssignee}
                onAssigneeChange={setFilterAssignee}
                assigneeOptions={memberOptions}
                overdueOnly={overdueOnly}
                onOverdueToggle={() => setOverdueOnly((prev) => !prev)}
                onClearFilters={clearAllFilters}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!onRequireEdit()) return;
                setCustomFieldsModalOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>
                {customFields.length > 0
                  ? `Custom Fields (${customFields.length})`
                  : '+ Add Field'}
              </span>
            </button>
          </div>
          {/* Active & Planned Sprints */}
          {hasActiveFilters &&
          data.items.length > 0 &&
          filteredScrumItems.length === 0 ? (
            <FilteredEmptyState
              message="No Scrum items match your current filters."
              onClearFilters={clearAllFilters}
            />
          ) : (
            <>
              {activeSprint && renderSprintSection(activeSprint)}
              {plannedSprints.map((sprint) => renderSprintSection(sprint))}

              {/* Backlog Section */}
              <section className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-4 sm:px-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Backlog
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {backlogItems.length}{' '}
                  {backlogItems.length === 1 ? 'item' : 'items'} ·{' '}
                  <span className="font-mono">
                    {backlogItems.reduce((sum, i) => sum + i.storyPoints, 0)} pts
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenNewItem(null)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Add Backlog Item</span>
              </button>
            </div>

            {backlogItems.length === 0 ? (
              <div className="px-4 py-14 text-center sm:px-6">
                <ListChecks className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
                <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Your backlog is empty
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Create backlog items with story points and priorities, then
                  create a sprint to plan your cycle.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenNewItem(null)}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Create First Backlog Item</span>
                  </button>
                  {assignableSprints.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!onRequireEdit()) return;
                        setSprintModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4 shrink-0" />
                      <span>Create Sprint</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBacklogItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70 sm:px-5 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                          {item.itemKey}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.itemType}</span>
                        <span aria-hidden="true">·</span>
                        <span className={priorityColorClass(item.priority)}>
                          {item.priority}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700 tabular-nums dark:text-slate-300">
                          {item.storyPoints} pts
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </span>
                        <DueDateBadge dueDate={item.dueDate} />
                        {item.attachments && item.attachments.length > 0 && (
                          <span
                            title={`${item.attachments.length} ${item.attachments.length === 1 ? 'attachment' : 'attachments'}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-200/80 bg-slate-50/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300"
                          >
                            <Paperclip className="h-3 w-3 shrink-0" />
                            <span>{item.attachments.length}</span>
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {item.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {assignableSprints.length > 0 && (
                        <select
                          aria-label={`Assign ${item.title} to sprint`}
                          value=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleAssignItemToSprint(item.id, e.target.value);
                            }
                          }}
                          className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 focus:border-slate-900 focus:outline-none"
                        >
                          <option value="">Move to Sprint...</option>
                          {assignableSprints.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              {sp.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {customFields.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {customFields.map((field) => (
                            <div
                              key={field.id}
                              className="inline-flex items-center gap-1 text-[11px]"
                            >
                              <span className="text-slate-400 dark:text-slate-500">
                                {field.name}:
                              </span>
                              <CustomFieldCell
                                field={field}
                                value={item.customValues?.[field.id] ?? ''}
                                canEdit={canEdit}
                                onChange={(val) =>
                                  handleUpdateItemCustomValue(
                                    item.id,
                                    field.id,
                                    val
                                  )
                                }
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenEditItem(item)}
                        className="rounded px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-white/25"
                      >
                        Edit ticket
                      </button>
                      {canEdit && (
                        <InlineDeleteButton
                          isConfirming={confirmDeleteId === item.id}
                          onRequestConfirm={() => setConfirmDeleteId(item.id)}
                          onConfirm={() => {
                            setConfirmDeleteId(null);
                            handleDeleteItem(item.id);
                          }}
                          onCancel={() => setConfirmDeleteId(null)}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE SPRINT BOARD */}
      {activeTab === 'active_sprint' && (
        <div className="mt-6">
          {!activeSprint ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-16 text-center">
              <Kanban className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                No active sprint
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Create a sprint in Backlog &amp; Planning, assign items to it,
                and click Start Sprint to track progress across To Do, In
                Progress, and Done.
              </p>
              <div className="mt-5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('planning')}
                  className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
                >
                  Go to Backlog &amp; Planning
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Active Sprint Summary Header */}
              {(() => {
                const sprintItems = data.items.filter(
                  (i) => i.sprintId === activeSprint.id
                );
                const doneItems = sprintItems.filter(
                  (i) => i.status === doneStatus
                );
                const donePoints = doneItems.reduce(
                  (sum, i) => sum + i.storyPoints,
                  0
                );
                const totalPoints = sprintItems.reduce(
                  (sum, i) => sum + i.storyPoints,
                  0
                );
                return (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {activeSprint.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>
                          {doneItems.length} of {sprintItems.length} items done
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {donePoints} / {totalPoints} pts
                        </span>
                        {activeSprint.goal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-600 dark:text-slate-400">
                              Goal: {activeSprint.goal}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!onRequireEdit()) return;
                          setManageColumnsOpen(true);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Columns3 className="h-4 w-4 shrink-0" />
                        <span>Manage columns</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenNewItem(activeSprint.id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        <span>Add Sprint Item</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!onRequireEdit()) return;
                          setCompletingSprintId(activeSprint.id);
                        }}
                        className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
                      >
                        Complete Sprint
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Inline Add Sprint Column Form */}
              {addingStatus && (
                <form
                  onSubmit={handleAddSprintColumn}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-end"
                >
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="new-scrum-column"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Sprint Column Name
                    </label>
                    <input
                      id="new-scrum-column"
                      type="text"
                      value={newStatusName}
                      onChange={(e) => {
                        setNewStatusName(e.target.value);
                        if (statusError) setStatusError('');
                      }}
                      placeholder="e.g., Code Review, QA, Blocked"
                      autoFocus
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
                    />
                    {statusError && (
                      <p
                        className="mt-1 text-xs font-medium text-rose-600"
                        role="alert"
                      >
                        {statusError}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
                    >
                      Save Column
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingStatus(false);
                        setStatusError('');
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Customizable Scrum Status Columns */}
              <BoardFilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder="Search sprint items by title, key, or description... (press /)"
                priorityFilter={filterPriority}
                onPriorityChange={setFilterPriority}
                typeFilter={filterType}
                onTypeChange={setFilterType}
                typeOptions={data.itemTypes}
                typeLabel="All types"
                assigneeFilter={filterAssignee}
                onAssigneeChange={setFilterAssignee}
                assigneeOptions={memberOptions}
                overdueOnly={overdueOnly}
                onOverdueToggle={() => setOverdueOnly((prev) => !prev)}
                onClearFilters={clearAllFilters}
                hasActiveFilters={hasActiveFilters}
              />
              {hasActiveFilters &&
              activeSprintBoard.hasAnyItems &&
              activeSprintBoard.totalFiltered === 0 ? (
                <FilteredEmptyState
                  message="No sprint items match your current filters."
                  onClearFilters={clearAllFilters}
                />
              ) : (
              <div className="-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:snap-none [-webkit-overflow-scrolling:touch]">
                {statuses.map((statusCol, colIndex) => {
                  const statusBucket = activeSprintBoard.byStatus.get(statusCol);
                  const colItems = statusBucket?.items ?? [];
                  const colPoints = statusBucket?.points ?? 0;
                  const isDropTarget = dragOverStatus === statusCol;

                  return (
                    <section
                      key={statusCol}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverStatus(statusCol);
                      }}
                      onDragLeave={() => {
                        if (dragOverStatus === statusCol) {
                          setDragOverStatus(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverStatus(null);
                        if (draggedItemId) {
                          handleChangeItemStatus(draggedItemId, statusCol);
                          setDraggedItemId(null);
                        }
                      }}
                      className={`flex min-h-[260px] w-[85vw] max-w-[330px] shrink-0 snap-start flex-col rounded-xl border dark:bg-slate-900/60 transition-colors duration-150 md:w-[300px] md:max-w-none lg:flex-1 lg:min-w-[280px] ${
                        isDropTarget
                          ? 'border-slate-400 bg-[#E4E9F0] dark:border-white/25 dark:bg-slate-800/80'
                          : 'border-[#DCE2EA] bg-[#EEF2F6] dark:border-white/[0.08]'
                      }`}
                    >
                      {(() => {
                        const wipLimit = data.statusWipLimits?.[statusCol] ?? null;
                        const isOverWip =
                          wipLimit != null && colItems.length > wipLimit;
                        return (
                          <div
                            className={`flex items-center justify-between gap-2 border-b px-3.5 py-3 ${
                              isOverWip
                                ? 'border-amber-300/90 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/30'
                                : 'border-slate-200/80 dark:border-white/[0.08]'
                            }`}
                          >
                            {editingStatus === statusCol ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleRenameSprintColumn(statusCol);
                                }}
                                className="flex min-w-0 flex-1 items-center"
                              >
                                <input
                                  type="text"
                                  value={editingStatusDraft}
                                  onChange={(e) =>
                                    setEditingStatusDraft(e.target.value)
                                  }
                                  onBlur={() =>
                                    handleRenameSprintColumn(statusCol)
                                  }
                                  autoFocus
                                  aria-label="Edit sprint column name"
                                  className="w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                                />
                              </form>
                            ) : (
                              <div className="flex min-w-0 items-center gap-2">
                                <h3 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {statusCol}
                                </h3>
                                {editingWipStatus === statusCol ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      handleSaveWipLimit(statusCol);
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
                                        handleSaveWipLimit(statusCol)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
                                          setEditingWipStatus(null);
                                        }
                                      }}
                                      placeholder="WIP"
                                      autoFocus
                                      aria-label={`WIP limit for ${statusCol}`}
                                      className="w-12 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                    />
                                  </form>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingWipStatus(statusCol);
                                      setWipDraft(
                                        wipLimit != null ? String(wipLimit) : ''
                                      );
                                    }}
                                    title={
                                      isOverWip
                                        ? `WIP limit exceeded (${colItems.length}/${wipLimit}) — click to adjust`
                                        : 'Click to set optional WIP limit'
                                    }
                                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                                      isOverWip
                                        ? 'bg-amber-200/70 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                                        : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                    }`}
                                  >
                                    {wipLimit != null
                                      ? `${colItems.length}/${wipLimit}`
                                      : colItems.length}{' '}
                                    · {colPoints}p
                                  </button>
                                )}
                              </div>
                            )}

                            <ColumnActionsMenu
                              columnName={statusCol}
                              canMoveLeft={colIndex > 0}
                              canMoveRight={colIndex < statuses.length - 1}
                              canDelete={statuses.length > 1}
                              onRename={() => {
                                if (!onRequireEdit()) return;
                                setEditingStatus(statusCol);
                                setEditingStatusDraft(statusCol);
                              }}
                              onMoveLeft={() =>
                                handleReorderSprintColumn(statusCol, 'left')
                              }
                              onMoveRight={() =>
                                handleReorderSprintColumn(statusCol, 'right')
                              }
                              onDelete={() =>
                                handleDeleteSprintColumn(statusCol)
                              }
                            />
                          </div>
                        );
                      })()}

                      <div className="flex flex-1 flex-col gap-2.5 p-3">
                        {colItems.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-slate-300/80 bg-[#F8FAFC] dark:border-slate-800 dark:bg-transparent px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                            No items in {statusCol}
                          </div>
                        ) : (
                          colItems.map((item) => {
                            const primaryTag = item.tags?.[0];
                            const dotClass = priorityDotClass(item.priority);

                            return (
                              <article
                                key={item.id}
                                draggable={canEdit}
                                onClick={() => handleOpenEditItem(item)}
                                onDragStart={(e) => {
                                  setDraggedItemId(item.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => {
                                  setDraggedItemId(null);
                                  setDragOverStatus(null);
                                }}
                                className={`group cursor-pointer rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-slate-900 p-3.5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/[0.16] ${
                                  draggedItemId === item.id
                                    ? 'opacity-60 shadow-sm'
                                    : ''
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                                    {item.title}
                                  </h4>
                                  {canEdit && (
                                    <InlineDeleteButton
                                      revealOnGroupHover
                                      isConfirming={confirmDeleteId === item.id}
                                      onRequestConfirm={() =>
                                        setConfirmDeleteId(item.id)
                                      }
                                      onConfirm={() => {
                                        setConfirmDeleteId(null);
                                        handleDeleteItem(item.id);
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
                                      <span className={priorityColorClass(item.priority)}>
                                        {item.priority}
                                      </span>
                                    </div>

                                    {primaryTag ? (
                                      <span className="max-w-[120px] truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-slate-800 dark:text-slate-300">
                                        {primaryTag}
                                      </span>
                                    ) : item.dueDate ? (
                                      <DueDateBadge dueDate={item.dueDate} />
                                    ) : null}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {item.assignee?.trim() && (
                                      <span
                                        title={`Assignee: ${item.assignee}`}
                                        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[9px] font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/10"
                                      >
                                        {getUserInitials(item.assignee)}
                                      </span>
                                    )}
                                    <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                                      {item.itemKey}
                                    </span>
                                  </div>
                                </div>
                              </article>
                            );
                          })
                        )}

                        {activeSprint &&
                          (inlineAddStatus === statusCol ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleInlineCreateSprintItem(
                                  statusCol,
                                  activeSprint.id
                                );
                              }}
                              className="mt-1 space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <input
                                type="text"
                                value={inlineAddTitle}
                                onChange={(e) =>
                                  setInlineAddTitle(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    setInlineAddStatus(null);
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
                                    setInlineAddStatus(null);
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
                                setInlineAddStatus(statusCol);
                                setInlineAddTitle('');
                              }}
                              className="mt-0.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent py-2 text-xs font-medium text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-900 dark:hover:text-white"
                            >
                              <Plus className="h-3.5 w-3.5 shrink-0" />
                              <span>Add ticket</span>
                            </button>
                          ))}
                      </div>
                    </section>
                  );
                })}
              </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SPRINT HISTORY */}
      {activeTab === 'history' && (
        <div className="mt-6">
          {completedSprints.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-16 text-center">
              <History className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                No completed sprints yet
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Completed sprints and their completion summaries will appear
                here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {completedSprints.map((sprint) => {
                const summary = sprint.summary;
                return (
                  <section
                    key={sprint.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {sprint.name}
                        </h3>
                        {sprint.goal && (
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                            Goal: {sprint.goal}
                          </p>
                        )}
                      </div>
                      {sprint.completedAt && (
                        <div className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                          Completed{' '}
                          {new Date(sprint.completedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    {summary && (
                      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 sm:grid-cols-2">
                        <div>
                          <div className="text-xs font-medium text-emerald-700 tabular-nums">
                            Completed: {summary.completedCount} items (
                            {summary.completedPoints} pts)
                          </div>
                          {summary.completedItemTitles.length > 0 ? (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-600 dark:text-slate-400">
                              {summary.completedItemTitles.map((t, i) => (
                                <li key={`${t}-${i}`}>{t}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                              No items completed in this sprint.
                            </p>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-medium text-amber-700 tabular-nums">
                            Returned to Backlog: {summary.unfinishedCount} items
                            ({summary.unfinishedPoints} pts)
                          </div>
                          {summary.returnedItemTitles.length > 0 ? (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-600 dark:text-slate-400">
                              {summary.returnedItemTitles.map((t, i) => (
                                <li key={`${t}-${i}`}>{t}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                              All sprint items were completed.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="mt-6">
          <BoardAnalyticsView
            boardTitle={workspace.name}
            payload={{ kind: 'scrum', data }}
            onUpdateLayout={(analyticsLayout) =>
              onUpdateData((prev) => ({ ...prev, analyticsLayout }))
            }
          />
        </div>
      )}

      {/* Modals */}
      <ScrumItemModal
        open={itemModalOpen}
        item={editingItem}
        defaultSprintId={defaultSprintId}
        sprints={data.sprints}
        itemTypes={data.itemTypes}
        statuses={statuses}
        currentUserName={currentUser.name}
        memberOptions={memberOptions}
        canEdit={canEdit}
        onRequireEdit={onRequireEdit}
        onClose={() => setItemModalOpen(false)}
        onAddCustomType={handleAddCustomType}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
      />

      <CreateSprintModal
        open={sprintModalOpen}
        onClose={() => setSprintModalOpen(false)}
        onCreate={handleCreateSprint}
      />

      <CompleteSprintModal
        open={Boolean(completingSprintId)}
        sprint={completingSprint}
        preview={completionPreview}
        onClose={() => setCompletingSprintId(null)}
        onConfirmComplete={handleConfirmCompleteSprint}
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
        columns={statuses.map((st) => ({
          id: st,
          name: st,
          itemCount: activeSprint
            ? data.items.filter(
                (i) => i.sprintId === activeSprint.id && i.status === st
              ).length
            : 0,
          wipLimit: data.statusWipLimits?.[st] ?? null,
        }))}
        onClose={() => setManageColumnsOpen(false)}
        onAddColumn={(colName) => {
          if (statuses.some((s) => s.toLowerCase() === colName.toLowerCase())) {
            return 'A column with that name already exists.';
          }
          onUpdateData((prev) => ({
            ...prev,
            statuses: [...getScrumStatuses(prev), colName],
          }));
        }}
        onRenameColumn={(oldName, nextName) => {
          if (
            oldName === nextName ||
            statuses.some((s) => s.toLowerCase() === nextName.toLowerCase())
          ) {
            return;
          }
          onUpdateData((prev) => ({
            ...prev,
            statuses: getScrumStatuses(prev).map((s) =>
              s === oldName ? nextName : s
            ),
            items: prev.items.map((item) =>
              item.status === oldName ? { ...item, status: nextName } : item
            ),
          }));
        }}
        onMoveColumn={(st, dir) => handleReorderSprintColumn(st, dir)}
        onUpdateWipLimit={(st, limit) => {
          onUpdateData((prev) => ({
            ...prev,
            statusWipLimits: {
              ...(prev.statusWipLimits ?? {}),
              [st]: limit,
            },
          }));
        }}
        onDeleteColumn={(st) => handleDeleteSprintColumn(st)}
      />

      {detailItem && (
        <TicketDetailView
          boardName={workspace.name}
          currentUser={currentUser}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
          payload={{
            kind: 'scrum',
            item: detailItem,
            statuses,
            itemTypes: data.itemTypes,
            sprints: data.sprints,
            customFields,
            onUpdate: (nextItem) => {
              onUpdateData((prev) => ({
                ...prev,
                items: prev.items.map((i) =>
                  i.id === nextItem.id ? nextItem : i
                ),
              }));
            },
          }}
          onDelete={(id) => {
            handleDeleteItem(id);
            setDetailItemId(null);
          }}
          onClose={() => setDetailItemId(null)}
        />
      )}
    </main>
  );
}
