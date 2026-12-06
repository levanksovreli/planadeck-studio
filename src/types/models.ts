/**
 * PlanaDeck Studio Domain Models
 * Structured cleanly for localStorage persistence now and straightforward
 * migration to Supabase tables + Paddle/Dodo webhook license records later.
 */

export type TrackType = 'project_management' | 'product_management';

export type BoardKind =
  | 'kanban'
  | 'scrum'
  | 'discovery'
  | 'custom_product';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export const PRIORITIES: readonly Priority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
] as const;

export const DEFAULT_PRIORITY: Priority = 'Low';

export type BillingProvider = 'local_mvp' | 'paddle' | 'dodo';

export type PlanTier = 'solo' | 'team' | 'advance';

export interface PlanTierConfig {
  id: PlanTier;
  name: string;
  priceUsd: number;
  includedSeats: number;
}

export const PLAN_TIERS: Record<PlanTier, PlanTierConfig> = {
  solo: {
    id: 'solo',
    name: 'Solo Lifetime Access',
    priceUsd: 49,
    includedSeats: 1,
  },
  team: {
    id: 'team',
    name: 'Team Lifetime Access',
    priceUsd: 149,
    includedSeats: 100,
  },
  advance: {
    id: 'advance',
    name: 'Advance Lifetime Access',
    priceUsd: 198,
    includedSeats: 150,
  },
};

export function calculateAdvancePlan(extraBlocks: number): {
  extraBlocks: number;
  priceUsd: number;
  includedUsers: number;
} {
  const blocks = Math.max(1, Math.round(extraBlocks));
  return {
    extraBlocks: blocks,
    priceUsd: 149 + blocks * 49,
    includedUsers: 100 + blocks * 50,
  };
}

export const EXTRA_SEAT_PACKS = {
  single: { id: 'extra_seat_1' as const, seats: 1, priceUsd: 29, label: '+1 collaborator' },
  pack3: { id: 'extra_seat_3' as const, seats: 3, priceUsd: 79, label: '+3 collaborators' },
} as const;

export interface LicenseState {
  /** ISO timestamp when the automatic 7-day (168-hour) free trial began */
  trialStartedAt: string;
  /** True once the Founding Lifetime License is unlocked */
  isLifetime: boolean;
  /** ISO timestamp when Lifetime was unlocked */
  lifetimeUnlockedAt: string | null;
  /** Payment provider reference for future Paddle/Dodo webhook integration */
  provider: BillingProvider;
  /** External customer/transaction ID from Paddle/Dodo */
  externalOrderId: string | null;
  /** Dev-only testing override flag to force trial expired state */
  simulatedExpired: boolean;
  /** Plan tier ('solo' = 1 collaborator, 'team' = 10 collaborators); defaults to 'solo' */
  planTier?: PlanTier;
  /** Total workspace collaborators included; defaults to 1 */
  seatLimit?: number;
  /** Active collaborators currently used (owner counts as 1); defaults to 1 */
  usedSeats?: number;
}

// ============================================================================
// TRACK 1 — OPTION 1: MINIMAL KANBAN
// ============================================================================

export const DEFAULT_TICKET_TYPES: readonly string[] = [
  'Task',
  'Bug',
  'Feature',
  'Improvement',
] as const;

export interface TicketAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl?: string;
  url?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TicketComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  updatedAt?: string;
  /** Optional parent comment ID for threaded replies */
  parentId?: string | null;
  /** Optional file or image attachments on this comment */
  attachments?: TicketAttachment[];
}

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'date'
  | 'checkbox';

export interface CustomFieldDefinition {
  id: string;
  name: string;
  type: CustomFieldType;
  /** Used when type === 'select' */
  options: string[];
}

export interface KanbanColumn {
  id: string;
  name: string;
  order: number;
  wipLimit?: number | null;
}

