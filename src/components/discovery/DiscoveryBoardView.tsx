import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Columns3,
  Compass,
  Download,
  List,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  DISCOVERY_STATUSES,
  DiscoveryBoardData,
  DiscoveryItem,
  DiscoveryStatus,
  DiscoveryWorkspace,
  Priority,
} from '../../types/models';
import { createId } from '../../storage/repository';
import { generateDiscoveryCsv, triggerCsvDownload } from '../../utils/csv';
import {
  DEFAULT_PRIORITY,
  normalizePriority,
  priorityDotClass,
} from '../../utils/priority';
import { FilteredEmptyState } from '../BoardFilterBar';
import { InlineDeleteButton } from '../InlineDeleteButton';
import { ColumnActionsMenu } from '../ColumnActionsMenu';
import { CustomFieldCell } from '../CustomFieldCell';
import { CustomFieldsModal } from '../CustomFieldsModal';
import { ManageColumnsModal } from '../ManageColumnsModal';
import { CurrentUserInfo, TicketDetailView } from '../TicketDetailView';
import { BoardAnalyticsView } from '../analytics/BoardAnalyticsView';
import { getUserInitials } from '../../utils/auth';
import { collectWorkspaceMembers } from '../../utils/people';
import { DiscoveryItemModal } from './DiscoveryItemModal';

type DiscoveryViewMode = 'board' | 'list' | 'analytics';

interface DiscoveryBoardViewProps {
  workspace: DiscoveryWorkspace;
  currentUser?: CurrentUserInfo;
  canEdit: boolean;
  quickCreateSignal?: number;
  onRequireEdit: () => boolean;
  onUpdateData: (updater: (data: DiscoveryBoardData) => DiscoveryBoardData) => void;
  onRenameWorkspace: (name: string) => void;
  onNotify?: (message: string) => void;
}

function statusTextColor(status: DiscoveryStatus): string {
  switch (status) {
    case 'Validated':
      return 'text-emerald-700 font-medium';
    case 'Exploring':
      return 'text-blue-700 font-medium';
    case 'Parked':
      return 'text-slate-500';
    default:
      return 'text-slate-800 font-medium';
  }
}

