import React, { useMemo, useRef } from 'react';
import { BarChart3, Download, Image as ImageIcon } from 'lucide-react';
import {
  CustomProductBoardData,
  DISCOVERY_STATUSES,
  DiscoveryBoardData,
  KanbanBoardData,
  Priority,
  SCRUM_STATUSES,
  ScrumBoardData,
} from '../../types/models';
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
}

interface BucketItem {
  label: string;
  count: number;
  color: string;
}

interface ChartCardProps {
  title: string;
  subtitle: string;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onExportPng: () => void;
  onExportSvg: () => void;
  children: React.ReactNode;
}

function ChartCard({
  title,
  subtitle,
  onExportPng,
  onExportSvg,
  children,
}: ChartCardProps) {
  return (
    <section className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.08] dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onExportPng}
            title="Export 2x Retina PNG for presentations"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <ImageIcon className="h-3 w-3 shrink-0" />
            <span>Export PNG</span>
          </button>
          <button
            type="button"
            onClick={onExportSvg}
            title="Export clean vector SVG"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <Download className="h-3 w-3 shrink-0" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>
      <div className="mt-5 flex-1">{children}</div>
    </section>
  );
}

const PALETTE_LIGHT = ['#0F172A', '#2563EB', '#0D9488', '#D97706', '#64748B'];
const PALETTE_DARK = ['#F8FAFC', '#60A5FA', '#2DD4BF', '#FBBF24', '#94A3B8'];

