import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Columns3,
  Download,
  Layers,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  CustomProductBoardData,
  CustomProductItem,
  CustomProductStage,
  CustomProductWorkspace,
  Priority,
} from '../../types/models';
import { createId } from '../../storage/repository';
import { reorderByIndex } from '../../utils/kanban';
import {
  generateCustomProductCsv,
  triggerCsvDownload,
} from '../../utils/csv';
import {
  DEFAULT_PRIORITY,
  normalizePriority,
  priorityDotClass,
} from '../../utils/priority';
import { FilteredEmptyState } from '../BoardFilterBar';
import { InlineDeleteButton } from '../InlineDeleteButton';
import { ColumnActionsMenu } from '../ColumnActionsMenu';
import { DueDateBadge } from '../DueDateBadge';
import { ManageColumnsModal } from '../ManageColumnsModal';
import { CurrentUserInfo, TicketDetailView } from '../TicketDetailView';
import { BoardAnalyticsView } from '../analytics/BoardAnalyticsView';
import { getUserInitials } from '../../utils/auth';
import { collectWorkspaceMembers } from '../../utils/people';
import { CustomProductConfigModal } from './CustomProductConfigModal';
import { CustomProductItemModal } from './CustomProductItemModal';

interface CustomProductBoardViewProps {
  workspace: CustomProductWorkspace;
  currentUser?: CurrentUserInfo;
  canEdit: boolean;
  quickCreateSignal?: number;
  onRequireEdit: () => boolean;
  onUpdateData: (
    updater: (data: CustomProductBoardData) => CustomProductBoardData
  ) => void;
  onRenameWorkspace: (name: string) => void;
  onNotify?: (message: string) => void;
}