export interface KanbanTicket {
  id: string;
  /** Human-readable sequential identifier, e.g. KAN-1 */
  ticketKey: string;
  columnId: string;
  title: string;
  description: string;
  ticketType: string;
  priority: Priority;
  assignee?: string;
  reporter?: string;
  dueDate?: string | null;
  notes: string;
  tags?: string[];
  checklist?: ChecklistItem[];
  comments?: TicketComment[];
  attachments?: TicketAttachment[];
  /** Keyed by CustomFieldDefinition.id */
  customValues?: Record<string, string>;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type AnalyticsChartId =
  | 'status_distribution'
  | 'priority_breakdown'
  | 'sprint_burndown'
  | 'stage_funnel'
  | 'impact_effort'
  | 'collaborator_workload'
  | 'reporter_breakdown'
  | 'due_date_breakdown'
  | 'tag_distribution'
  | 'completion_throughput'
  | 'status_by_priority'
  | 'wip_load_vs_limit'
  | 'ticket_type_mix'
  | 'open_ticket_aging'
  | 'custom_field_distribution';

export interface AnalyticsCardConfig {
  id: AnalyticsChartId;
  /** 1 = 1-column width, 2 = 2-column full-width on desktop */
  span: 1 | 2;
}

export interface KanbanBoardData {
  columns: KanbanColumn[];
  tickets: KanbanTicket[];
  /** Built-in types plus any user-added custom ticket types */
  ticketTypes: string[];
  /** Optional 2-4 char uppercase prefix for ticket keys (defaults to 'KAN') */
  ticketKeyPrefix?: string;
  nextTicketNumber: number;
  customFields?: CustomFieldDefinition[];
  analyticsLayout?: AnalyticsCardConfig[];
}

// ============================================================================
// TRACK 1 — OPTION 2: SCRUM BOARD
// ============================================================================

export type ScrumStatus = string;

export const SCRUM_STATUSES: readonly string[] = [
  'To Do',
  'In Progress',
  'Done',
] as const;

export type SprintStatus = 'planned' | 'active' | 'completed';

export interface ScrumItem {
  id: string;
  itemKey: string;
  title: string;
  description?: string;
  itemType: string;
  storyPoints: number;
  priority: Priority;
  assignee?: string;
  reporter?: string;
  dueDate?: string | null;
  notes: string;
  tags?: string[];
  checklist?: ChecklistItem[];
  comments?: TicketComment[];
  attachments?: TicketAttachment[];
  /** Keyed by CustomFieldDefinition.id */
  customValues?: Record<string, string>;
  /** null means the item sits in the Backlog; otherwise assigned to a sprint */
  sprintId: string | null;
  status: ScrumStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SprintCompletionSnapshot {
  completedCount: number;
  completedPoints: number;
  unfinishedCount: number;
  unfinishedPoints: number;
  completedItemTitles: string[];
  returnedItemTitles: string[];
  completedAt: string;
}

export interface ScrumSprint {
  id: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: SprintStatus;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  summary: SprintCompletionSnapshot | null;
}

export interface ScrumBoardData {
  items: ScrumItem[];
  sprints: ScrumSprint[];
  itemTypes: string[];
  /** Customizable Active Sprint columns; defaults to To Do, In Progress, Done */
  statuses?: string[];
  /** Optional WIP limits keyed by status name */
  statusWipLimits?: Record<string, number | null>;
  /** Optional 2-4 char uppercase prefix for item keys (defaults to 'SCR') */
  ticketKeyPrefix?: string;
  nextItemNumber: number;
  customFields?: CustomFieldDefinition[];
  analyticsLayout?: AnalyticsCardConfig[];
}

// ============================================================================
// TRACK 2 — OPTION 1: DISCOVERY
// ============================================================================

export type DiscoveryStatus = string;

export const DISCOVERY_STATUSES: readonly string[] = [
  'New',
  'Exploring',
  'Validated',
  'Parked',
] as const;

export interface DiscoveryItem {
  id: string;
  problemOrOpportunity: string;
  insightOrEvidence: string;
  status: DiscoveryStatus;
  nextStep: string;
  priority?: Priority;
  assignee?: string;
  reporter?: string;
  dueDate?: string | null;
  tags?: string[];
  checklist?: ChecklistItem[];
  comments?: TicketComment[];
  /** Keyed by CustomFieldDefinition.id */
  customValues?: Record<string, string>;
  /** 1-5 scale for Impact vs Effort matrix */
  impact?: number;
  /** 1-5 scale for Impact vs Effort matrix */
  effort?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryBoardData {
  items: DiscoveryItem[];
  /** Customizable Discovery stages/columns; defaults to New, Exploring, Validated, Parked */
  statuses?: string[];
  /** Optional WIP limits keyed by status name */
  statusWipLimits?: Record<string, number | null>;
  customFields?: CustomFieldDefinition[];
  analyticsLayout?: AnalyticsCardConfig[];
}

// ============================================================================
// TRACK 2 — OPTION 2: CUSTOM PRODUCT BOARD
// ============================================================================

export interface CustomProductStage {
  id: string;
  name: string;
  order: number;
  wipLimit?: number | null;
}

export interface CustomProductItem {
  id: string;
  stageId: string;
  title: string;
  description: string;
  priority?: Priority;
  assignee?: string;
  reporter?: string;
  dueDate?: string | null;
  tags: string[];
  checklist?: ChecklistItem[];
  comments?: TicketComment[];
  /** 1-5 scale for Impact vs Effort matrix */
  impact?: number;
  /** 1-5 scale for Impact vs Effort matrix */
  effort?: number;
  /** Keyed by CustomFieldDefinition.id */
  customValues: Record<string, string>;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomProductBoardData {
  stages: CustomProductStage[];
  tags: string[];
  customFields: CustomFieldDefinition[];
  items: CustomProductItem[];
  analyticsLayout?: AnalyticsCardConfig[];
}

// ============================================================================
// WORKSPACE & ROOT STATE
// ============================================================================

export interface BaseWorkspace {
  id: string;
  name: string;
  track: TrackType;
  kind: BoardKind;
  createdAt: string;
  updatedAt: string;
}

export interface KanbanWorkspace extends BaseWorkspace {
  track: 'project_management';
  kind: 'kanban';
  data: KanbanBoardData;
}

export interface ScrumWorkspace extends BaseWorkspace {
  track: 'project_management';
  kind: 'scrum';
  data: ScrumBoardData;
}

export interface DiscoveryWorkspace extends BaseWorkspace {
  track: 'product_management';
  kind: 'discovery';
  data: DiscoveryBoardData;
}

export interface CustomProductWorkspace extends BaseWorkspace {
  track: 'product_management';
  kind: 'custom_product';
  data: CustomProductBoardData;
}

export type Workspace =
  | KanbanWorkspace
  | ScrumWorkspace
  | DiscoveryWorkspace
  | CustomProductWorkspace;

export interface AppState {
  schemaVersion: number;
  license: LicenseState;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
}

export const BOARD_LABELS: Record<BoardKind, string> = {
  kanban: 'Minimal Kanban',
  scrum: 'Scrum Board',
  discovery: 'Discovery',
  custom_product: 'Custom Product Board',
};

export const TRACK_LABELS: Record<TrackType, string> = {
  project_management: 'Project Management',
  product_management: 'Product Management',
};
