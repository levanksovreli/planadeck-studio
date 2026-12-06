import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  GripVertical,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  AnalyticsCardConfig,
  AnalyticsChartId,
  BoardKind,
  CustomProductBoardData,
  DISCOVERY_STATUSES,
  DiscoveryBoardData,
  KanbanBoardData,
  Priority,
  SCRUM_STATUSES,
  ScrumBoardData,
} from '../../types/models';
import { getTodayIsoDate } from '../../utils/dueDate';
import { PRIORITIES, normalizePriority } from '../../utils/priority';
import { useTheme } from '../../utils/theme';
import {
  BatchChartItem,
  buildBatchPresentationSvg,
  buildPresentationFrameSvg,
  exportSvgAsPng2x,
  exportSvgString,
} from '../../utils/chartExport';

export type AnalyticsBoardPayload =
  | { kind: 'kanban'; data: KanbanBoardData }
  | { kind: 'scrum'; data: ScrumBoardData }
  | { kind: 'discovery'; data: DiscoveryBoardData }
  | { kind: 'custom_product'; data: CustomProductBoardData };

interface BoardAnalyticsViewProps {
  boardTitle: string;
  payload: AnalyticsBoardPayload;
  onUpdateLayout?: (layout: AnalyticsCardConfig[]) => void;
}

interface NormalizedTicket {
  id: string;
  label: string;
  status: string;
  priority: Priority;
  ticketType: string;
  assignee: string;
  reporter: string;
  dueDate: string | null;
  tags: string[];
  isCompleted: boolean;
  isActive: boolean;
  impact: number;
  effort: number;
  storyPoints: number;
  createdAt: string;
  customValues: Record<string, string>;
}

type VisualCategory = 'Flow & Delivery' | 'Risk & Health' | 'Team & Scope';

const VISUAL_CATEGORIES: VisualCategory[] = [
  'Flow & Delivery',
  'Risk & Health',
  'Team & Scope',
];

interface ChartCatalogEntry {
  id: AnalyticsChartId;
  title: string;
  subtitle: string;
  category: VisualCategory;
  defaultSpan: 1 | 2;
  kinds: BoardKind[];
}

const CHART_CATALOG: ChartCatalogEntry[] = [
  {
    id: 'status_distribution',
    title: 'Status Distribution',
    subtitle: 'Tickets across workflow columns',
    category: 'Flow & Delivery',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'wip_load_vs_limit',
    title: 'WIP Load vs. Limit',
    subtitle: 'Spots bottlenecks when active work exceeds your WIP cap',
    category: 'Flow & Delivery',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'completion_throughput',
    title: 'Completion & Throughput',
    subtitle: 'Completed vs. in-progress vs. not started',
    category: 'Flow & Delivery',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'sprint_burndown',
    title: 'Sprint Burndown & Progress',
    subtitle: 'Ideal vs. actual story points remaining',
    category: 'Flow & Delivery',
    defaultSpan: 1,
    kinds: ['scrum'],
  },
  {
    id: 'stage_funnel',
    title: 'Validation Stage Funnel',
    subtitle: 'Progression across product stages',
    category: 'Flow & Delivery',
    defaultSpan: 1,
    kinds: ['discovery', 'custom_product'],
  },
  {
    id: 'priority_breakdown',
    title: 'Priority Breakdown',
    subtitle: 'Low, Medium, High, and Critical priority mix',
    category: 'Risk & Health',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'due_date_breakdown',
    title: 'Deadline & Overdue Risk',
    subtitle: 'Overdue, due soon (3d), upcoming, and unscheduled',
    category: 'Risk & Health',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'status_by_priority',
    title: 'Priority by Column / Status',
    subtitle: 'Low, Medium, High, and Critical per column',
    category: 'Risk & Health',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'open_ticket_aging',
    title: 'Open Ticket Aging',
    subtitle: 'Highlights open tickets sitting too long without progress',
    category: 'Risk & Health',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'impact_effort',
    title: 'Impact vs. Effort Matrix',
    subtitle: '2×2 prioritization quadrants',
    category: 'Risk & Health',
    defaultSpan: 1,
    kinds: ['discovery', 'custom_product'],
  },
  {
    id: 'collaborator_workload',
    title: 'Tickets by Assignee',
    subtitle: 'Active vs. completed tickets per assignee (including Unassigned)',
    category: 'Team & Scope',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'reporter_breakdown',
    title: 'Tickets by Reporter',
    subtitle: 'Ticket creation volume per reporter',
    category: 'Team & Scope',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'ticket_type_mix',
    title: 'Ticket Type Mix',
    subtitle: 'Distribution across Task, Bug, Feature, and more',
    category: 'Team & Scope',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'tag_distribution',
    title: 'Tag Distribution',
    subtitle: 'Most frequently used tags across tickets',
    category: 'Team & Scope',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
  {
    id: 'custom_field_distribution',
    title: 'Custom Field Distribution',
    subtitle: 'Breakdown by custom Select or Checkbox fields',
    category: 'Team & Scope',
    defaultSpan: 1,
    kinds: ['kanban', 'scrum', 'discovery', 'custom_product'],
  },
];

export function getDefaultAnalyticsLayout(
  kind: BoardKind
): AnalyticsCardConfig[] {
  if (kind === 'scrum') {
    return [
      { id: 'status_distribution', span: 1 },
      { id: 'priority_breakdown', span: 1 },
      { id: 'sprint_burndown', span: 1 },
      { id: 'collaborator_workload', span: 1 },
      { id: 'reporter_breakdown', span: 1 },
    ];
  }
  if (kind === 'discovery' || kind === 'custom_product') {
    return [
      { id: 'stage_funnel', span: 1 },
      { id: 'impact_effort', span: 1 },
      { id: 'collaborator_workload', span: 1 },
      { id: 'reporter_breakdown', span: 1 },
    ];
  }
  return [
    { id: 'status_distribution', span: 1 },
    { id: 'priority_breakdown', span: 1 },
    { id: 'collaborator_workload', span: 1 },
    { id: 'reporter_breakdown', span: 1 },
  ];
}

const PALETTE_LIGHT = ['#0F172A', '#2563EB', '#0D9488', '#D97706', '#64748B'];
const PALETTE_DARK = ['#F8FAFC', '#60A5FA', '#2DD4BF', '#FBBF24', '#94A3B8'];

interface ChartCardProps {
  title: string;
  subtitle: string;
  canRemove: boolean;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  headerExtra?: React.ReactNode;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
  onRemove: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  children: React.ReactNode;
}

function ChartCard({
  title,
  subtitle,
  canRemove,
  canMoveEarlier,
  canMoveLater,
  isDragging,
  isDropTarget,
  headerExtra,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveEarlier,
  onMoveLater,
  onRemove,
  onExportPng,
  onExportSvg,
  children,
}: ChartCardProps) {
  return (
    <section
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`flex flex-col rounded-xl border bg-white p-4 transition-colors dark:bg-slate-900 ${
        isDropTarget
          ? 'border-slate-400 ring-2 ring-slate-300/60 dark:border-slate-500 dark:ring-slate-600/50'
          : 'border-slate-200/80 dark:border-white/[0.08]'
      } ${isDragging ? 'opacity-60' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          <span
            title="Drag to reorder chart"
            className="mt-0.5 cursor-grab rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <GripVertical className="h-4 w-4 shrink-0" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {headerExtra}
          {(canMoveEarlier || canMoveLater) && (
            <div className="flex items-center gap-0.5 xl:hidden">
              <button
                type="button"
                disabled={!canMoveEarlier}
                onClick={onMoveEarlier}
                aria-label={`Move ${title} earlier`}
                title="Move earlier"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
              </button>
              <button
                type="button"
                disabled={!canMoveLater}
                onClick={onMoveLater}
                aria-label={`Move ${title} later`}
                title="Move later"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onExportPng}
            title="Export 2x Retina PNG for presentations"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <ImageIcon className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">PNG</span>
          </button>
          <button
            type="button"
            onClick={onExportSvg}
            title="Export clean vector SVG"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <Download className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">SVG</span>
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${title} chart`}
              title="Remove chart"
              className="inline-flex items-center justify-center rounded-md p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <X className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
        </div>
      </div>
      <div className="mt-3 flex h-[220px] items-center justify-center">
        {children}
      </div>
    </section>
  );
}