export function DiscoveryBoardView({
  workspace,
  currentUser = { id: 'local', name: 'Studio Owner' },
  canEdit,
  quickCreateSignal = 0,
  onRequireEdit,
  onUpdateData,
  onRenameWorkspace,
  onNotify,
}: DiscoveryBoardViewProps) {
  const { data } = workspace;
  const [viewMode, setViewMode] = useState<DiscoveryViewMode>('board');
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | DiscoveryStatus>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Workspace rename
  const [renamingWs, setRenamingWs] = useState(false);
  const [wsNameDraft, setWsNameDraft] = useState(workspace.name);

  // Customizable Discovery Columns
  const [addingStage, setAddingStage] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [stageError, setStageError] = useState('');
  const [editingStage, setEditingStage] = useState<string | null>(null);
  const [editingStageDraft, setEditingStageDraft] = useState('');
  const [editingWipStage, setEditingWipStage] = useState<string | null>(null);
  const [wipDraft, setWipDraft] = useState('');
  const [inlineAddStage, setInlineAddStage] = useState<string | null>(null);
  const [inlineAddTitle, setInlineAddTitle] = useState('');
  const [customFieldsModalOpen, setCustomFieldsModalOpen] = useState(false);
  const [manageColumnsOpen, setManageColumnsOpen] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DiscoveryItem | null>(null);
  const [defaultModalStatus, setDefaultModalStatus] = useState<string>('New');

  // Drag-and-drop
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);

  const statuses = useMemo(
    () =>
      data.statuses && data.statuses.length > 0
        ? data.statuses
        : [...DISCOVERY_STATUSES],
    [data.statuses]
  );

  useEffect(() => {
    if (quickCreateSignal === 0) return;
    if (!onRequireEdit()) return;
    setEditingItem(null);
    setDefaultModalStatus(statuses[0] || 'New');
    setModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreateSignal]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: data.items.length };
    statuses.forEach((st) => {
      counts[st] = data.items.filter((i) => i.status === st).length;
    });
    return counts;
  }, [data.items, statuses]);

  const memberOptions = useMemo(
    () => collectWorkspaceMembers(currentUser.name, data.items),
    [currentUser.name, data.items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.items.filter((item) => {
      if (
        viewMode === 'list' &&
        statusFilter !== 'All' &&
        item.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.problemOrOpportunity.toLowerCase().includes(q) ||
        item.insightOrEvidence.toLowerCase().includes(q) ||
        item.nextStep.toLowerCase().includes(q) ||
        (item.assignee ?? '').toLowerCase().includes(q) ||
        (item.reporter ?? '').toLowerCase().includes(q)
      );
    });
  }, [data.items, statusFilter, searchQuery, viewMode]);

  const filteredItemsByStatus = useMemo(() => {
    const map = new Map<string, DiscoveryItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.status);
      if (list) list.push(item);
      else map.set(item.status, [item]);
    }
    return map;
  }, [filteredItems]);

  const handleOpenNew = (presetStatus?: string) => {
    if (!onRequireEdit()) return;
    setEditingItem(null);
    setDefaultModalStatus(presetStatus || statuses[0] || 'New');
    setModalOpen(true);
  };

  const handleOpenEdit = (item: DiscoveryItem) => {
    setDetailItemId(item.id);
  };

  const detailItem = useMemo(
    () => data.items.find((i) => i.id === detailItemId) ?? null,
    [data.items, detailItemId]
  );

  const handleSave = (values: {
    id?: string;
    problemOrOpportunity: string;
    insightOrEvidence: string;
    status: DiscoveryStatus;
    nextStep: string;
    priority: Priority;
    assignee: string;
    reporter: string;
    tags: string[];
    checklist: ChecklistItem[];
    impact: number;
    effort: number;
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
                  problemOrOpportunity: values.problemOrOpportunity,
                  insightOrEvidence: values.insightOrEvidence,
                  status: values.status,
                  nextStep: values.nextStep,
                  priority: values.priority,
                  assignee: values.assignee,
                  reporter: values.reporter,
                  tags: values.tags,
                  checklist: values.checklist,
                  impact: values.impact,
                  effort: values.effort,
                  updatedAt: nowIso,
                }
              : item
          ),
        };
      }
      const created: DiscoveryItem = {
        id: createId('disc'),
        problemOrOpportunity: values.problemOrOpportunity,
        insightOrEvidence: values.insightOrEvidence,
        status: values.status,
        nextStep: values.nextStep,
        priority: values.priority,
        assignee: values.assignee,
        reporter: values.reporter,
        tags: values.tags,
        checklist: values.checklist,
        impact: values.impact,
        effort: values.effort,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        items: [created, ...prev.items],
      };
    });
  };

  const handleInlineCreate = (stageName: string) => {
    const trimmed = inlineAddTitle.trim();
    if (!trimmed) return;
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      const created: DiscoveryItem = {
        id: createId('disc'),
        problemOrOpportunity: trimmed,
        insightOrEvidence: '',
        status: stageName,
        nextStep: '',
        priority: DEFAULT_PRIORITY,
        assignee: '',
        reporter: currentUser.name,
        tags: [],
        checklist: [],
        impact: 3,
        effort: 3,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        items: [...prev.items, created],
      };
    });
    setInlineAddTitle('');
    setInlineAddStage(null);
  };

  const handleSaveWipLimit = (stageName: string) => {
    const trimmed = wipDraft.trim();
    const parsed = trimmed === '' ? null : Math.max(1, parseInt(trimmed, 10));
    if (trimmed !== '' && Number.isNaN(parsed)) {
      setEditingWipStage(null);
      return;
    }
    if (onRequireEdit()) {
      onUpdateData((prev) => ({
        ...prev,
        statusWipLimits: {
          ...(prev.statusWipLimits ?? {}),
          [stageName]: parsed,
        },
      }));
    }
    setEditingWipStage(null);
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

  const handleDelete = (itemId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
  };

  const handleQuickStatus = (itemId: string, status: DiscoveryStatus) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, status, updatedAt: nowIso } : item
      ),
    }));
  };

  const handleAddStage = (event: React.FormEvent) => {
    event.preventDefault();
    if (!onRequireEdit()) return;
    const trimmed = newStageName.trim();
    if (!trimmed) {
      setStageError('Enter a column name.');
      return;
    }
    if (statuses.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setStageError('A column with that name already exists.');
      return;
    }
    onUpdateData((prev) => {
      const current =
        prev.statuses && prev.statuses.length > 0
          ? prev.statuses
          : [...DISCOVERY_STATUSES];
      return {
        ...prev,
        statuses: [...current, trimmed],
      };
    });
    setNewStageName('');
    setStageError('');
    setAddingStage(false);
  };

  const handleRenameStage = (oldName: string) => {
    if (!onRequireEdit()) return;
    const trimmed = editingStageDraft.trim();
    if (
      trimmed &&
      trimmed !== oldName &&
      !statuses.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      onUpdateData((prev) => {
        const current =
          prev.statuses && prev.statuses.length > 0
            ? prev.statuses
            : [...DISCOVERY_STATUSES];
        return {
          ...prev,
          statuses: current.map((s) => (s === oldName ? trimmed : s)),
          items: prev.items.map((item) =>
            item.status === oldName ? { ...item, status: trimmed } : item
          ),
        };
      });
      if (statusFilter === oldName) {
        setStatusFilter(trimmed);
      }
    }
    setEditingStage(null);
    setEditingStageDraft('');
  };

  const handleReorderStage = (stageName: string, dir: 'left' | 'right') => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => {
      const current = [
        ...(prev.statuses && prev.statuses.length > 0
          ? prev.statuses
          : [...DISCOVERY_STATUSES]),
      ];
      const idx = current.indexOf(stageName);
      if (idx === -1) return prev;
      const target = dir === 'left' ? idx - 1 : idx + 1;
      if (target < 0 || target >= current.length) return prev;
      const [moved] = current.splice(idx, 1);
      current.splice(target, 0, moved);
      return { ...prev, statuses: current };
    });
  };

  const handleDeleteStage = (stageName: string) => {
    if (!onRequireEdit()) return;
    if (statuses.length <= 1) return;
    onUpdateData((prev) => {
      const current =
        prev.statuses && prev.statuses.length > 0
          ? prev.statuses
          : [...DISCOVERY_STATUSES];
      const remaining = current.filter((s) => s !== stageName);
      const fallback = remaining[0] ?? 'New';
      return {
        ...prev,
        statuses: remaining,
        items: prev.items.map((item) =>
          item.status === stageName ? { ...item, status: fallback } : item
        ),
      };
    });
    if (statusFilter === stageName) {
      setStatusFilter('All');
    }
  };

  const handleExportCsv = () => {
    const csv = generateDiscoveryCsv(data);
    const safeSlug = workspace.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    triggerCsvDownload(`${safeSlug || 'discovery'}-items.csv`, csv);
    onNotify?.('Discovery CSV export downloaded.');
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
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span>Product Management</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>Discovery</span>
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

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div
            className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
            role="tablist"
            aria-label="Discovery views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'board'}
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                viewMode === 'board'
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
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                viewMode === 'list'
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
              aria-selected={viewMode === 'analytics'}
              onClick={() => setViewMode('analytics')}
              className={`inline-flex items-center gap-2 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                viewMode === 'analytics'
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
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenNew()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 whitespace-nowrap hover:bg-slate-800 dark:hover:bg-white"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Discovery Item</span>
          </button>
        </div>
      </div>

      {/* Inline Add Column Form */}
      {addingStage && viewMode === 'board' && (
        <form
          onSubmit={handleAddStage}
          className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-end"
        >
          <div className="min-w-0 flex-1">
            <label
              htmlFor="new-discovery-column"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Discovery Column Name
            </label>
            <input
              id="new-discovery-column"
              type="text"
              value={newStageName}
              onChange={(e) => {
                setNewStageName(e.target.value);
                if (stageError) setStageError('');
              }}
              placeholder="e.g., Interviews, Testing, Ready for Delivery"
              autoFocus
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
            />
            {stageError && (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {stageError}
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
                setAddingStage(false);
                setStageError('');
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter / Search Bar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {viewMode === 'list' ? (
          <div
            className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
            role="tablist"
            aria-label="Filter discovery items by status"
          >
            {(['All', ...statuses] as const).map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                role="tab"
                aria-selected={statusFilter === statusOption}
                onClick={() => setStatusFilter(statusOption)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  statusFilter === statusOption
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span>{statusOption}</span>
                <span className="ml-1.5 font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {statusCounts[statusOption] ?? 0}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {data.items.length}{' '}
            {data.items.length === 1 ? 'discovery item' : 'discovery items'} across{' '}
            {statuses.length} {statuses.length === 1 ? 'stage' : 'stages'}
          </div>
        )}

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 shrink-0 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="board-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search discovery items"
              placeholder="Search problems or insights... (press /)"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </div>
          {viewMode === 'list' && (
            <button
              type="button"
              onClick={() => {
                if (!onRequireEdit()) return;
                setCustomFieldsModalOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>
                {customFields.length > 0
                  ? `Custom Fields (${customFields.length})`
                  : '+ Add Field'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* BOARD VIEW (DEFAULT) */}
      {viewMode === 'board' && (
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                if (!onRequireEdit()) return;
                setManageColumnsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Columns3 className="h-3.5 w-3.5 shrink-0" />
              <span>Manage columns</span>
            </button>
          </div>
          {data.items.length > 0 &&
          Boolean(searchQuery.trim()) &&
          filteredItems.length === 0 ? (
            <FilteredEmptyState
              message="No discovery items match your search."
              onClearFilters={() => setSearchQuery('')}
            />
          ) : (
            <div className="-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:snap-none [-webkit-overflow-scrolling:touch]">
          {statuses.map((stageName, stageIdx) => {
            const stageItems = filteredItemsByStatus.get(stageName) ?? [];
            const isDropTarget = dragOverStatus === stageName;

            return (
              <section
                key={stageName}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStatus(stageName);
                }}
                onDragLeave={() => {
                  if (dragOverStatus === stageName) {
                    setDragOverStatus(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStatus(null);
                  if (draggedItemId) {
                    handleQuickStatus(draggedItemId, stageName);
                    setDraggedItemId(null);
                  }
                }}
                className={`flex w-[85vw] max-w-[330px] shrink-0 snap-start flex-col rounded-xl border dark:bg-slate-900/60 transition-colors duration-150 md:w-[300px] md:max-w-none lg:w-80 ${
                  isDropTarget
                    ? 'border-slate-400 bg-[#E4E9F0] dark:border-white/25 dark:bg-slate-800/80'
                    : 'border-[#DCE2EA] bg-[#EEF2F6] dark:border-white/[0.08]'
                }`}
              >
                {(() => {
                  const wipLimit = data.statusWipLimits?.[stageName] ?? null;
                  const isOverWip =
                    wipLimit != null && stageItems.length > wipLimit;
                  return (
                    <div
                      className={`flex items-center justify-between gap-2 border-b px-3.5 py-3 ${
                        isOverWip
                          ? 'border-amber-300/90 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/30'
                          : 'border-slate-200/80 dark:border-white/[0.08]'
                      }`}
                    >
                      {editingStage === stageName ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleRenameStage(stageName);
                          }}
                          className="flex min-w-0 flex-1 items-center"
                        >
                          <input
                            type="text"
                            value={editingStageDraft}
                            onChange={(e) =>
                              setEditingStageDraft(e.target.value)
                            }
                            onBlur={() => handleRenameStage(stageName)}
                            autoFocus
                            aria-label="Edit discovery column name"
                            className="w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                          />
                        </form>
                      ) : (
                        <div className="flex min-w-0 items-center gap-2">
                          <h2 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {stageName}
                          </h2>
                          {editingWipStage === stageName ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSaveWipLimit(stageName);
                              }}
                              className="inline-flex items-center"
                            >
                              <input
                                type="number"
                                min={1}
                                value={wipDraft}
                                onChange={(e) => setWipDraft(e.target.value)}
                                onBlur={() => handleSaveWipLimit(stageName)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    setEditingWipStage(null);
                                  }
                                }}
                                placeholder="WIP"
                                autoFocus
                                aria-label={`WIP limit for ${stageName}`}
                                className="w-12 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              />
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWipStage(stageName);
                                setWipDraft(
                                  wipLimit != null ? String(wipLimit) : ''
                                );
                              }}
                              title={
                                isOverWip
                                  ? `WIP limit exceeded (${stageItems.length}/${wipLimit}) — click to adjust`
                                  : 'Click to set optional WIP limit'
                              }
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                                isOverWip
                                  ? 'bg-amber-200/70 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                                  : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                              }`}
                            >
                              {wipLimit != null
                                ? `${stageItems.length}/${wipLimit}`
                                : stageItems.length}
                            </button>
                          )}
                        </div>
                      )}

                      <ColumnActionsMenu
                        columnName={stageName}
                        canMoveLeft={stageIdx > 0}
                        canMoveRight={stageIdx < statuses.length - 1}
                        canDelete={statuses.length > 1}
                        onRename={() => {
                          if (!onRequireEdit()) return;
                          setEditingStage(stageName);
                          setEditingStageDraft(stageName);
                        }}
                        onMoveLeft={() => handleReorderStage(stageName, 'left')}
                        onMoveRight={() =>
                          handleReorderStage(stageName, 'right')
                        }
                        onDelete={() => handleDeleteStage(stageName)}
                      />
                    </div>
                  );
                })()}

                <div className="flex flex-1 flex-col gap-2.5 p-3">
                  {stageItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300/80 bg-[#F8FAFC] dark:border-slate-800 dark:bg-transparent px-3 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      No items in {stageName}
                    </div>
                  ) : (
                    stageItems.map((item) => {
                      const priority = normalizePriority(item.priority);
                      const primaryTag = item.tags?.[0];
                      const dotClass = priorityDotClass(priority);

                      return (
                        <article
                          key={item.id}
                          draggable={canEdit}
                          onClick={() => handleOpenEdit(item)}
                          onDragStart={(e) => {
                            setDraggedItemId(item.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedItemId(null);
                            setDragOverStatus(null);
                          }}
                          className={`group cursor-pointer rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-slate-900 p-3.5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/[0.16] ${
                            draggedItemId === item.id ? 'opacity-60 shadow-sm' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                              {item.problemOrOpportunity}
                            </h3>
                            {canEdit && (
                              <InlineDeleteButton
                                revealOnGroupHover
                                isConfirming={confirmDeleteId === item.id}
                                onRequestConfirm={() =>
                                  setConfirmDeleteId(item.id)
                                }
                                onConfirm={() => {
                                  setConfirmDeleteId(null);
                                  handleDelete(item.id);
                                }}
                                onCancel={() => setConfirmDeleteId(null)}
                              />
                            )}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                                aria-hidden="true"
                              />
                              <span>{priority}</span>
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
                              {primaryTag && (
                                <span className="max-w-[140px] truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-slate-800 dark:text-slate-300">
                                  {primaryTag}
                                </span>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}

                  {inlineAddStage === stageName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleInlineCreate(stageName);
                      }}
                      className="mt-1 space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <input
                        type="text"
                        value={inlineAddTitle}
                        onChange={(e) => setInlineAddTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setInlineAddStage(null);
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
                            setInlineAddStage(null);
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
                        setInlineAddStage(stageName);
                        setInlineAddTitle('');
                      }}
                      className="mt-0.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent py-2 text-xs font-medium text-slate-500 dark:text-slate-400 transition-colors duration-150 hover:border-slate-200/80 hover:bg-white hover:text-slate-900 dark:hover:border-white/[0.08] dark:hover:bg-slate-900 dark:hover:text-white"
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

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <div className="mt-6">
          {data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-16 text-center">
              <Compass className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                No discovery items yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Log your first user problem or opportunity along with evidence,
                validation status, and the next concrete step.
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => handleOpenNew()}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>Add First Discovery Item</span>
                </button>
              </div>
            </div>
          ) : filteredItems.length === 0 ? (
            <FilteredEmptyState
              message="No discovery items match your current filters."
              onClearFilters={() => {
                setSearchQuery('');
                setStatusFilter('All');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-xs ${statusTextColor(item.status)}`}
                      >
                        {item.status}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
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
                              handleDelete(item.id);
                            }}
                            onCancel={() => setConfirmDeleteId(null)}
                          />
                        )}
                      </div>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                      {item.problemOrOpportunity}
                    </h3>

                    {item.insightOrEvidence && (
                      <div className="mt-3">
                        <div className="text-xs font-medium text-slate-400 dark:text-slate-500">
                          User Insight / Evidence
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {item.insightOrEvidence}
                        </p>
                      </div>
                    )}

                    {item.nextStep && (
                      <div className="mt-3">
                        <div className="text-xs font-medium text-slate-400 dark:text-slate-500">
                          Next Step
                        </div>
                        <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">
                          {item.nextStep}
                        </p>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Assignee:{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {item.assignee?.trim() || 'Unassigned'}
                        </span>
                      </span>
                      <span>
                        Reporter:{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {item.reporter?.trim() || currentUser.name}
                        </span>
                      </span>
                    </div>

                    {customFields.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        {customFields.map((field) => (
                          <div
                            key={field.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-slate-400 dark:text-slate-500">
                              {field.name}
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
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <label
                      htmlFor={`discovery-status-${item.id}`}
                      className="text-xs text-slate-400 dark:text-slate-500"
                    >
                      Update status
                    </label>
                    <select
                      id={`discovery-status-${item.id}`}
                      value={item.status}
                      onChange={(e) =>
                        handleQuickStatus(
                          item.id,
                          e.target.value as DiscoveryStatus
                        )
                      }
                      className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 focus:border-slate-900 focus:outline-none"
                    >
                      {statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS VIEW */}
      {viewMode === 'analytics' && (
        <div className="mt-6">
          <BoardAnalyticsView
            boardTitle={workspace.name}
            payload={{ kind: 'discovery', data }}
            onUpdateLayout={(analyticsLayout) =>
              onUpdateData((prev) => ({ ...prev, analyticsLayout }))
            }
          />
        </div>
      )}

      <DiscoveryItemModal
        open={modalOpen}
        item={editingItem}
        statuses={statuses}
        defaultStatus={defaultModalStatus}
        currentUserName={currentUser.name}
        memberOptions={memberOptions}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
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
          itemCount: data.items.filter((i) => i.status === st).length,
          wipLimit: data.statusWipLimits?.[st] ?? null,
        }))}
        onClose={() => setManageColumnsOpen(false)}
        onAddColumn={(colName) => {
          if (statuses.some((s) => s.toLowerCase() === colName.toLowerCase())) {
            return 'A column with that name already exists.';
          }
          onUpdateData((prev) => ({
            ...prev,
            statuses: [
              ...(prev.statuses && prev.statuses.length > 0
                ? prev.statuses
                : [...DISCOVERY_STATUSES]),
              colName,
            ],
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
            statuses: (prev.statuses && prev.statuses.length > 0
              ? prev.statuses
              : [...DISCOVERY_STATUSES]
            ).map((s) => (s === oldName ? nextName : s)),
            items: prev.items.map((item) =>
              item.status === oldName ? { ...item, status: nextName } : item
            ),
          }));
        }}
        onMoveColumn={(st, dir) => handleReorderStage(st, dir)}
        onUpdateWipLimit={(st, limit) => {
          onUpdateData((prev) => ({
            ...prev,
            statusWipLimits: {
              ...(prev.statusWipLimits ?? {}),
              [st]: limit,
            },
          }));
        }}
        onDeleteColumn={(st) => handleDeleteStage(st)}
      />

      {detailItem && (
        <TicketDetailView
          boardName={workspace.name}
          currentUser={currentUser}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
          payload={{
            kind: 'discovery',
            item: detailItem,
            statuses,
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
            handleDelete(id);
            setDetailItemId(null);
          }}
          onClose={() => setDetailItemId(null)}
        />
      )}
    </main>
  );
}