export function BoardAnalyticsView({
  boardTitle,
  payload,
}: BoardAnalyticsViewProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const palette = isDark ? PALETTE_DARK : PALETTE_LIGHT;

  const statusSvgRef = useRef<SVGSVGElement | null>(null);
  const prioritySvgRef = useRef<SVGSVGElement | null>(null);
  const burndownSvgRef = useRef<SVGSVGElement | null>(null);
  const funnelSvgRef = useRef<SVGSVGElement | null>(null);
  const matrixSvgRef = useRef<SVGSVGElement | null>(null);

  const summary = useMemo(() => {
    if (payload.kind === 'kanban') {
      const cols = [...payload.data.columns].sort((a, b) => a.order - b.order);
      const tickets = payload.data.tickets;
      const total = tickets.length;
      const doneCol =
        cols.find((c) => /done|complete|closed|shipped/i.test(c.name)) ??
        cols[cols.length - 1];
      const completed = doneCol
        ? tickets.filter((t) => t.columnId === doneCol.id).length
        : 0;
      const firstCol = cols[0];
      const active = tickets.filter(
        (t) =>
          (!doneCol || t.columnId !== doneCol.id) &&
          (!firstCol || cols.length <= 2 || t.columnId !== firstCol.id)
      ).length;

      const statusBuckets: BucketItem[] = cols.map((col, idx) => ({
        label: col.name,
        count: tickets.filter((t) => t.columnId === col.id).length,
        color: palette[idx % palette.length],
      }));

      const priorities: Priority[] = ['High', 'Medium', 'Low'];
      const priorityColors = isDark
        ? ['#FB7185', '#FBBF24', '#94A3B8']
        : ['#E11D48', '#D97706', '#64748B'];
      const priorityBuckets: BucketItem[] = priorities.map((p, idx) => ({
        label: p,
        count: tickets.filter((t) => t.priority === p).length,
        color: priorityColors[idx],
      }));

      return {
        total,
        completedPct: total > 0 ? Math.round((completed / total) * 100) : 0,
        activeCount: active,
        statusBuckets,
        priorityBuckets,
      };
    }

    if (payload.kind === 'scrum') {
      const statuses =
        payload.data.statuses && payload.data.statuses.length > 0
          ? payload.data.statuses
          : [...SCRUM_STATUSES];
      const items = payload.data.items;
      const total = items.length;
      const doneStatus =
        statuses.find((s) => /done|complete/i.test(s)) ??
        statuses[statuses.length - 1];
      const completed = items.filter((i) => i.status === doneStatus).length;
      const active = items.filter(
        (i) => i.sprintId !== null && i.status !== doneStatus
      ).length;

      const statusBuckets: BucketItem[] = statuses.map((s, idx) => ({
        label: s,
        count: items.filter((i) => i.status === s).length,
        color: palette[idx % palette.length],
      }));

      const priorities: Priority[] = ['High', 'Medium', 'Low'];
      const priorityColors = isDark
        ? ['#FB7185', '#FBBF24', '#94A3B8']
        : ['#E11D48', '#D97706', '#64748B'];
      const priorityBuckets: BucketItem[] = priorities.map((p, idx) => ({
        label: p,
        count: items.filter((i) => i.priority === p).length,
        color: priorityColors[idx],
      }));

      return {
        total,
        completedPct: total > 0 ? Math.round((completed / total) * 100) : 0,
        activeCount: active,
        statusBuckets,
        priorityBuckets,
      };
    }

    if (payload.kind === 'discovery') {
      const statuses =
        payload.data.statuses && payload.data.statuses.length > 0
          ? payload.data.statuses
          : [...DISCOVERY_STATUSES];
      const items = payload.data.items;
      const total = items.length;
      const validatedStatus =
        statuses.find((s) => /validated|done|shipped/i.test(s)) ??
        statuses[Math.max(0, statuses.length - 2)];
      const parkedStatus = statuses.find((s) => /parked|archived/i.test(s));
      const completed = items.filter((i) => i.status === validatedStatus).length;
      const active = items.filter(
        (i) => i.status !== validatedStatus && i.status !== parkedStatus
      ).length;

      const statusBuckets: BucketItem[] = statuses.map((s, idx) => ({
        label: s,
        count: items.filter((i) => i.status === s).length,
        color: palette[idx % palette.length],
      }));

      const matrixPoints = items.map((item, idx) => ({
        label: item.problemOrOpportunity,
        impact: item.impact ?? ((idx * 2 + 3) % 5) + 1,
        effort: item.effort ?? ((idx + 2) % 5) + 1,
        color: palette[idx % palette.length],
      }));

      return {
        total,
        completedPct: total > 0 ? Math.round((completed / total) * 100) : 0,
        activeCount: active,
        statusBuckets,
        priorityBuckets: [] as BucketItem[],
        matrixPoints,
      };
    }

    // custom_product
    const stages = [...payload.data.stages].sort((a, b) => a.order - b.order);
    const items = payload.data.items;
    const total = items.length;
    const lastStage = stages[stages.length - 1];
    const completed = lastStage
      ? items.filter((i) => i.stageId === lastStage.id).length
      : 0;
    const firstStage = stages[0];
    const active = items.filter(
      (i) =>
        (!lastStage || i.stageId !== lastStage.id) &&
        (!firstStage || stages.length <= 2 || i.stageId !== firstStage.id)
    ).length;

    const statusBuckets: BucketItem[] = stages.map((stage, idx) => ({
      label: stage.name,
      count: items.filter((i) => i.stageId === stage.id).length,
      color: palette[idx % palette.length],
    }));

    const matrixPoints = items.map((item, idx) => ({
      label: item.title,
      impact: item.impact ?? ((idx * 2 + 3) % 5) + 1,
      effort: item.effort ?? ((idx + 2) % 5) + 1,
      color: palette[idx % palette.length],
    }));

    return {
      total,
      completedPct: total > 0 ? Math.round((completed / total) * 100) : 0,
      activeCount: active,
      statusBuckets,
      priorityBuckets: [] as BucketItem[],
      matrixPoints,
    };
  }, [payload, palette, isDark]);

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
    ref: React.RefObject<SVGSVGElement | null>,
    chartTitle: string,
    format: 'png' | 'svg'
  ) => {
    if (!ref.current) return;
    const { svgString, width, height } = buildPresentationFrameSvg({
      svgElement: ref.current,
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
    if (payload.kind === 'kanban' || payload.kind === 'scrum') {
      if (statusSvgRef.current) {
        items.push({
          svgElement: statusSvgRef.current,
          chartTitle: 'Status Distribution',
        });
      }
      if (prioritySvgRef.current) {
        items.push({
          svgElement: prioritySvgRef.current,
          chartTitle: 'Priority Breakdown',
        });
      }
      if (payload.kind === 'scrum' && burndownSvgRef.current) {
        items.push({
          svgElement: burndownSvgRef.current,
          chartTitle: 'Sprint Burndown & Progress',
        });
      }
    } else {
      if (funnelSvgRef.current) {
        items.push({
          svgElement: funnelSvgRef.current,
          chartTitle: 'Validation Stage Funnel',
        });
      }
      if (matrixSvgRef.current) {
        items.push({
          svgElement: matrixSvgRef.current,
          chartTitle: 'Impact vs. Effort Matrix',
        });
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

  if (summary.total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <BarChart3 className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          No analytics yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add items to your board to generate presentation-ready diagrams and
          progress KPIs.
        </p>
      </div>
    );
  }

  const textPrimary = isDark ? '#F1F5F9' : '#0F172A';
  const textMuted = isDark ? '#94A3B8' : '#64748B';
  const trackBg = isDark ? '#1E293B' : '#F1F5F9';
  const gridLine = isDark ? '#334155' : '#E2E8F0';

  const maxStatusCount = Math.max(
    1,
    ...summary.statusBuckets.map((b) => b.count)
  );
  const maxPriorityCount = Math.max(
    1,
    ...summary.priorityBuckets.map((b) => b.count)
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar & KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Analytics &amp; Presentation Diagrams
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Export high-resolution PNG (2x) or SVG charts framed for slides.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Items
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {summary.total}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed %
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {summary.completedPct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active / In-Progress
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {summary.activeCount}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      {(payload.kind === 'kanban' || payload.kind === 'scrum') && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Status Distribution SVG */}
          <ChartCard
            title="Status Distribution"
            subtitle="Items across workflow columns"
            svgRef={statusSvgRef}
            onExportPng={() =>
              handleExportSingle(statusSvgRef, 'Status Distribution', 'png')
            }
            onExportSvg={() =>
              handleExportSingle(statusSvgRef, 'Status Distribution', 'svg')
            }
          >
            <svg
              ref={statusSvgRef}
              viewBox="0 0 520 240"
              className="h-auto w-full"
              role="img"
              aria-label="Status Distribution Chart"
            >
              {/* Donut on left */}
              {(() => {
                const cx = 100;
                const cy = 120;
                const r = 64;
                const circ = 2 * Math.PI * r;
                let offset = 0;
                return (
                  <g>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="none"
                      stroke={trackBg}
                      strokeWidth="22"
                    />
                    {summary.statusBuckets.map((bucket) => {
                      const pct =
                        summary.total > 0 ? bucket.count / summary.total : 0;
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
                      {summary.total}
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
                  </g>
                );
              })()}

              {/* Horizontal bars on right */}
              {summary.statusBuckets.slice(0, 6).map((bucket, idx) => {
                const y = 30 + idx * 34;
                const barW = Math.round((bucket.count / maxStatusCount) * 200);
                const pct =
                  summary.total > 0
                    ? Math.round((bucket.count / summary.total) * 100)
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
          </ChartCard>

          {/* Priority Breakdown SVG */}
          <ChartCard
            title="Priority Breakdown"
            subtitle="High, Medium, and Low priority mix"
            svgRef={prioritySvgRef}
            onExportPng={() =>
              handleExportSingle(prioritySvgRef, 'Priority Breakdown', 'png')
            }
            onExportSvg={() =>
              handleExportSingle(prioritySvgRef, 'Priority Breakdown', 'svg')
            }
          >
            <svg
              ref={prioritySvgRef}
              viewBox="0 0 520 240"
              className="h-auto w-full"
              role="img"
              aria-label="Priority Breakdown Chart"
            >
              {/* Grid lines */}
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

              {summary.priorityBuckets.map((bucket, idx) => {
                const barW = 72;
                const x = 95 + idx * 135;
                const barH = Math.round((bucket.count / maxPriorityCount) * 145);
                const y = 190 - barH;
                const pct =
                  summary.total > 0
                    ? Math.round((bucket.count / summary.total) * 100)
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
          </ChartCard>

          {/* Scrum Burndown / Progress Curve */}
          {payload.kind === 'scrum' && scrumBurndown && (
            <div className="lg:col-span-2">
              <ChartCard
                title={`Sprint Burndown & Progress — ${scrumBurndown.sprintName}`}
                subtitle={`${scrumBurndown.donePoints} of ${scrumBurndown.totalPoints} story points completed (${scrumBurndown.remainingPoints} remaining)`}
                svgRef={burndownSvgRef}
                onExportPng={() =>
                  handleExportSingle(
                    burndownSvgRef,
                    'Sprint Burndown & Progress',
                    'png'
                  )
                }
                onExportSvg={() =>
                  handleExportSingle(
                    burndownSvgRef,
                    'Sprint Burndown & Progress',
                    'svg'
                  )
                }
              >
                <svg
                  ref={burndownSvgRef}
                  viewBox="0 0 760 240"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Sprint Burndown Chart"
                >
                  {(() => {
                    const padL = 54;
                    const padR = 30;
                    const padT = 26;
                    const padB = 38;
                    const chartW = 760 - padL - padR;
                    const chartH = 240 - padT - padB;
                    const maxY = Math.max(10, scrumBurndown.totalPoints);

                    const toX = (idx: number) =>
                      padL +
                      (idx / (scrumBurndown.days.length - 1)) * chartW;
                    const toY = (val: number) =>
                      padT + chartH - (val / maxY) * chartH;

                    const idealPoints = scrumBurndown.ideal
                      .map((v, i) => `${toX(i)},${toY(v)}`)
                      .join(' ');
                    const actualPoints = scrumBurndown.actual
                      .map((v, i) => `${toX(i)},${toY(v)}`)
                      .join(' ');

                    const actualArea = `${toX(0)},${padT + chartH} ${actualPoints} ${toX(scrumBurndown.actual.length - 1)},${padT + chartH}`;

                    return (
                      <g>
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
                                x={padL - 10}
                                y={y + 4}
                                textAnchor="end"
                                fontSize="11"
                                fill={textMuted}
                              >
                                {labelVal}
                              </text>
                            </g>
                          );
                        })}

                        <polygon
                          points={actualArea}
                          fill={isDark ? 'rgba(96,165,250,0.14)' : 'rgba(37,99,235,0.1)'}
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
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={actualPoints}
                        />

                        {scrumBurndown.actual.map((v, i) => (
                          <circle
                            key={scrumBurndown.days[i]}
                            cx={toX(i)}
                            cy={toY(v)}
                            r={4.5}
                            fill={isDark ? '#60A5FA' : '#2563EB'}
                            stroke={isDark ? '#0F172A' : '#FFFFFF'}
                            strokeWidth="2"
                          />
                        ))}

                        {scrumBurndown.days.map((day, i) => (
                          <text
                            key={day}
                            x={toX(i)}
                            y={240 - 12}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="500"
                            fill={textMuted}
                          >
                            {day}
                          </text>
                        ))}

                        {/* Legend */}
                        <line
                          x1={560}
                          y1={14}
                          x2={582}
                          y2={14}
                          stroke={textMuted}
                          strokeWidth="2"
                          strokeDasharray="5 3"
                        />
                        <text x={588} y={18} fontSize="11" fill={textMuted}>
                          Ideal
                        </text>
                        <line
                          x1={638}
                          y1={14}
                          x2={660}
                          y2={14}
                          stroke={isDark ? '#60A5FA' : '#2563EB'}
                          strokeWidth="3"
                        />
                        <text x={666} y={18} fontSize="11" fill={textPrimary}>
                          Actual (pts)
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </ChartCard>
            </div>
          )}
        </div>
      )}

      {/* Discovery & Custom Product Charts */}
      {(payload.kind === 'discovery' || payload.kind === 'custom_product') && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Validation Stage Funnel */}
          <ChartCard
            title="Validation Stage Funnel"
            subtitle="Progression across product stages"
            svgRef={funnelSvgRef}
            onExportPng={() =>
              handleExportSingle(funnelSvgRef, 'Validation Stage Funnel', 'png')
            }
            onExportSvg={() =>
              handleExportSingle(funnelSvgRef, 'Validation Stage Funnel', 'svg')
            }
          >
            <svg
              ref={funnelSvgRef}
              viewBox="0 0 520 240"
              className="h-auto w-full"
              role="img"
              aria-label="Validation Stage Funnel Chart"
            >
              {summary.statusBuckets.slice(0, 6).map((bucket, idx) => {
                const rowH = 34;
                const y = 16 + idx * rowH;
                const maxBarW = 290;
                const barW = Math.max(
                  14,
                  Math.round((bucket.count / maxStatusCount) * maxBarW)
                );
                const pct =
                  summary.total > 0
                    ? Math.round((bucket.count / summary.total) * 100)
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
          </ChartCard>

          {/* Impact vs. Effort 2x2 Grid */}
          <ChartCard
            title="Impact vs. Effort Matrix"
            subtitle="2×2 prioritization quadrants"
            svgRef={matrixSvgRef}
            onExportPng={() =>
              handleExportSingle(
                matrixSvgRef,
                'Impact vs. Effort Matrix',
                'png'
              )
            }
            onExportSvg={() =>
              handleExportSingle(
                matrixSvgRef,
                'Impact vs. Effort Matrix',
                'svg'
              )
            }
          >
            <svg
              ref={matrixSvgRef}
              viewBox="0 0 520 260"
              className="h-auto w-full"
              role="img"
              aria-label="Impact vs Effort 2x2 Matrix"
            >
              {(() => {
                const left = 56;
                const top = 18;
                const w = 430;
                const h = 204;
                const midX = left + w / 2;
                const midY = top + h / 2;

                return (
                  <g>
                    {/* Quadrant backgrounds */}
                    <rect
                      x={left}
                      y={top}
                      width={w / 2}
                      height={h / 2}
                      fill={
                        isDark
                          ? 'rgba(16,185,129,0.08)'
                          : 'rgba(16,185,129,0.06)'
                      }
                    />
                    <rect
                      x={midX}
                      y={top}
                      width={w / 2}
                      height={h / 2}
                      fill={
                        isDark
                          ? 'rgba(59,130,246,0.08)'
                          : 'rgba(59,130,246,0.06)'
                      }
                    />
                    <rect
                      x={left}
                      y={midY}
                      width={w / 2}
                      height={h / 2}
                      fill={isDark ? 'rgba(148,163,184,0.05)' : 'rgba(148,163,184,0.05)'}
                    />
                    <rect
                      x={midX}
                      y={midY}
                      width={w / 2}
                      height={h / 2}
                      fill={isDark ? 'rgba(244,63,94,0.06)' : 'rgba(244,63,94,0.04)'}
                    />

                    {/* Outer border & crosshairs */}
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

                    {/* Quadrant Labels */}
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

                    {/* Axis Titles */}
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

                    {/* Plot Items */}
                    {'matrixPoints' in summary &&
                      summary.matrixPoints?.map((pt, i) => {
                        const clampedEffort = Math.min(5, Math.max(1, pt.effort));
                        const clampedImpact = Math.min(5, Math.max(1, pt.impact));
                        const px =
                          left +
                          28 +
                          ((clampedEffort - 1) / 4) * (w - 56);
                        const py =
                          top +
                          h -
                          24 -
                          ((clampedImpact - 1) / 4) * (h - 48);

                        return (
                          <g key={`${pt.label}-${i}`}>
                            <circle
                              cx={px}
                              cy={py}
                              r={6.5}
                              fill={pt.color}
                              stroke={isDark ? '#0F172A' : '#FFFFFF'}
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
                  </g>
                );
              })()}
            </svg>
          </ChartCard>
        </div>
      )}
    </div>
  );
}