export function BoardAnalyticsView({
  boardTitle,
  payload,
  onUpdateLayout,
}: BoardAnalyticsViewProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const palette = isDark ? PALETTE_DARK : PALETTE_LIGHT;

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [selectedCustomFieldId, setSelectedCustomFieldId] = useState<string>('');
  const [draggedCardId, setDraggedCardId] = useState<AnalyticsChartId | null>(
    null
  );
  const [dragOverCardId, setDragOverCardId] =
    useState<AnalyticsChartId | null>(null);
  const addMenuRef = useRef<HTMLDivElement | null>(null);
  const svgRefs = useRef<Map<AnalyticsChartId, SVGSVGElement | null>>(
    new Map()
  );

  const setSvgRef = (id: AnalyticsChartId, el: SVGSVGElement | null) => {
    svgRefs.current.set(id, el);
  };

  useEffect(() => {
    if (!addMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        addMenuRef.current &&
        !addMenuRef.current.contains(e.target as Node)
      ) {
        setAddMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAddMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [addMenuOpen]);

  const defaultLayout = useMemo(
    () => getDefaultAnalyticsLayout(payload.kind),
    [payload.kind]
  );

  const activeLayout: AnalyticsCardConfig[] = useMemo(() => {
    const saved = payload.data.analyticsLayout;
    if (saved && saved.length > 0) return saved;
    return defaultLayout;
  }, [payload.data.analyticsLayout, defaultLayout]);

  const isCustomLayout = useMemo(() => {
    if (activeLayout.length !== defaultLayout.length) return true;
    return activeLayout.some((c, i) => c.id !== defaultLayout[i]?.id);
  }, [activeLayout, defaultLayout]);

  const commitLayout = (next: AnalyticsCardConfig[]) => {
    onUpdateLayout?.(next);
  };

  const handleAddVisual = (chartId: AnalyticsChartId) => {
    if (activeLayout.some((c) => c.id === chartId)) return;
    const meta = CHART_CATALOG.find((c) => c.id === chartId);
    commitLayout([
      ...activeLayout,
      { id: chartId, span: meta?.defaultSpan ?? 1 },
    ]);
    setAddMenuOpen(false);
  };

  const handleRemoveVisual = (chartId: AnalyticsChartId) => {
    if (activeLayout.length <= 1) return;
    commitLayout(activeLayout.filter((c) => c.id !== chartId));
  };

  const handleResetLayout = () => {
    commitLayout(defaultLayout);
    setAddMenuOpen(false);
  };

  const handleReorderCards = (
    sourceId: AnalyticsChartId,
    targetId: AnalyticsChartId
  ) => {
    if (sourceId === targetId) return;
    const fromIdx = activeLayout.findIndex((c) => c.id === sourceId);
    const toIdx = activeLayout.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...activeLayout];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitLayout(next);
  };

  // Normalize all board tickets, WIP limits, and custom fields into a unified shape
  const normalized = useMemo(() => {
    const eligibleCustomFields = (payload.data.customFields ?? []).filter(
      (f) => f.type === 'select' || f.type === 'checkbox'
    );

    if (payload.kind === 'kanban') {
      const cols = [...payload.data.columns].sort((a, b) => a.order - b.order);
      const colNameMap = new Map(cols.map((c) => [c.id, c.name]));
      const doneCol =
        cols.find((c) => /done|complete|closed|shipped/i.test(c.name)) ??
        cols[cols.length - 1];
      const firstCol = cols[0];

      const items: NormalizedTicket[] = payload.data.tickets.map((t, idx) => ({
        id: t.id,
        label: t.title,
        status: colNameMap.get(t.columnId) ?? 'Unknown',
        priority: normalizePriority(t.priority),
        ticketType: t.ticketType?.trim() || 'Task',
        assignee: t.assignee?.trim() || 'Unassigned',
        reporter: t.reporter?.trim() || 'Unspecified',
        dueDate: t.dueDate ?? null,
        tags: t.tags ?? [],
        isCompleted: Boolean(doneCol && t.columnId === doneCol.id),
        isActive:
          (!doneCol || t.columnId !== doneCol.id) &&
          (!firstCol || cols.length <= 2 || t.columnId !== firstCol.id),
        impact: ((idx * 2 + 3) % 5) + 1,
        effort: ((idx + 2) % 5) + 1,
        storyPoints: 0,
        createdAt: t.createdAt,
        customValues: t.customValues ?? {},
      }));
      const wipColumns = cols.map((c) => ({
        name: c.name,
        wipLimit: c.wipLimit ?? null,
      }));
      return {
        stageOrder: cols.map((c) => c.name),
        items,
        wipColumns,
        eligibleCustomFields,
      };
    }

    if (payload.kind === 'scrum') {
      const statuses =
        payload.data.statuses && payload.data.statuses.length > 0
          ? payload.data.statuses
          : [...SCRUM_STATUSES];
      const doneStatus =
        statuses.find((s) => /done|complete/i.test(s)) ??
        statuses[statuses.length - 1];

      const items: NormalizedTicket[] = payload.data.items.map((i, idx) => ({
        id: i.id,
        label: i.title,
        status: i.status,
        priority: normalizePriority(i.priority),
        ticketType: i.itemType?.trim() || 'Story',
        assignee: i.assignee?.trim() || 'Unassigned',
        reporter: i.reporter?.trim() || 'Unspecified',
        dueDate: i.dueDate ?? null,
        tags: i.tags ?? [],
        isCompleted: i.status === doneStatus,
        isActive: i.sprintId !== null && i.status !== doneStatus,
        impact: ((idx * 2 + 3) % 5) + 1,
        effort: ((idx + 2) % 5) + 1,
        storyPoints: Number.isFinite(i.storyPoints) ? i.storyPoints : 0,
        createdAt: i.createdAt,
        customValues: i.customValues ?? {},
      }));
      const wipColumns = statuses.map((name) => ({
        name,
        wipLimit: payload.data.statusWipLimits?.[name] ?? null,
      }));
      return {
        stageOrder: statuses,
        items,
        wipColumns,
        eligibleCustomFields,
      };
    }

    if (payload.kind === 'discovery') {
      const statuses =
        payload.data.statuses && payload.data.statuses.length > 0
          ? payload.data.statuses
          : [...DISCOVERY_STATUSES];
      const validatedStatus =
        statuses.find((s) => /validated|done|shipped/i.test(s)) ??
        statuses[Math.max(0, statuses.length - 2)];
      const parkedStatus = statuses.find((s) => /parked|archived/i.test(s));

      const items: NormalizedTicket[] = payload.data.items.map((i, idx) => ({
        id: i.id,
        label: i.problemOrOpportunity,
        status: i.status,
        priority: normalizePriority(i.priority),
        ticketType: 'Discovery',
        assignee: i.assignee?.trim() || 'Unassigned',
        reporter: i.reporter?.trim() || 'Unspecified',
        dueDate: i.dueDate ?? null,
        tags: i.tags ?? [],
        isCompleted: i.status === validatedStatus,
        isActive: i.status !== validatedStatus && i.status !== parkedStatus,
        impact: i.impact ?? ((idx * 2 + 3) % 5) + 1,
        effort: i.effort ?? ((idx + 2) % 5) + 1,
        storyPoints: 0,
        createdAt: i.createdAt,
        customValues: i.customValues ?? {},
      }));
      const wipColumns = statuses.map((name) => ({
        name,
        wipLimit: payload.data.statusWipLimits?.[name] ?? null,
      }));
      return {
        stageOrder: statuses,
        items,
        wipColumns,
        eligibleCustomFields,
      };
    }

    // custom_product
    const stages = [...payload.data.stages].sort((a, b) => a.order - b.order);
    const stageMap = new Map(stages.map((s) => [s.id, s.name]));
    const lastStage = stages[stages.length - 1];
    const firstStage = stages[0];

    const items: NormalizedTicket[] = payload.data.items.map((i, idx) => ({
      id: i.id,
      label: i.title,
      status: stageMap.get(i.stageId) ?? 'Unknown',
      priority: normalizePriority(i.priority),
      ticketType: 'Product Item',
      assignee: i.assignee?.trim() || 'Unassigned',
      reporter: i.reporter?.trim() || 'Unspecified',
      dueDate: i.dueDate ?? null,
      tags: i.tags ?? [],
      isCompleted: Boolean(lastStage && i.stageId === lastStage.id),
      isActive:
        (!lastStage || i.stageId !== lastStage.id) &&
        (!firstStage || stages.length <= 2 || i.stageId !== firstStage.id),
      impact: i.impact ?? ((idx * 2 + 3) % 5) + 1,
      effort: i.effort ?? ((idx + 2) % 5) + 1,
      storyPoints: 0,
      createdAt: i.createdAt,
      customValues: i.customValues ?? {},
    }));
    const wipColumns = stages.map((s) => ({
      name: s.name,
      wipLimit: s.wipLimit ?? null,
    }));
    return {
      stageOrder: stages.map((s) => s.name),
      items,
      wipColumns,
      eligibleCustomFields,
    };
  }, [payload]);

  const activeCustomField = useMemo(() => {
    const list = normalized.eligibleCustomFields;
    if (list.length === 0) return null;
    return list.find((f) => f.id === selectedCustomFieldId) ?? list[0];
  }, [normalized.eligibleCustomFields, selectedCustomFieldId]);

  const metrics = useMemo(() => {
    const { stageOrder, items, wipColumns } = normalized;
    const total = items.length;
    const completedCount = items.filter((i) => i.isCompleted).length;
    const activeCount = items.filter((i) => i.isActive).length;
    const notStartedCount = Math.max(0, total - completedCount - activeCount);
    const completedPct =
      total > 0 ? Math.round((completedCount / total) * 100) : 0;

    const statusBuckets = stageOrder.map((label, idx) => ({
      label,
      count: items.filter((i) => i.status === label).length,
      color: palette[idx % palette.length],
    }));

    // WIP Load vs. Limit (focus on In Progress & Review, or any column with a WIP limit)
    const matchedWipCols = wipColumns.filter((c) =>
      /in\s*progress|review/i.test(c.name)
    );
    const wipSourceCols =
      matchedWipCols.length > 0
        ? matchedWipCols
        : wipColumns.filter((c) => (c.wipLimit ?? 0) > 0);
    const wipLoadBuckets = wipSourceCols.map((col) => {
      const count = items.filter((i) => i.status === col.name).length;
      const limit =
        col.wipLimit && col.wipLimit > 0 ? Math.round(col.wipLimit) : null;
      return {
        label: col.name,
        count,
        limit,
      };
    });

    const priorityColors = isDark
      ? ['#94A3B8', '#FBBF24', '#FB923C', '#F87171']
      : ['#64748B', '#D97706', '#EA580C', '#DC2626'];
    const priorityBuckets = PRIORITIES.map((p, idx) => ({
      label: p,
      count: items.filter((i) => i.priority === p).length,
      color: priorityColors[idx],
    }));

    // Collaborator Workload (Open vs. Completed + Story Points if present)
    const assigneeMap = new Map<
      string,
      { open: number; completed: number; total: number; points: number }
    >();
    items.forEach((i) => {
      const prev = assigneeMap.get(i.assignee) ?? {
        open: 0,
        completed: 0,
        total: 0,
        points: 0,
      };
      if (i.isCompleted) prev.completed += 1;
      else prev.open += 1;
      prev.total += 1;
      prev.points += i.storyPoints;
      assigneeMap.set(i.assignee, prev);
    });
    const workloadBuckets = Array.from(assigneeMap.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5)
      .map(([label, stats]) => ({
        label,
        open: stats.open,
        completed: stats.completed,
        total: stats.total,
        points: stats.points,
      }));

    // Tickets by Reporter
    const reporterMap = new Map<
      string,
      { open: number; completed: number; total: number }
    >();
    items.forEach((i) => {
      const prev = reporterMap.get(i.reporter) ?? {
        open: 0,
        completed: 0,
        total: 0,
      };
      if (i.isCompleted) prev.completed += 1;
      else prev.open += 1;
      prev.total += 1;
      reporterMap.set(i.reporter, prev);
    });
    const reporterBuckets = Array.from(reporterMap.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5)
      .map(([label, stats]) => ({
        label,
        open: stats.open,
        completed: stats.completed,
        total: stats.total,
      }));

    // Deadline & Overdue Risk (Overdue, Due Soon <= 3 days, Upcoming > 3 days, No Due Date)
    const now = new Date();
    const todayIso = getTodayIsoDate(now);
    const soonDate = new Date(now);
    soonDate.setDate(soonDate.getDate() + 3);
    const soonIso = getTodayIsoDate(soonDate);

    let overdue = 0;
    let dueSoon = 0;
    let upcoming = 0;
    let unscheduled = 0;
    items.forEach((i) => {
      if (!i.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(i.dueDate)) {
        unscheduled += 1;
      } else if (i.dueDate < todayIso) {
        overdue += 1;
      } else if (i.dueDate <= soonIso) {
        dueSoon += 1;
      } else {
        upcoming += 1;
      }
    });
    const dueDateBuckets = [
      {
        label: 'Overdue',
        count: overdue,
        color: isDark ? '#FB7185' : '#E11D48',
      },
      {
        label: 'Due Soon (3d)',
        count: dueSoon,
        color: isDark ? '#FBBF24' : '#D97706',
      },
      {
        label: 'Upcoming',
        count: upcoming,
        color: isDark ? '#2DD4BF' : '#0D9488',
      },
      {
        label: 'No Due Date',
        count: unscheduled,
        color: isDark ? '#94A3B8' : '#64748B',
      },
    ];

    // Ticket Type Mix
    const typeMap = new Map<string, number>();
    items.forEach((i) => {
      const clean = i.ticketType.trim() || 'Task';
      typeMap.set(clean, (typeMap.get(clean) ?? 0) + 1);
    });
    const ticketTypeBuckets = Array.from(typeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count], idx) => ({
        label,
        count,
        color: palette[idx % palette.length],
      }));

    // Tag Distribution
    const tagMap = new Map<string, number>();
    items.forEach((i) => {
      i.tags.forEach((t) => {
        const clean = t.trim();
        if (clean) tagMap.set(clean, (tagMap.get(clean) ?? 0) + 1);
      });
    });
    const tagBuckets = Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count], idx) => ({
        label,
        count,
        color: palette[idx % palette.length],
      }));

    // Status by Priority (stacked)
    const statusByPriority = stageOrder.slice(0, 5).map((stageName) => {
      const stageItems = items.filter((i) => i.status === stageName);
      return {
        label: stageName,
        critical: stageItems.filter((i) => i.priority === 'Critical').length,
        high: stageItems.filter((i) => i.priority === 'High').length,
        medium: stageItems.filter((i) => i.priority === 'Medium').length,
        low: stageItems.filter((i) => i.priority === 'Low').length,
        total: stageItems.length,
      };
    });

    // Open Ticket Aging (< 2 days, 2–7 days, 7+ days)
    const nowMs = now.getTime();
    let lt2 = 0;
    let d2to7 = 0;
    let gt7 = 0;
    let openTotal = 0;
    items.forEach((i) => {
      if (i.isCompleted) return;
      openTotal += 1;
      const createdMs = Date.parse(i.createdAt);
      const ageDays = Number.isFinite(createdMs)
        ? Math.max(0, (nowMs - createdMs) / 86_400_000)
        : 0;
      if (ageDays < 2) lt2 += 1;
      else if (ageDays <= 7) d2to7 += 1;
      else gt7 += 1;
    });
    const agingBuckets = [
      {
        label: '< 2 days',
        count: lt2,
        color: isDark ? '#2DD4BF' : '#0D9488',
      },
      {
        label: '2–7 days',
        count: d2to7,
        color: isDark ? '#FBBF24' : '#D97706',
      },
      {
        label: '7+ days',
        count: gt7,
        color: isDark ? '#FB7185' : '#E11D48',
      },
    ];

    // Custom Field Distribution (for active Select or Checkbox field)
    let customFieldBuckets: Array<{
      label: string;
      count: number;
      color: string;
    }> = [];
    if (activeCustomField) {
      if (activeCustomField.type === 'checkbox') {
        let checked = 0;
        let unchecked = 0;
        items.forEach((i) => {
          const val = (i.customValues[activeCustomField.id] ?? '')
            .trim()
            .toLowerCase();
          if (val === 'true' || val === '1' || val === 'yes') checked += 1;
          else unchecked += 1;
        });
        customFieldBuckets = [
          {
            label: 'Checked',
            count: checked,
            color: isDark ? '#60A5FA' : '#2563EB',
          },
          {
            label: 'Unchecked',
            count: unchecked,
            color: isDark ? '#94A3B8' : '#64748B',
          },
        ];
      } else {
        const counts = new Map<string, number>();
        activeCustomField.options.forEach((opt) => counts.set(opt, 0));
        let unsetCount = 0;
        items.forEach((i) => {
          const raw = (i.customValues[activeCustomField.id] ?? '').trim();
          if (!raw) {
            unsetCount += 1;
          } else {
            counts.set(raw, (counts.get(raw) ?? 0) + 1);
          }
        });
        const entries = Array.from(counts.entries()).slice(0, 4);
        if (unsetCount > 0) {
          entries.push(['Unset', unsetCount]);
        }
        customFieldBuckets = entries.map(([label, count], idx) => ({
          label,
          count,
          color: palette[idx % palette.length],
        }));
      }
    }

    return {
      total,
      openTotal,
      completedCount,
      activeCount,
      notStartedCount,
      completedPct,
      statusBuckets,
      wipLoadBuckets,
      priorityBuckets,
      workloadBuckets,
      reporterBuckets,
      dueDateBuckets,
      ticketTypeBuckets,
      tagBuckets,
      statusByPriority,
      agingBuckets,
      customFieldBuckets,
    };
  }, [normalized, palette, isDark, activeCustomField]);

  // Scrum burndown curve points
  const scrumBurndown = useMemo(() => {
    if (payload.kind !== 'scrum') return null;
    const activeSprint = payload.data.sprints.find((s) => s.status === 'active');
    const sprintItems = activeSprint
      ? payload.data.items.filter((i) => i.sprintId === activeSprint.id)
      : payload.data.items;
    const totalPoints = sprintItems.reduce((acc, i) => acc + i.storyPoints, 0);
    const donePoints = sprintItems
      .filter((i) => /done|complete/i.test(i.status))
      .reduce((acc, i) => acc + i.storyPoints, 0);
    const remainingPoints = Math.max(0, totalPoints - donePoints);

    const days = ['Day 1', 'Day 3', 'Day 5', 'Day 7', 'Day 10'];
    const ideal = days.map((_, idx) =>
      Math.round(totalPoints * (1 - idx / (days.length - 1)))
    );
    const actual =
      totalPoints === 0
        ? [0, 0, 0, 0, 0]
        : [
            totalPoints,
            Math.round(totalPoints - donePoints * 0.25),
            Math.round(totalPoints - donePoints * 0.6),
            remainingPoints,
            remainingPoints,
          ];

    return {
      sprintName: activeSprint ? activeSprint.name : 'Overall Backlog',
      totalPoints,
      donePoints,
      remainingPoints,
      days,
      ideal,
      actual,
    };
  }, [payload]);

  const handleExportSingle = async (
    chartId: AnalyticsChartId,
    chartTitle: string,
    format: 'png' | 'svg'
  ) => {
    const el = svgRefs.current.get(chartId);
    if (!el) return;
    const { svgString, width, height } = buildPresentationFrameSvg({
      svgElement: el,
      boardTitle,
      chartTitle,
      isDark,
    });
    const fileBase = `${boardTitle}-${chartTitle}`;
    if (format === 'svg') {
      exportSvgString(svgString, fileBase);
    } else {
      await exportSvgAsPng2x(svgString, width, height, fileBase);
    }
  };

  const handleExportAll = async (format: 'png' | 'svg') => {
    const items: BatchChartItem[] = [];
    for (const card of activeLayout) {
      const el = svgRefs.current.get(card.id);
      const meta = CHART_CATALOG.find((c) => c.id === card.id);
      if (el && meta) {
        items.push({ svgElement: el, chartTitle: meta.title });
      }
    }
    if (items.length === 0) return;
    const { svgString, width, height } = buildBatchPresentationSvg(
      items,
      boardTitle,
      isDark
    );
    const fileBase = `${boardTitle}-analytics-report`;
    if (format === 'svg') {
      exportSvgString(svgString, fileBase);
    } else {
      await exportSvgAsPng2x(svgString, width, height, fileBase);
    }
  };

  if (metrics.total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
        <BarChart3 className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Your analytics will appear here
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Add your first ticket in Board or List view to automatically track
          workflow status, priority mix, WIP limits, deadlines, and team
          workload.
        </p>
      </div>
    );
  }

  const textPrimary = isDark ? '#F4F4F5' : '#0F172A';
  const textMuted = isDark ? '#A1A1AA' : '#64748B';
  const trackBg = isDark ? '#171717' : '#F1F5F9';
  const gridLine = isDark ? '#262626' : '#E2E8F0';

  const availableVisuals = CHART_CATALOG.filter((c) => {
    if (!c.kinds.includes(payload.kind)) return false;
    if (
      c.id === 'custom_field_distribution' &&
      normalized.eligibleCustomFields.length === 0
    ) {
      return false;
    }
    return true;
  });

  const renderChartSvg = (card: AnalyticsCardConfig) => {
    switch (card.id) {
      case 'status_distribution': {
        const maxCount = Math.max(
          1,
          ...metrics.statusBuckets.map((b) => b.count)
        );
        const cx = 100;
        const cy = 120;
        const r = 64;
        const circ = 2 * Math.PI * r;
        let offset = 0;

        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Status Distribution Chart"
          >
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={trackBg}
              strokeWidth="22"
            />
            {metrics.statusBuckets.map((bucket) => {
              const pct = metrics.total > 0 ? bucket.count / metrics.total : 0;
              const dash = pct * circ;
              const seg = (
                <circle
                  key={bucket.label}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={bucket.color}
                  strokeWidth="22"
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${cx} ${cy})`}
                />
              );
              offset += dash;
              return seg;
            })}
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              fontSize="22"
              fontWeight="700"
              fill={textPrimary}
            >
              {metrics.total}
            </text>
            <text
              x={cx}
              y={cy + 16}
              textAnchor="middle"
              fontSize="11"
              fill={textMuted}
            >
              Total
            </text>

            {metrics.statusBuckets.slice(0, 6).map((bucket, idx) => {
              const y = 30 + idx * 34;
              const barW = Math.round((bucket.count / maxCount) * 200);
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <circle cx={215} cy={y + 8} r={4} fill={bucket.color} />
                  <text
                    x={226}
                    y={y + 12}
                    fontSize="12"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 18)}
                  </text>
                  <text
                    x={505}
                    y={y + 12}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                  <rect
                    x={226}
                    y={y + 18}
                    width={279}
                    height={6}
                    rx={3}
                    fill={trackBg}
                  />
                  {barW > 0 && (
                    <rect
                      x={226}
                      y={y + 18}
                      width={Math.max(6, Math.round((barW / 200) * 279))}
                      height={6}
                      rx={3}
                      fill={bucket.color}
                    />
                  )}
                </g>
              );
            })}
          </svg>
        );
      }

      case 'priority_breakdown': {
        const maxCount = Math.max(
          1,
          ...metrics.priorityBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Priority Breakdown Chart"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 190 - ratio * 145;
              return (
                <line
                  key={ratio}
                  x1={50}
                  y1={y}
                  x2={490}
                  y2={y}
                  stroke={gridLine}
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
              );
            })}
            {metrics.priorityBuckets.map((bucket, idx) => {
              const barW = 64;
              const x = 68 + idx * 106;
              const barH = Math.round((bucket.count / maxCount) * 145);
              const y = 190 - barH;
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <rect
                    x={x}
                    y={barH > 0 ? y : 188}
                    width={barW}
                    height={barH > 0 ? barH : 2}
                    rx={6}
                    fill={bucket.color}
                  />
                  <text
                    x={x + barW / 2}
                    y={(barH > 0 ? y : 188) - 8}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill={textPrimary}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                  <text
                    x={x + barW / 2}
                    y={214}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'sprint_burndown': {
        if (!scrumBurndown) return null;
        const padL = 44;
        const padR = 22;
        const padT = 26;
        const padB = 32;
        const chartW = 540 - padL - padR;
        const chartH = 220 - padT - padB;
        const maxY = Math.max(10, scrumBurndown.totalPoints);
        const toX = (idx: number) =>
          padL + (idx / (scrumBurndown.days.length - 1)) * chartW;
        const toY = (val: number) => padT + chartH - (val / maxY) * chartH;
        const idealPoints = scrumBurndown.ideal
          .map((v, i) => `${toX(i)},${toY(v)}`)
          .join(' ');
        const actualPoints = scrumBurndown.actual
          .map((v, i) => `${toX(i)},${toY(v)}`)
          .join(' ');
        const actualArea = `${toX(0)},${padT + chartH} ${actualPoints} ${toX(scrumBurndown.actual.length - 1)},${padT + chartH}`;

        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Sprint Burndown Chart"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((r) => {
              const y = padT + chartH - r * chartH;
              const labelVal = Math.round(r * maxY);
              return (
                <g key={r}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + chartW}
                    y2={y}
                    stroke={gridLine}
                    strokeWidth="1"
                    strokeDasharray={r === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill={textMuted}
                  >
                    {labelVal}
                  </text>
                </g>
              );
            })}
            <polygon
              points={actualArea}
              fill={
                isDark ? 'rgba(96,165,250,0.14)' : 'rgba(37,99,235,0.1)'
              }
            />
            <polyline
              fill="none"
              stroke={textMuted}
              strokeWidth="2"
              strokeDasharray="6 4"
              points={idealPoints}
            />
            <polyline
              fill="none"
              stroke={isDark ? '#60A5FA' : '#2563EB'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={actualPoints}
            />
            {scrumBurndown.actual.map((v, i) => (
              <circle
                key={scrumBurndown.days[i]}
                cx={toX(i)}
                cy={toY(v)}
                r={4}
                fill={isDark ? '#60A5FA' : '#2563EB'}
                stroke={isDark ? '#0A0A0A' : '#FFFFFF'}
                strokeWidth="1.5"
              />
            ))}
            {scrumBurndown.days.map((day, i) => (
              <text
                key={day}
                x={toX(i)}
                y={220 - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="500"
                fill={textMuted}
              >
                {day}
              </text>
            ))}
            <line
              x1={356}
              y1={14}
              x2={376}
              y2={14}
              stroke={textMuted}
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            <text x={382} y={17} fontSize="10" fill={textMuted}>
              Ideal
            </text>
            <line
              x1={424}
              y1={14}
              x2={444}
              y2={14}
              stroke={isDark ? '#60A5FA' : '#2563EB'}
              strokeWidth="2.5"
            />
            <text x={450} y={17} fontSize="10" fill={textPrimary}>
              Actual (pts)
            </text>
          </svg>
        );
      }

      case 'stage_funnel': {
        const maxCount = Math.max(
          1,
          ...metrics.statusBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Validation Stage Funnel Chart"
          >
            {metrics.statusBuckets.slice(0, 6).map((bucket, idx) => {
              const rowH = 34;
              const y = 16 + idx * rowH;
              const maxBarW = 290;
              const barW = Math.max(
                14,
                Math.round((bucket.count / maxCount) * maxBarW)
              );
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              const xStart = 140 + Math.round((maxBarW - barW) / 2);

              return (
                <g key={bucket.label}>
                  <text
                    x={128}
                    y={y + 18}
                    textAnchor="end"
                    fontSize="12"
                    fontWeight="600"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 16)}
                  </text>
                  <rect
                    x={140}
                    y={y + 4}
                    width={maxBarW}
                    height={22}
                    rx={6}
                    fill={trackBg}
                  />
                  <rect
                    x={xStart}
                    y={y + 4}
                    width={bucket.count > 0 ? barW : 0}
                    height={22}
                    rx={6}
                    fill={bucket.color}
                  />
                  <text
                    x={444}
                    y={y + 19}
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'impact_effort': {
        const left = 56;
        const top = 18;
        const w = 430;
        const h = 204;
        const midX = left + w / 2;
        const midY = top + h / 2;
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 260"
            className="h-full w-full"
            role="img"
            aria-label="Impact vs Effort 2x2 Matrix"
          >
            <rect
              x={left}
              y={top}
              width={w / 2}
              height={h / 2}
              fill={
                isDark ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.06)'
              }
            />
            <rect
              x={midX}
              y={top}
              width={w / 2}
              height={h / 2}
              fill={
                isDark ? 'rgba(59,130,246,0.08)' : 'rgba(59,130,246,0.06)'
              }
            />
            <rect
              x={left}
              y={midY}
              width={w / 2}
              height={h / 2}
              fill="rgba(148,163,184,0.05)"
            />
            <rect
              x={midX}
              y={midY}
              width={w / 2}
              height={h / 2}
              fill={
                isDark ? 'rgba(244,63,94,0.06)' : 'rgba(244,63,94,0.04)'
              }
            />
            <rect
              x={left}
              y={top}
              width={w}
              height={h}
              fill="none"
              stroke={gridLine}
              strokeWidth="1.5"
              rx={8}
            />
            <line
              x1={midX}
              y1={top}
              x2={midX}
              y2={top + h}
              stroke={gridLine}
              strokeDasharray="4 4"
            />
            <line
              x1={left}
              y1={midY}
              x2={left + w}
              y2={midY}
              stroke={gridLine}
              strokeDasharray="4 4"
            />
            <text
              x={left + 12}
              y={top + 18}
              fontSize="10"
              fontWeight="700"
              fill={textMuted}
            >
              QUICK WINS
            </text>
            <text
              x={left + w - 12}
              y={top + 18}
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill={textMuted}
            >
              BIG BETS
            </text>
            <text
              x={left + 12}
              y={top + h - 10}
              fontSize="10"
              fontWeight="700"
              fill={textMuted}
            >
              FILL-INS
            </text>
            <text
              x={left + w - 12}
              y={top + h - 10}
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill={textMuted}
            >
              LOW PRIORITY
            </text>
            <text
              x={left + w / 2}
              y={246}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={textMuted}
            >
              Effort →
            </text>
            <text
              x={20}
              y={top + h / 2}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill={textMuted}
              transform={`rotate(-90 20 ${top + h / 2})`}
            >
              Impact →
            </text>
            {normalized.items.map((pt, i) => {
              const clampedEffort = Math.min(5, Math.max(1, pt.effort));
              const clampedImpact = Math.min(5, Math.max(1, pt.impact));
              const px = left + 28 + ((clampedEffort - 1) / 4) * (w - 56);
              const py = top + h - 24 - ((clampedImpact - 1) / 4) * (h - 48);
              return (
                <g key={pt.id}>
                  <circle
                    cx={px}
                    cy={py}
                    r={6.5}
                    fill={palette[i % palette.length]}
                    stroke={isDark ? '#0A0A0A' : '#FFFFFF'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={px + 9}
                    y={py + 3}
                    fontSize="10"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {pt.label.slice(0, 14)}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'collaborator_workload': {
        const openCol = isDark ? '#60A5FA' : '#2563EB';
        const doneCol = isDark ? '#2DD4BF' : '#0D9488';
        const maxCount = Math.max(
          1,
          ...metrics.workloadBuckets.map((b) => b.total)
        );
        const barMaxW = 220;
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Assignee Workload Chart"
          >
            <circle cx={380} cy={12} r={4} fill={openCol} />
            <text x={390} y={16} fontSize="10" fill={textMuted}>
              Open
            </text>
            <circle cx={434} cy={12} r={4} fill={doneCol} />
            <text x={444} y={16} fontSize="10" fill={textMuted}>
              Completed
            </text>

            {metrics.workloadBuckets.map((bucket, idx) => {
              const y = 32 + idx * 35;
              const openW = Math.round((bucket.open / maxCount) * barMaxW);
              const doneW = Math.round((bucket.completed / maxCount) * barMaxW);
              const ptsText =
                bucket.points > 0 ? ` · ${bucket.points} pts` : '';
              return (
                <g key={bucket.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 15)}
                  </text>
                  <rect
                    x={136}
                    y={y + 4}
                    width={barMaxW}
                    height={14}
                    rx={4}
                    fill={trackBg}
                  />
                  {openW > 0 && (
                    <rect
                      x={136}
                      y={y + 4}
                      width={openW}
                      height={14}
                      rx={2}
                      fill={openCol}
                    />
                  )}
                  {doneW > 0 && (
                    <rect
                      x={136 + openW}
                      y={y + 4}
                      width={doneW}
                      height={14}
                      rx={2}
                      fill={doneCol}
                    />
                  )}
                  <text
                    x={368}
                    y={y + 15}
                    fontSize="10.5"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.open} open · {bucket.completed} done{ptsText}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'reporter_breakdown': {
        const maxCount = Math.max(
          1,
          ...metrics.reporterBuckets.map((b) => b.total)
        );
        const openCol = isDark ? '#60A5FA' : '#2563EB';
        const doneCol = isDark ? '#34D399' : '#059669';
        const barMaxW = 220;
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Tickets by Reporter Chart"
          >
            <circle cx={380} cy={12} r={4} fill={openCol} />
            <text x={390} y={16} fontSize="10" fill={textMuted}>
              Open
            </text>
            <circle cx={434} cy={12} r={4} fill={doneCol} />
            <text x={444} y={16} fontSize="10" fill={textMuted}>
              Completed
            </text>

            {metrics.reporterBuckets.map((bucket, idx) => {
              const y = 32 + idx * 35;
              const openW = Math.round((bucket.open / maxCount) * barMaxW);
              const doneW = Math.round((bucket.completed / maxCount) * barMaxW);
              return (
                <g key={bucket.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 15)}
                  </text>
                  <rect
                    x={136}
                    y={y + 4}
                    width={barMaxW}
                    height={14}
                    rx={4}
                    fill={trackBg}
                  />
                  {openW > 0 && (
                    <rect
                      x={136}
                      y={y + 4}
                      width={openW}
                      height={14}
                      rx={2}
                      fill={openCol}
                    />
                  )}
                  {doneW > 0 && (
                    <rect
                      x={136 + openW}
                      y={y + 4}
                      width={doneW}
                      height={14}
                      rx={2}
                      fill={doneCol}
                    />
                  )}
                  <text
                    x={368}
                    y={y + 15}
                    fontSize="10.5"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.total} {bucket.total === 1 ? 'ticket' : 'tickets'} ({bucket.open} open)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'due_date_breakdown': {
        const maxCount = Math.max(
          1,
          ...metrics.dueDateBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Due Date and Overdue Breakdown Chart"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 190 - ratio * 145;
              return (
                <line
                  key={ratio}
                  x1={40}
                  y1={y}
                  x2={490}
                  y2={y}
                  stroke={gridLine}
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
              );
            })}
            {metrics.dueDateBuckets.map((bucket, idx) => {
              const barW = 64;
              const x = 68 + idx * 106;
              const barH = Math.round((bucket.count / maxCount) * 145);
              const y = 190 - barH;
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <rect
                    x={x}
                    y={barH > 0 ? y : 188}
                    width={barW}
                    height={barH > 0 ? barH : 2}
                    rx={6}
                    fill={bucket.color}
                  />
                  <text
                    x={x + barW / 2}
                    y={(barH > 0 ? y : 188) - 8}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={textPrimary}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                  <text
                    x={x + barW / 2}
                    y={214}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'tag_distribution': {
        if (metrics.tagBuckets.length === 0) {
          return (
            <svg
              ref={(el) => setSvgRef(card.id, el)}
              viewBox="0 0 520 240"
              className="h-full w-full"
              role="img"
              aria-label="Tag Distribution Empty State"
            >
              <rect
                x={24}
                y={24}
                width={472}
                height={192}
                rx={12}
                fill="none"
                stroke={gridLine}
                strokeDasharray="6 4"
              />
              <text
                x={260}
                y={114}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill={textPrimary}
              >
                No tags assigned yet
              </text>
              <text
                x={260}
                y={136}
                textAnchor="middle"
                fontSize="11"
                fill={textMuted}
              >
                Add tags inside any ticket to see tag distribution here.
              </text>
            </svg>
          );
        }
        const maxCount = Math.max(1, ...metrics.tagBuckets.map((b) => b.count));
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Tag Distribution Chart"
          >
            {metrics.tagBuckets.map((bucket, idx) => {
              const y = 22 + idx * 35;
              const barW = Math.max(
                8,
                Math.round((bucket.count / maxCount) * 260)
              );
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <text
                    x={130}
                    y={y + 16}
                    textAnchor="end"
                    fontSize="12"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    #{bucket.label.slice(0, 15)}
                  </text>
                  <rect
                    x={144}
                    y={y + 4}
                    width={260}
                    height={16}
                    rx={5}
                    fill={trackBg}
                  />
                  <rect
                    x={144}
                    y={y + 4}
                    width={barW}
                    height={16}
                    rx={5}
                    fill={bucket.color}
                  />
                  <text
                    x={416}
                    y={y + 16}
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'completion_throughput': {
        const segs = [
          {
            label: 'Completed',
            count: metrics.completedCount,
            color: isDark ? '#2DD4BF' : '#0D9488',
          },
          {
            label: 'In Progress',
            count: metrics.activeCount,
            color: isDark ? '#60A5FA' : '#2563EB',
          },
          {
            label: 'Not Started',
            count: metrics.notStartedCount,
            color: isDark ? '#94A3B8' : '#64748B',
          },
        ];
        const cx = 110;
        const cy = 120;
        const r = 64;
        const circ = 2 * Math.PI * r;
        let offset = 0;

        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 520 240"
            className="h-full w-full"
            role="img"
            aria-label="Completion and Throughput Summary Chart"
          >
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={trackBg}
              strokeWidth="22"
            />
            {segs.map((seg) => {
              const pct = metrics.total > 0 ? seg.count / metrics.total : 0;
              const dash = pct * circ;
              const el = (
                <circle
                  key={seg.label}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="22"
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${cx} ${cy})`}
                />
              );
              offset += dash;
              return el;
            })}
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              fontSize="22"
              fontWeight="700"
              fill={textPrimary}
            >
              {metrics.completedPct}%
            </text>
            <text
              x={cx}
              y={cy + 16}
              textAnchor="middle"
              fontSize="11"
              fill={textMuted}
            >
              Done
            </text>

            {segs.map((seg, idx) => {
              const y = 52 + idx * 52;
              const pct =
                metrics.total > 0
                  ? Math.round((seg.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={seg.label}>
                  <circle cx={230} cy={y + 8} r={5} fill={seg.color} />
                  <text
                    x={244}
                    y={y + 12}
                    fontSize="13"
                    fontWeight="600"
                    fill={textPrimary}
                  >
                    {seg.label}
                  </text>
                  <text
                    x={490}
                    y={y + 12}
                    textAnchor="end"
                    fontSize="12"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {seg.count} ({pct}%)
                  </text>
                  <rect
                    x={244}
                    y={y + 20}
                    width={246}
                    height={6}
                    rx={3}
                    fill={trackBg}
                  />
                  {pct > 0 && (
                    <rect
                      x={244}
                      y={y + 20}
                      width={Math.max(6, Math.round((pct / 100) * 246))}
                      height={6}
                      rx={3}
                      fill={seg.color}
                    />
                  )}
                </g>
              );
            })}
          </svg>
        );
      }

      case 'status_by_priority': {
        const critCol = isDark ? '#F87171' : '#DC2626';
        const highCol = isDark ? '#FB923C' : '#EA580C';
        const medCol = isDark ? '#FBBF24' : '#D97706';
        const lowCol = isDark ? '#94A3B8' : '#64748B';
        const maxTotal = Math.max(
          1,
          ...metrics.statusByPriority.map((s) => s.total)
        );
        const barMaxW = 220;
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Priority by Column and Status Chart"
          >
            <circle cx={246} cy={12} r={4} fill={lowCol} />
            <text x={254} y={16} fontSize="10" fill={textMuted}>
              Low
            </text>
            <circle cx={292} cy={12} r={4} fill={medCol} />
            <text x={300} y={16} fontSize="10" fill={textMuted}>
              Med
            </text>
            <circle cx={340} cy={12} r={4} fill={highCol} />
            <text x={348} y={16} fontSize="10" fill={textMuted}>
              High
            </text>
            <circle cx={390} cy={12} r={4} fill={critCol} />
            <text x={398} y={16} fontSize="10" fill={textMuted}>
              Crit
            </text>

            {metrics.statusByPriority.map((row, idx) => {
              const y = 32 + idx * 35;
              const lowW = Math.round((row.low / maxTotal) * barMaxW);
              const medW = Math.round((row.medium / maxTotal) * barMaxW);
              const highW = Math.round((row.high / maxTotal) * barMaxW);
              const critW = Math.round((row.critical / maxTotal) * barMaxW);
              return (
                <g key={row.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {row.label.slice(0, 16)}
                  </text>
                  <rect
                    x={136}
                    y={y + 4}
                    width={barMaxW}
                    height={14}
                    rx={4}
                    fill={trackBg}
                  />
                  {lowW > 0 && (
                    <rect
                      x={136}
                      y={y + 4}
                      width={lowW}
                      height={14}
                      rx={2}
                      fill={lowCol}
                    />
                  )}
                  {medW > 0 && (
                    <rect
                      x={136 + lowW}
                      y={y + 4}
                      width={medW}
                      height={14}
                      rx={2}
                      fill={medCol}
                    />
                  )}
                  {highW > 0 && (
                    <rect
                      x={136 + lowW + medW}
                      y={y + 4}
                      width={highW}
                      height={14}
                      rx={2}
                      fill={highCol}
                    />
                  )}
                  {critW > 0 && (
                    <rect
                      x={136 + lowW + medW + highW}
                      y={y + 4}
                      width={critW}
                      height={14}
                      rx={2}
                      fill={critCol}
                    />
                  )}
                  <text
                    x={366}
                    y={y + 15}
                    fontSize="10"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {row.total} ({row.low}L/{row.medium}M/{row.high}H/{row.critical}C)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'wip_load_vs_limit': {
        if (metrics.wipLoadBuckets.length === 0) {
          return (
            <svg
              ref={(el) => setSvgRef(card.id, el)}
              viewBox="0 0 540 220"
              className="h-full w-full"
              role="img"
              aria-label="WIP Load vs Limit Empty State"
            >
              <rect
                x={24}
                y={24}
                width={492}
                height={172}
                rx={12}
                fill="none"
                stroke={gridLine}
                strokeDasharray="6 4"
              />
              <text
                x={270}
                y={104}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill={textPrimary}
              >
                No WIP columns configured
              </text>
              <text
                x={270}
                y={126}
                textAnchor="middle"
                fontSize="11"
                fill={textMuted}
              >
                Configure WIP limits for In Progress or Review in Board Settings.
              </text>
            </svg>
          );
        }

        const maxScale = Math.max(
          1,
          ...metrics.wipLoadBuckets.map((b) =>
            Math.max(b.count, b.limit ?? 0)
          )
        );
        const barMaxW = 250;
        const okCol = isDark ? '#60A5FA' : '#2563EB';
        const warnCol = isDark ? '#FBBF24' : '#D97706';
        const overCol = isDark ? '#FB7185' : '#E11D48';

        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="WIP Load vs Limit Chart"
          >
            <circle cx={310} cy={12} r={4} fill={okCol} />
            <text x={320} y={16} fontSize="10" fill={textMuted}>
              Under
            </text>
            <circle cx={372} cy={12} r={4} fill={warnCol} />
            <text x={382} y={16} fontSize="10" fill={textMuted}>
              At Limit
            </text>
            <circle cx={444} cy={12} r={4} fill={overCol} />
            <text x={454} y={16} fontSize="10" fill={textMuted}>
              Over
            </text>

            {metrics.wipLoadBuckets.slice(0, 4).map((bucket, idx) => {
              const y = 44 + idx * 42;
              const barW =
                bucket.count > 0
                  ? Math.max(8, Math.round((bucket.count / maxScale) * barMaxW))
                  : 0;
              const limitX =
                bucket.limit !== null
                  ? 136 + Math.round((bucket.limit / maxScale) * barMaxW)
                  : null;
              const barColor =
                bucket.limit === null
                  ? okCol
                  : bucket.count > bucket.limit
                    ? overCol
                    : bucket.count === bucket.limit
                      ? warnCol
                      : okCol;
              const statusText =
                bucket.limit !== null
                  ? `${bucket.count} / ${bucket.limit} WIP`
                  : `${bucket.count} (no limit)`;

              return (
                <g key={bucket.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="12"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 16)}
                  </text>
                  <rect
                    x={136}
                    y={y + 3}
                    width={barMaxW}
                    height={16}
                    rx={5}
                    fill={trackBg}
                  />
                  {barW > 0 && (
                    <rect
                      x={136}
                      y={y + 3}
                      width={barW}
                      height={16}
                      rx={5}
                      fill={barColor}
                    />
                  )}
                  {limitX !== null && (
                    <line
                      x1={limitX}
                      y1={y - 2}
                      x2={limitX}
                      y2={y + 24}
                      stroke={textPrimary}
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <text
                    x={398}
                    y={y + 15}
                    fontSize="11"
                    fontWeight="600"
                    fill={
                      bucket.limit !== null && bucket.count > bucket.limit
                        ? overCol
                        : textMuted
                    }
                  >
                    {statusText}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'ticket_type_mix': {
        const maxCount = Math.max(
          1,
          ...metrics.ticketTypeBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Ticket Type Mix Chart"
          >
            {metrics.ticketTypeBuckets.map((bucket, idx) => {
              const y = 18 + idx * 33;
              const barW = Math.max(
                8,
                Math.round((bucket.count / maxCount) * 260)
              );
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="11.5"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 16)}
                  </text>
                  <rect
                    x={136}
                    y={y + 3}
                    width={260}
                    height={15}
                    rx={5}
                    fill={trackBg}
                  />
                  <rect
                    x={136}
                    y={y + 3}
                    width={barW}
                    height={15}
                    rx={5}
                    fill={bucket.color}
                  />
                  <text
                    x={408}
                    y={y + 15}
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'open_ticket_aging': {
        if (metrics.openTotal === 0) {
          return (
            <svg
              ref={(el) => setSvgRef(card.id, el)}
              viewBox="0 0 540 220"
              className="h-full w-full"
              role="img"
              aria-label="Open Ticket Aging Empty State"
            >
              <rect
                x={24}
                y={24}
                width={492}
                height={172}
                rx={12}
                fill="none"
                stroke={gridLine}
                strokeDasharray="6 4"
              />
              <text
                x={270}
                y={104}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill={textPrimary}
              >
                No open tickets
              </text>
              <text
                x={270}
                y={126}
                textAnchor="middle"
                fontSize="11"
                fill={textMuted}
              >
                All tickets on this board are currently completed.
              </text>
            </svg>
          );
        }

        const maxCount = Math.max(
          1,
          ...metrics.agingBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label="Open Ticket Aging Chart"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 172 - ratio * 130;
              return (
                <line
                  key={ratio}
                  x1={50}
                  y1={y}
                  x2={495}
                  y2={y}
                  stroke={gridLine}
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
              );
            })}
            {metrics.agingBuckets.map((bucket, idx) => {
              const barW = 74;
              const x = 96 + idx * 138;
              const barH = Math.round((bucket.count / maxCount) * 130);
              const y = 172 - barH;
              const pct =
                metrics.openTotal > 0
                  ? Math.round((bucket.count / metrics.openTotal) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <rect
                    x={x}
                    y={barH > 0 ? y : 170}
                    width={barW}
                    height={barH > 0 ? barH : 2}
                    rx={6}
                    fill={bucket.color}
                  />
                  <text
                    x={x + barW / 2}
                    y={(barH > 0 ? y : 170) - 8}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill={textPrimary}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                  <text
                    x={x + barW / 2}
                    y={196}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'custom_field_distribution': {
        if (!activeCustomField || metrics.customFieldBuckets.length === 0) {
          return (
            <svg
              ref={(el) => setSvgRef(card.id, el)}
              viewBox="0 0 540 220"
              className="h-full w-full"
              role="img"
              aria-label="Custom Field Distribution Empty State"
            >
              <rect
                x={24}
                y={24}
                width={492}
                height={172}
                rx={12}
                fill="none"
                stroke={gridLine}
                strokeDasharray="6 4"
              />
              <text
                x={270}
                y={104}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill={textPrimary}
              >
                No Select or Checkbox custom fields
              </text>
              <text
                x={270}
                y={126}
                textAnchor="middle"
                fontSize="11"
                fill={textMuted}
              >
                Add a Select or Checkbox custom field in List view to chart it here.
              </text>
            </svg>
          );
        }

        const maxCount = Math.max(
          1,
          ...metrics.customFieldBuckets.map((b) => b.count)
        );
        return (
          <svg
            ref={(el) => setSvgRef(card.id, el)}
            viewBox="0 0 540 220"
            className="h-full w-full"
            role="img"
            aria-label={`Custom Field Distribution: ${activeCustomField.name}`}
          >
            {metrics.customFieldBuckets.map((bucket, idx) => {
              const y = 20 + idx * 36;
              const barW =
                bucket.count > 0
                  ? Math.max(8, Math.round((bucket.count / maxCount) * 260))
                  : 0;
              const pct =
                metrics.total > 0
                  ? Math.round((bucket.count / metrics.total) * 100)
                  : 0;
              return (
                <g key={bucket.label}>
                  <text
                    x={124}
                    y={y + 15}
                    textAnchor="end"
                    fontSize="11.5"
                    fontWeight="500"
                    fill={textPrimary}
                  >
                    {bucket.label.slice(0, 16)}
                  </text>
                  <rect
                    x={136}
                    y={y + 3}
                    width={260}
                    height={15}
                    rx={5}
                    fill={trackBg}
                  />
                  {barW > 0 && (
                    <rect
                      x={136}
                      y={y + 3}
                      width={barW}
                      height={15}
                      rx={5}
                      fill={bucket.color}
                    />
                  )}
                  <text
                    x={408}
                    y={y + 15}
                    fontSize="11"
                    fontWeight="600"
                    fill={textMuted}
                  >
                    {bucket.count} ({pct}%)
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar & Visual Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Analytics &amp; Presentation Diagrams
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag cards to reorder, add visuals, or export PNG (2x) and SVG
            slides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* + Add Visual Dropdown */}
          {onUpdateLayout && (
            <div ref={addMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setAddMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Add Visual</span>
              </button>

              {addMenuOpen && (
                <div className="fixed left-4 right-4 top-auto z-30 mt-2 max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:w-80 dark:border-slate-700 dark:bg-slate-900">
                  {VISUAL_CATEGORIES.map((category) => {
                    const categoryItems = availableVisuals.filter(
                      (v) => v.category === category
                    );
                    if (categoryItems.length === 0) return null;
                    return (
                      <div key={category} className="mb-2 last:mb-0">
                        <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          {category}
                        </div>
                        <div className="space-y-0.5">
                          {categoryItems.map((visual) => {
                            const isActive = activeLayout.some(
                              (c) => c.id === visual.id
                            );
                            return (
                              <button
                                key={visual.id}
                                type="button"
                                disabled={isActive}
                                onClick={() => handleAddVisual(visual.id)}
                                className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                                  isActive
                                    ? 'cursor-default bg-slate-50 text-slate-400 dark:bg-slate-800/50 dark:text-slate-500'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-medium">
                                    {visual.title}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                    {visual.subtitle}
                                  </div>
                                </div>
                                {isActive && (
                                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {onUpdateLayout && isCustomLayout && (
            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Reset layout</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleExportAll('png')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Export All Charts (PNG)</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportAll('svg')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Export All (SVG)</span>
          </button>
        </div>
      </div>

      {/* Top-level summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Items
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {metrics.total}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed %
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {metrics.completedPct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active / In-Progress
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {metrics.activeCount}
          </div>
        </div>
      </div>

      {/* Reorderable Compact Charts Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {activeLayout.map((card, cardIdx) => {
          const meta = CHART_CATALOG.find((c) => c.id === card.id);
          if (!meta) return null;
          const dynamicSubtitle =
            card.id === 'sprint_burndown' && scrumBurndown
              ? `${scrumBurndown.donePoints} of ${scrumBurndown.totalPoints} story points completed (${scrumBurndown.remainingPoints} remaining)`
              : card.id === 'custom_field_distribution' && activeCustomField
                ? `Field: ${activeCustomField.name}`
                : meta.subtitle;

          const customFieldPicker =
            card.id === 'custom_field_distribution' &&
            normalized.eligibleCustomFields.length > 1 ? (
              <select
                aria-label="Select custom field"
                value={activeCustomField?.id ?? ''}
                onChange={(e) => setSelectedCustomFieldId(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {normalized.eligibleCustomFields.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            ) : undefined;

          return (
            <ChartCard
              key={card.id}
              title={meta.title}
              subtitle={dynamicSubtitle}
              canRemove={Boolean(onUpdateLayout) && activeLayout.length > 1}
              canMoveEarlier={Boolean(onUpdateLayout) && cardIdx > 0}
              canMoveLater={
                Boolean(onUpdateLayout) && cardIdx < activeLayout.length - 1
              }
              isDragging={draggedCardId === card.id}
              isDropTarget={
                dragOverCardId === card.id && draggedCardId !== card.id
              }
              headerExtra={customFieldPicker}
              onDragStart={() => setDraggedCardId(card.id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCardId !== card.id) {
                  setDragOverCardId(card.id);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedCardId) {
                  handleReorderCards(draggedCardId, card.id);
                }
                setDraggedCardId(null);
                setDragOverCardId(null);
              }}
              onDragEnd={() => {
                setDraggedCardId(null);
                setDragOverCardId(null);
              }}
              onMoveEarlier={() => {
                const prevCard = activeLayout[cardIdx - 1];
                if (prevCard) handleReorderCards(card.id, prevCard.id);
              }}
              onMoveLater={() => {
                const nextCard = activeLayout[cardIdx + 1];
                if (nextCard) handleReorderCards(card.id, nextCard.id);
              }}
              onRemove={() => handleRemoveVisual(card.id)}
              onExportPng={() =>
                handleExportSingle(card.id, meta.title, 'png')
              }
              onExportSvg={() =>
                handleExportSingle(card.id, meta.title, 'svg')
              }
            >
              {renderChartSvg(card)}
            </ChartCard>
          );
        })}
      </div>
    </div>
  );
}