export function CustomProductBoardView({
  workspace,
  currentUser = { id: 'local', name: 'Studio Owner' },
  canEdit,
  quickCreateSignal = 0,
  onRequireEdit,
  onUpdateData,
  onRenameWorkspace,
  onNotify,
}: CustomProductBoardViewProps) {
  const { data } = workspace;
  const [viewMode, setViewMode] = useState<'board' | 'analytics'>('board');
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Workspace rename
  const [renamingWs, setRenamingWs] = useState(false);
  const [wsNameDraft, setWsNameDraft] = useState(workspace.name);

  // Stage add/edit/delete
  const [addingStage, setAddingStage] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [stageError, setStageError] = useState('');
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editingStageName, setEditingStageName] = useState('');
  const [editingWipStageId, setEditingWipStageId] = useState<string | null>(
    null
  );
  const [wipDraft, setWipDraft] = useState('');
  const [inlineAddStageId, setInlineAddStageId] = useState<string | null>(null);
  const [inlineAddTitle, setInlineAddTitle] = useState('');
  const [manageColumnsOpen, setManageColumnsOpen] = useState(false);
  const [confirmDeleteStageId, setConfirmDeleteStageId] = useState<
    string | null
  >(null);

  // Modals
  const [configOpen, setConfigOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CustomProductItem | null>(
    null
  );
  const [defaultStageId, setDefaultStageId] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<string>('all');

  // Drag-and-drop
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  const sortedStages = useMemo(
    () => [...data.stages].sort((a, b) => a.order - b.order),
    [data.stages]
  );

  useEffect(() => {
    if (quickCreateSignal === 0) return;
    if (!onRequireEdit()) return;
    if (sortedStages.length === 0) {
      setAddingStage(true);
      setNewStageName('');
      setStageError('');
      return;
    }
    setEditingItem(null);
    setDefaultStageId(sortedStages[0]?.id ?? '');
    setItemModalOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickCreateSignal]);

  const memberOptions = useMemo(
    () => collectWorkspaceMembers(currentUser.name, data.items),
    [currentUser.name, data.items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.items.filter((item) => {
      if (filterTag !== 'all' && !item.tags.includes(filterTag)) return false;
      if (!q) return true;
      const matchesBasic =
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        (item.assignee ?? '').toLowerCase().includes(q) ||
        (item.reporter ?? '').toLowerCase().includes(q);
      if (matchesBasic) return true;
      return Object.values(item.customValues).some((v) =>
        v.toLowerCase().includes(q)
      );
    });
  }, [data.items, filterTag, searchQuery]);

  const { filteredItemsByStage, totalCountByStage } = useMemo(() => {
    const byStage = new Map<string, CustomProductItem[]>();
    for (const item of filteredItems) {
      const list = byStage.get(item.stageId);
      if (list) list.push(item);
      else byStage.set(item.stageId, [item]);
    }
    for (const list of byStage.values()) {
      list.sort((a, b) => a.order - b.order);
    }

    const totals = new Map<string, number>();
    for (const item of data.items) {
      totals.set(item.stageId, (totals.get(item.stageId) ?? 0) + 1);
    }

    return { filteredItemsByStage: byStage, totalCountByStage: totals };
  }, [filteredItems, data.items]);

  const handleOpenAddStage = () => {
    if (!onRequireEdit()) return;
    setAddingStage(true);
    setNewStageName('');
    setStageError('');
  };

  const handleCreateStage = (event: React.FormEvent) => {
    event.preventDefault();
    if (!onRequireEdit()) return;
    const trimmed = newStageName.trim();
    if (!trimmed) {
      setStageError('Enter a stage name.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      stages: [
        ...prev.stages,
        {
          id: createId('stg'),
          name: trimmed,
          order: prev.stages.length,
        },
      ],
    }));
    setNewStageName('');
    setStageError('');
    setAddingStage(false);
  };

  const handleReorderStage = (stageId: string, dir: 'left' | 'right') => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => {
      const sorted = [...prev.stages].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === stageId);
      if (idx === -1) return prev;
      const targetIdx = dir === 'left' ? idx - 1 : idx + 1;
      return {
        ...prev,
        stages: reorderByIndex(sorted, idx, targetIdx),
      };
    });
  };

  const handleSaveRenameStage = (stageId: string) => {
    if (!onRequireEdit()) return;
    const trimmed = editingStageName.trim();
    if (trimmed) {
      onUpdateData((prev) => ({
        ...prev,
        stages: prev.stages.map((s) =>
          s.id === stageId ? { ...s, name: trimmed } : s
        ),
      }));
    }
    setEditingStageId(null);
    setEditingStageName('');
  };

  const handleDeleteStage = (stageId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      stages: prev.stages
        .filter((s) => s.id !== stageId)
        .sort((a, b) => a.order - b.order)
        .map((s, idx) => ({ ...s, order: idx })),
      items: prev.items.filter((i) => i.stageId !== stageId),
    }));
    setConfirmDeleteStageId(null);
  };

  const handleAddTag = (tag: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => {
      if (prev.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        return prev;
      }
      return { ...prev, tags: [...prev.tags, tag] };
    });
  };

  const handleRemoveTag = (tag: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
      items: prev.items.map((item) => ({
        ...item,
        tags: item.tags.filter((t) => t !== tag),
      })),
    }));
  };

  const handleAddField = (field: CustomFieldDefinition) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      customFields: [...prev.customFields, field],
    }));
  };

  const handleRemoveField = (fieldId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((f) => f.id !== fieldId),
      items: prev.items.map((item) => {
        const nextValues = { ...item.customValues };
        delete nextValues[fieldId];
        return { ...item, customValues: nextValues };
      }),
    }));
  };

  const handleOpenNewItem = (stageId?: string) => {
    if (!onRequireEdit()) return;
    if (sortedStages.length === 0) {
      setAddingStage(true);
      return;
    }
    setEditingItem(null);
    setDefaultStageId(stageId || sortedStages[0].id);
    setItemModalOpen(true);
  };

  const handleOpenEditItem = (item: CustomProductItem) => {
    setDetailItemId(item.id);
  };

  const detailItem = useMemo(
    () => data.items.find((i) => i.id === detailItemId) ?? null,
    [data.items, detailItemId]
  );

  const handleSaveItem = (values: {
    id?: string;
    stageId: string;
    title: string;
    description: string;
    priority: Priority;
    assignee: string;
    reporter: string;
    dueDate: string | null;
    tags: string[];
    checklist: ChecklistItem[];
    impact: number;
    effort: number;
    customValues: Record<string, string>;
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
                  stageId: values.stageId,
                  title: values.title,
                  description: values.description,
                  priority: values.priority,
                  assignee: values.assignee,
                  reporter: values.reporter,
                  dueDate: values.dueDate,
                  tags: values.tags,
                  checklist: values.checklist,
                  impact: values.impact,
                  effort: values.effort,
                  customValues: values.customValues,
                  updatedAt: nowIso,
                }
              : item
          ),
        };
      }
      const stageCount = prev.items.filter(
        (i) => i.stageId === values.stageId
      ).length;
      const created: CustomProductItem = {
        id: createId('cpi'),
        stageId: values.stageId,
        title: values.title,
        description: values.description,
        priority: values.priority,
        assignee: values.assignee,
        reporter: values.reporter,
        dueDate: values.dueDate,
        tags: values.tags,
        checklist: values.checklist,
        impact: values.impact,
        effort: values.effort,
        customValues: values.customValues,
        order: stageCount,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        items: [...prev.items, created],
      };
    });
  };

  const handleInlineCreateItem = (stageId: string) => {
    const trimmed = inlineAddTitle.trim();
    if (!trimmed) return;
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => {
      const stageCount = prev.items.filter((i) => i.stageId === stageId).length;
      const created: CustomProductItem = {
        id: createId('cpi'),
        stageId,
        title: trimmed,
        description: '',
        priority: DEFAULT_PRIORITY,
        assignee: '',
        reporter: currentUser.name,
        dueDate: null,
        tags: [],
        checklist: [],
        impact: 3,
        effort: 3,
        customValues: {},
        order: stageCount,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        items: [...prev.items, created],
      };
    });
    setInlineAddTitle('');
    setInlineAddStageId(null);
  };

  const handleSaveWipLimit = (stageId: string) => {
    const trimmed = wipDraft.trim();
    const parsed = trimmed === '' ? null : Math.max(1, parseInt(trimmed, 10));
    if (trimmed !== '' && Number.isNaN(parsed)) {
      setEditingWipStageId(null);
      return;
    }
    if (onRequireEdit()) {
      onUpdateData((prev) => ({
        ...prev,
        stages: prev.stages.map((s) =>
          s.id === stageId ? { ...s, wipLimit: parsed } : s
        ),
      }));
    }
    setEditingWipStageId(null);
    setWipDraft('');
  };

  const handleDeleteItem = (itemId: string) => {
    if (!onRequireEdit()) return;
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
  };

  const handleMoveItem = (itemId: string, targetStageId: string) => {
    if (!onRequireEdit()) return;
    const nowIso = new Date().toISOString();
    onUpdateData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? { ...item, stageId: targetStageId, updatedAt: nowIso }
          : item
      ),
    }));
  };

  const handleExportCsv = () => {
    const csv = generateCustomProductCsv(data);
    const safeSlug = workspace.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    triggerCsvDownload(`${safeSlug || 'product-board'}.csv`, csv);
    onNotify?.('Product board CSV export downloaded.');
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
            <span>Custom Product Board</span>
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
            className="inline-flex rounded-lg bg-slate-100/80 p-1 dark:bg-slate-800/80"
            role="tablist"
            aria-label="Custom board view"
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
            onClick={() => {
              if (!onRequireEdit()) return;
              setConfigOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>Tags &amp; Fields</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </button>

          {sortedStages.length > 0 && (
            <button
              type="button"
              onClick={() => handleOpenNewItem()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 whitespace-nowrap hover:bg-slate-800 dark:hover:bg-white"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>New Item</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional Filter Bar when stages exist */}
      {sortedStages.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 w-full sm:w-auto sm:min-w-[200px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 shrink-0 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="board-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search product board items"
              placeholder="Search items or custom fields... (press /)"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </div>

          {data.tags.length > 0 && (
            <select
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              aria-label="Filter by tag"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-slate-400"
            >
              <option value="all">All Tags</option>
              {data.tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          )}

          {(searchQuery || filterTag !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterTag('all');
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Inline Add Stage Form */}
      {addingStage && (
        <form
          onSubmit={handleCreateStage}
          className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-end"
        >
          <div className="min-w-0 flex-1">
            <label
              htmlFor="new-custom-stage"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Stage Name
            </label>
            <input
              id="new-custom-stage"
              type="text"
              value={newStageName}
              onChange={(e) => {
                setNewStageName(e.target.value);
                if (stageError) setStageError('');
              }}
              placeholder="e.g., Ideas, Now, Next, Later, Shipped"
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
              Save Stage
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

      {/* Board Area */}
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
        {sortedStages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-16 text-center">
            <Layers className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Design your custom product workflow
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Add stages (such as Now, Next, Later, or Experimenting,
              Validating, Launched) and configure custom tags and fields to
              match how you work.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenAddStage}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Add First Stage</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!onRequireEdit()) return;
                  setConfigOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                <span>Configure Tags &amp; Fields</span>
              </button>
            </div>
          </div>
        ) : (Boolean(searchQuery.trim()) || filterTag !== 'all') &&
          data.items.length > 0 &&
          filteredItems.length === 0 ? (
          <FilteredEmptyState
            message="No items match your current filters."
            onClearFilters={() => {
              setSearchQuery('');
              setFilterTag('all');
            }}
          />
        ) : (
          <div className="-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 md:snap-none [-webkit-overflow-scrolling:touch]">
            {sortedStages.map((stage, stageIdx) => {
              const stageItems = filteredItemsByStage.get(stage.id) ?? [];
              const totalStageItems = totalCountByStage.get(stage.id) ?? 0;
              const isDropTarget = dragOverStageId === stage.id;

              return (
                <section
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStageId(stage.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverStageId === stage.id) {
                      setDragOverStageId(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStageId(null);
                    if (draggedItemId) {
                      handleMoveItem(draggedItemId, stage.id);
                      setDraggedItemId(null);
                    }
                  }}
                  className={`flex w-[85vw] max-w-[330px] shrink-0 snap-start flex-col rounded-xl border dark:bg-slate-900/60 transition-colors duration-150 md:w-[300px] md:max-w-none lg:w-80 ${
                    isDropTarget
                      ? 'border-slate-400 bg-[#E4E9F0] dark:border-white/25 dark:bg-slate-800/80'
                      : 'border-[#DCE2EA] bg-[#EEF2F6] dark:border-white/[0.08]'
                  }`}
                >
                  {/* Stage Header */}
                  {(() => {
                    const isOverWip =
                      stage.wipLimit != null &&
                      stageItems.length > stage.wipLimit;
                    return (
                      <div
                        className={`flex items-center justify-between gap-2 border-b px-3.5 py-3 ${
                          isOverWip
                            ? 'border-amber-300/90 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/30'
                            : 'border-slate-200/80 dark:border-white/[0.08]'
                        }`}
                      >
                        {editingStageId === stage.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveRenameStage(stage.id);
                            }}
                            className="flex min-w-0 flex-1 items-center"
                          >
                            <input
                              type="text"
                              value={editingStageName}
                              onChange={(e) =>
                                setEditingStageName(e.target.value)
                              }
                              onBlur={() => handleSaveRenameStage(stage.id)}
                              autoFocus
                              aria-label="Edit stage name"
                              className="w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                            />
                          </form>
                        ) : (
                          <div className="flex min-w-0 items-center gap-2">
                            <h2 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {stage.name}
                            </h2>
                            {editingWipStageId === stage.id ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSaveWipLimit(stage.id);
                                }}
                                className="inline-flex items-center"
                              >
                                <input
                                  type="number"
                                  min={1}
                                  value={wipDraft}
                                  onChange={(e) => setWipDraft(e.target.value)}
                                  onBlur={() => handleSaveWipLimit(stage.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                      setEditingWipStageId(null);
                                    }
                                  }}
                                  placeholder="WIP"
                                  autoFocus
                                  aria-label={`WIP limit for ${stage.name}`}
                                  className="w-12 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                />
                              </form>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingWipStageId(stage.id);
                                  setWipDraft(
                                    stage.wipLimit != null
                                      ? String(stage.wipLimit)
                                      : ''
                                  );
                                }}
                                title={
                                  isOverWip
                                    ? `WIP limit exceeded (${stageItems.length}/${stage.wipLimit}) — click to adjust`
                                    : 'Click to set optional WIP limit'
                                }
                                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                                  isOverWip
                                    ? 'bg-amber-200/70 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                                    : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                }`}
                              >
                                {stage.wipLimit != null
                                  ? `${stageItems.length}/${stage.wipLimit}`
                                  : stageItems.length}
                              </button>
                            )}
                          </div>
                        )}

                    <ColumnActionsMenu
                      columnName={stage.name}
                      canMoveLeft={stageIdx > 0}
                      canMoveRight={stageIdx < sortedStages.length - 1}
                      onRename={() => {
                        if (!onRequireEdit()) return;
                        setEditingStageId(stage.id);
                        setEditingStageName(stage.name);
                      }}
                      onMoveLeft={() => handleReorderStage(stage.id, 'left')}
                      onMoveRight={() => handleReorderStage(stage.id, 'right')}
                      onDelete={() => {
                        if (!onRequireEdit()) return;
                        if (totalStageItems === 0) {
                          handleDeleteStage(stage.id);
                        } else {
                          setConfirmDeleteStageId(stage.id);
                        }
                      }}
                    />
                  </div>
                    );
                  })()}

                  {confirmDeleteStageId === stage.id && (
                    <div className="border-b border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      <p>
                        Delete &ldquo;{stage.name}&rdquo; and its{' '}
                        {totalStageItems}{' '}
                        {totalStageItems === 1 ? 'item' : 'items'}?
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteStage(stage.id)}
                          className="rounded bg-rose-600 px-2.5 py-1 font-medium text-white hover:bg-rose-700"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteStageId(null)}
                          className="rounded border border-rose-200 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-rose-700 hover:bg-rose-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Stage Items */}
                  <div className="flex flex-1 flex-col gap-2.5 p-3">
                    {stageItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300/80 bg-[#F8FAFC] dark:border-slate-800 dark:bg-transparent px-3 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                        No items in {stage.name}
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
                            onClick={() => handleOpenEditItem(item)}
                            onDragStart={(e) => {
                              setDraggedItemId(item.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggedItemId(null);
                              setDragOverStageId(null);
                            }}
                            className={`group cursor-pointer rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-slate-900 p-3.5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/[0.16] ${
                              draggedItemId === item.id
                                ? 'opacity-60 shadow-sm'
                                : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                                {item.title}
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
                                    handleDeleteItem(item.id);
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
                                {primaryTag ? (
                                  <span className="max-w-[140px] truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:bg-slate-800 dark:text-slate-300">
                                    {primaryTag}
                                  </span>
                                ) : item.dueDate ? (
                                  <DueDateBadge dueDate={item.dueDate} />
                                ) : null}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}

                    {inlineAddStageId === stage.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleInlineCreateItem(stage.id);
                        }}
                        className="mt-1 space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <input
                          type="text"
                          value={inlineAddTitle}
                          onChange={(e) => setInlineAddTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setInlineAddStageId(null);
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
                              setInlineAddStageId(null);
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
                          setInlineAddStageId(stage.id);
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

      {viewMode === 'analytics' && (
        <div className="mt-6">
          <BoardAnalyticsView
            boardTitle={workspace.name}
            payload={{ kind: 'custom_product', data }}
            onUpdateLayout={(analyticsLayout) =>
              onUpdateData((prev) => ({ ...prev, analyticsLayout }))
            }
          />
        </div>
      )}

      <CustomProductConfigModal
        open={configOpen}
        board={data}
        onClose={() => setConfigOpen(false)}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onAddField={handleAddField}
        onRemoveField={handleRemoveField}
      />

      <CustomProductItemModal
        open={itemModalOpen}
        item={editingItem}
        defaultStageId={defaultStageId}
        stages={sortedStages}
        availableTags={data.tags}
        customFields={data.customFields}
        currentUserName={currentUser.name}
        memberOptions={memberOptions}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
      />

      <ManageColumnsModal
        open={manageColumnsOpen}
        columns={sortedStages.map((s) => ({
          id: s.id,
          name: s.name,
          itemCount: data.items.filter((i) => i.stageId === s.id).length,
          wipLimit: s.wipLimit ?? null,
        }))}
        allowDeleteLast
        onClose={() => setManageColumnsOpen(false)}
        onAddColumn={(colName) => {
          if (
            data.stages.some(
              (s) => s.name.toLowerCase() === colName.toLowerCase()
            )
          ) {
            return 'A stage with that name already exists.';
          }
          onUpdateData((prev) => ({
            ...prev,
            stages: [
              ...prev.stages,
              { id: createId('stg'), name: colName, order: prev.stages.length },
            ],
          }));
        }}
        onRenameColumn={(stageId, nextName) => {
          if (
            data.stages.some(
              (s) =>
                s.id !== stageId &&
                s.name.toLowerCase() === nextName.toLowerCase()
            )
          ) {
            return;
          }
          onUpdateData((prev) => ({
            ...prev,
            stages: prev.stages.map((s) =>
              s.id === stageId ? { ...s, name: nextName } : s
            ),
          }));
        }}
        onMoveColumn={(stageId, dir) => handleReorderStage(stageId, dir)}
        onUpdateWipLimit={(stageId, limit) => {
          onUpdateData((prev) => ({
            ...prev,
            stages: prev.stages.map((s) =>
              s.id === stageId ? { ...s, wipLimit: limit } : s
            ),
          }));
        }}
        onDeleteColumn={(stageId) => handleDeleteStage(stageId)}
      />

      {detailItem && (
        <TicketDetailView
          boardName={workspace.name}
          currentUser={currentUser}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
          payload={{
            kind: 'custom_product',
            item: detailItem,
            stages: sortedStages,
            availableTags: data.tags,
            customFields: data.customFields,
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
