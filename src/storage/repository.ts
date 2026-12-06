import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  AppState,
  BoardKind,
  CustomFieldDefinition,
  CustomProductItem,
  CustomProductStage,
  DEFAULT_TICKET_TYPES,
  DISCOVERY_STATUSES,
  DiscoveryItem,
  KanbanColumn,
  KanbanTicket,
  LicenseState,
  SCRUM_STATUSES,
  ScrumItem,
  ScrumSprint,
  TrackType,
  Workspace,
} from '../types/models';

export const CURRENT_SCHEMA_VERSION = 1;

type AnyTicketItem =
  | KanbanTicket
  | ScrumItem
  | DiscoveryItem
  | CustomProductItem;

interface BoardJsonPayload {
  name: string;
  track: TrackType;
  kind: BoardKind;
  createdAt: string;
  updatedAt: string;
  columns?: KanbanColumn[];
  ticketTypes?: string[];
  nextTicketNumber?: number;
  sprints?: ScrumSprint[];
  itemTypes?: string[];
  statuses?: string[];
  nextItemNumber?: number;
  stages?: CustomProductStage[];
  tags?: string[];
  customFields?: CustomFieldDefinition[];
}

interface TicketJsonPayload {
  boardId: string;
  boardKind: BoardKind;
  sortIndex: number;
  item: AnyTicketItem;
}

interface BoardRow {
  id: string;
  user_id: string;
  data: BoardJsonPayload;
}

interface TicketRow {
  id: string;
  board_id: string;
  user_id: string;
  data: TicketJsonPayload;
}

interface SyncSnapshot {
  boards: Map<string, string>;
  tickets: Map<string, string>;
}

const syncSnapshots = new Map<string, SyncSnapshot>();
const saveQueues = new Map<string, Promise<void>>();

function getOrCreateSnapshot(userId: string): SyncSnapshot {
  let snap = syncSnapshots.get(userId);
  if (!snap) {
    snap = {
      boards: new Map<string, string>(),
      tickets: new Map<string, string>(),
    };
    syncSnapshots.set(userId, snap);
  }
  return snap;
}

function formatDbError(
  table: 'boards' | 'tickets',
  action: string,
  error: PostgrestError
): string {
  const parts = [`Supabase ${table} ${action} error: ${error.message}`];
  if (error.code) parts.push(`[code ${error.code}]`);
  if (error.details) parts.push(`(${error.details})`);
  if (error.hint) parts.push(`Hint: ${error.hint}`);
  return parts.join(' ');
}

export interface StorageRepository {
  load(userId: string, now?: Date): Promise<Workspace[]>;
  save(userId: string, workspaces: Workspace[]): Promise<void>;
  reset(userId: string, now?: Date): Promise<AppState>;
}

export function createInitialLicense(now: Date = new Date()): LicenseState {
  return {
    trialStartedAt: now.toISOString(),
    isLifetime: false,
    lifetimeUnlockedAt: null,
    provider: 'local_mvp',
    externalOrderId: null,
    simulatedExpired: false,
  };
}

export function createEmptyAppState(now: Date = new Date()): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    license: createInitialLicense(now),
    workspaces: [],
    activeWorkspaceId: null,
  };
}

/**
 * Generates an RFC 4122 v4 UUID so IDs are compatible with both `uuid` and `text`
 * primary/foreign key columns in Supabase `boards` and `tickets` tables.
 */
export function createId(_prefix?: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = (Math.random() * 16) | 0;
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

/**
 * Creates a brand-new workspace for the chosen track & board kind with
 * ready-to-use default columns/stages (fully customizable) and zero fake tickets/items.
 */
export function createEmptyWorkspace(
  name: string,
  kind: BoardKind,
  now: Date = new Date(),
  ticketKeyPrefix?: string
): Workspace {
  const iso = now.toISOString();
  const trimmed = name.trim();
  const id = createId('ws');
  const cleanPrefix = ticketKeyPrefix?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

  switch (kind) {
    case 'kanban':
      return {
        id,
        name: trimmed,
        track: 'project_management',
        kind: 'kanban',
        createdAt: iso,
        updatedAt: iso,
        data: {
          columns: [
            { id: createId('col'), name: 'To Do', order: 0 },
            { id: createId('col'), name: 'In Progress', order: 1 },
            { id: createId('col'), name: 'Review', order: 2 },
            { id: createId('col'), name: 'Done', order: 3 },
          ],
          tickets: [],
          ticketTypes: [...DEFAULT_TICKET_TYPES],
          ...(cleanPrefix ? { ticketKeyPrefix: cleanPrefix } : {}),
          nextTicketNumber: 1,
        },
      };
    case 'scrum':
      return {
        id,
        name: trimmed,
        track: 'project_management',
        kind: 'scrum',
        createdAt: iso,
        updatedAt: iso,
        data: {
          items: [],
          sprints: [
            {
              id: createId('sp'),
              name: 'Sprint 1',
              goal: '',
              startDate: '',
              endDate: '',
              status: 'planned',
              createdAt: iso,
              startedAt: null,
              completedAt: null,
              summary: null,
            },
          ],
          statuses: [...SCRUM_STATUSES],
          itemTypes: ['Story', 'Task', 'Bug', 'Improvement'],
          ...(cleanPrefix ? { ticketKeyPrefix: cleanPrefix } : {}),
          nextItemNumber: 1,
        },
      };
    case 'discovery':
      return {
        id,
        name: trimmed,
        track: 'product_management',
        kind: 'discovery',
        createdAt: iso,
        updatedAt: iso,
        data: {
          items: [],
          statuses: [...DISCOVERY_STATUSES],
        },
      };
    case 'custom_product':
      return {
        id,
        name: trimmed,
        track: 'product_management',
        kind: 'custom_product',
        createdAt: iso,
        updatedAt: iso,
        data: {
          stages: [
            { id: createId('stg'), name: 'Ideas', order: 0 },
            { id: createId('stg'), name: 'Now', order: 1 },
            { id: createId('stg'), name: 'Next', order: 2 },
            { id: createId('stg'), name: 'Later', order: 3 },
          ],
          tags: ['Core', 'Growth', 'UX', 'Research'],
          customFields: [
            {
              id: createId('fld'),
              name: 'Impact',
              type: 'select',
              options: ['Low', 'Medium', 'High'],
            },
            {
              id: createId('fld'),
              name: 'Target Quarter',
              type: 'text',
              options: [],
            },
          ],
          items: [],
        },
      };
  }
}

function serializeWorkspace(
  userId: string,
  workspace: Workspace
): { boardRow: BoardRow; ticketRows: TicketRow[] } {
  switch (workspace.kind) {
    case 'kanban': {
      const boardRow: BoardRow = {
        id: workspace.id,
        user_id: userId,
        data: {
          name: workspace.name,
          track: workspace.track,
          kind: 'kanban',
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
          columns: workspace.data.columns,
          ticketTypes: workspace.data.ticketTypes,
          nextTicketNumber: workspace.data.nextTicketNumber,
        },
      };
      const ticketRows: TicketRow[] = workspace.data.tickets.map(
        (ticket, idx) => ({
          id: ticket.id,
          board_id: workspace.id,
          user_id: userId,
          data: {
            boardId: workspace.id,
            boardKind: 'kanban',
            sortIndex: idx,
            item: ticket,
          },
        })
      );
      return { boardRow, ticketRows };
    }

    case 'scrum': {
      const boardRow: BoardRow = {
        id: workspace.id,
        user_id: userId,
        data: {
          name: workspace.name,
          track: workspace.track,
          kind: 'scrum',
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
          sprints: workspace.data.sprints,
          itemTypes: workspace.data.itemTypes,
          statuses: workspace.data.statuses,
          nextItemNumber: workspace.data.nextItemNumber,
        },
      };
      const ticketRows: TicketRow[] = workspace.data.items.map((item, idx) => ({
        id: item.id,
        board_id: workspace.id,
        user_id: userId,
        data: {
          boardId: workspace.id,
          boardKind: 'scrum',
          sortIndex: idx,
          item,
        },
      }));
      return { boardRow, ticketRows };
    }

    case 'discovery': {
      const boardRow: BoardRow = {
        id: workspace.id,
        user_id: userId,
        data: {
          name: workspace.name,
          track: workspace.track,
          kind: 'discovery',
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
          statuses: workspace.data.statuses,
        },
      };
      const ticketRows: TicketRow[] = workspace.data.items.map((item, idx) => ({
        id: item.id,
        board_id: workspace.id,
        user_id: userId,
        data: {
          boardId: workspace.id,
          boardKind: 'discovery',
          sortIndex: idx,
          item,
        },
      }));
      return { boardRow, ticketRows };
    }

    case 'custom_product': {
      const boardRow: BoardRow = {
        id: workspace.id,
        user_id: userId,
        data: {
          name: workspace.name,
          track: workspace.track,
          kind: 'custom_product',
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt,
          stages: workspace.data.stages,
          tags: workspace.data.tags,
          customFields: workspace.data.customFields,
        },
      };
      const ticketRows: TicketRow[] = workspace.data.items.map((item, idx) => ({
        id: item.id,
        board_id: workspace.id,
        user_id: userId,
        data: {
          boardId: workspace.id,
          boardKind: 'custom_product',
          sortIndex: idx,
          item,
        },
      }));
      return { boardRow, ticketRows };
    }
  }
}

function serializeTicketSignature(row: TicketRow): string {
  return JSON.stringify({ board_id: row.board_id, data: row.data });
}

function hydrateWorkspace(
  boardRow: BoardRow,
  boardTickets: TicketRow[]
): Workspace | null {
  const raw = (boardRow.data ?? {}) as Partial<BoardJsonPayload> & {
    data?: Record<string, unknown>;
  };
  const nested = (raw.data ?? {}) as Record<string, unknown>;
  const kind = raw.kind;
  if (!kind) return null;

  const sortedItems = [...boardTickets]
    .sort((a, b) => (a.data?.sortIndex ?? 0) - (b.data?.sortIndex ?? 0))
    .map((row) => {
      const itemPayload = (row.data?.item ?? row.data) as AnyTicketItem;
      return { ...itemPayload, id: row.id };
    });

  const nowIso = new Date().toISOString();
  const base = {
    id: boardRow.id,
    name: raw.name || 'Untitled Studio',
    createdAt: raw.createdAt || nowIso,
    updatedAt: raw.updatedAt || nowIso,
  };

  switch (kind) {
    case 'kanban': {
      const columns =
        raw.columns ?? (nested.columns as KanbanColumn[] | undefined) ?? [];
      const ticketTypes =
        raw.ticketTypes ??
        (nested.ticketTypes as string[] | undefined) ?? [
          ...DEFAULT_TICKET_TYPES,
        ];
      const tickets = sortedItems as KanbanTicket[];
      const nextTicketNumber =
        raw.nextTicketNumber ??
        (nested.nextTicketNumber as number | undefined) ??
        tickets.length + 1;

      return {
        ...base,
        track: 'project_management',
        kind: 'kanban',
        data: {
          columns,
          tickets,
          ticketTypes,
          nextTicketNumber,
        },
      };
    }

    case 'scrum': {
      const sprints =
        raw.sprints ?? (nested.sprints as ScrumSprint[] | undefined) ?? [];
      const itemTypes =
        raw.itemTypes ??
        (nested.itemTypes as string[] | undefined) ?? [
          'Story',
          'Task',
          'Bug',
          'Improvement',
        ];
      const statuses =
        raw.statuses ??
        (nested.statuses as string[] | undefined) ?? [...SCRUM_STATUSES];
      const items = sortedItems as ScrumItem[];
      const nextItemNumber =
        raw.nextItemNumber ??
        (nested.nextItemNumber as number | undefined) ??
        items.length + 1;

      return {
        ...base,
        track: 'project_management',
        kind: 'scrum',
        data: {
          items,
          sprints,
          itemTypes,
          statuses,
          nextItemNumber,
        },
      };
    }

    case 'discovery': {
      const statuses =
        raw.statuses ??
        (nested.statuses as string[] | undefined) ?? [...DISCOVERY_STATUSES];
      const items = sortedItems as DiscoveryItem[];

      return {
        ...base,
        track: 'product_management',
        kind: 'discovery',
        data: {
          items,
          statuses,
        },
      };
    }

    case 'custom_product': {
      const stages =
        raw.stages ?? (nested.stages as CustomProductStage[] | undefined) ?? [];
      const tags =
        raw.tags ??
        (nested.tags as string[] | undefined) ?? [
          'Core',
          'Growth',
          'UX',
          'Research',
        ];
      const customFields =
        raw.customFields ??
        (nested.customFields as CustomFieldDefinition[] | undefined) ??
        [];
      const items = sortedItems as CustomProductItem[];

      return {
        ...base,
        track: 'product_management',
        kind: 'custom_product',
        data: {
          stages,
          tags,
          customFields,
          items,
        },
      };
    }

    default:
      return null;
  }
}

const SUPABASE_PAGE_SIZE = 1000;
const UPSERT_CHUNK_SIZE = 250;
const DELETE_CHUNK_SIZE = 200;

function chunkArray<T>(items: T[], size: number): T[][] {
  if (items.length <= size) return items.length === 0 ? [] : [items];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function fetchPaginatedBoards(userId: string): Promise<BoardRow[]> {
  const rows: BoardRow[] = [];
  for (let from = 0; ; from += SUPABASE_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('boards')
      .select('id, user_id, data')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, from + SUPABASE_PAGE_SIZE - 1)
      .returns<BoardRow[]>();

    if (error) {
      const msg = formatDbError('boards', 'SELECT', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < SUPABASE_PAGE_SIZE) break;
  }
  return rows;
}

async function fetchPaginatedTickets(userId: string): Promise<TicketRow[]> {
  const rows: TicketRow[] = [];
  for (let from = 0; ; from += SUPABASE_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('tickets')
      .select('id, board_id, user_id, data')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, from + SUPABASE_PAGE_SIZE - 1)
      .returns<TicketRow[]>();

    if (error) {
      const msg = formatDbError('tickets', 'SELECT', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < SUPABASE_PAGE_SIZE) break;
  }
  return rows;
}

async function performDiffSave(
  userId: string,
  workspaces: Workspace[]
): Promise<void> {
  const snapshot = getOrCreateSnapshot(userId);
  const desiredBoards = new Map<string, { row: BoardRow; json: string }>();
  const desiredTickets = new Map<string, { row: TicketRow; json: string }>();

  for (const ws of workspaces) {
    const { boardRow, ticketRows } = serializeWorkspace(userId, ws);
    desiredBoards.set(boardRow.id, {
      row: boardRow,
      json: JSON.stringify(boardRow.data),
    });
    for (const tr of ticketRows) {
      desiredTickets.set(tr.id, {
        row: tr,
        json: serializeTicketSignature(tr),
      });
    }
  }

  const boardsToUpsert: BoardRow[] = [];
  const deletedBoardIds: string[] = [];

  for (const [id, entry] of desiredBoards) {
    const prevJson = snapshot.boards.get(id);
    if (prevJson === undefined || prevJson !== entry.json) {
      boardsToUpsert.push(entry.row);
    }
  }

  for (const id of snapshot.boards.keys()) {
    if (!desiredBoards.has(id)) {
      deletedBoardIds.push(id);
    }
  }

  const ticketsToUpsert: TicketRow[] = [];
  const deletedTicketIds: string[] = [];

  for (const [id, entry] of desiredTickets) {
    const prevJson = snapshot.tickets.get(id);
    if (prevJson === undefined || prevJson !== entry.json) {
      ticketsToUpsert.push(entry.row);
    }
  }

  for (const id of snapshot.tickets.keys()) {
    if (!desiredTickets.has(id)) {
      deletedTicketIds.push(id);
    }
  }

  // 1. ALWAYS upsert `boards` FIRST and await completion before touching `tickets`
  //    so `tickets.board_id -> boards.id` foreign key constraints are satisfied.
  for (const chunk of chunkArray(boardsToUpsert, UPSERT_CHUNK_SIZE)) {
    const { error } = await supabase
      .from('boards')
      .upsert(chunk, { onConflict: 'id' });

    if (error) {
      const msg = formatDbError('boards', 'UPSERT', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    for (const b of chunk) {
      snapshot.boards.set(b.id, JSON.stringify(b.data));
    }
  }

  // 2. Upsert `tickets` SECOND (after parent `boards` rows exist in Postgres)
  for (const chunk of chunkArray(ticketsToUpsert, UPSERT_CHUNK_SIZE)) {
    const { error } = await supabase
      .from('tickets')
      .upsert(chunk, { onConflict: 'id' });

    if (error) {
      const msg = formatDbError('tickets', 'UPSERT', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    for (const t of chunk) {
      snapshot.tickets.set(t.id, serializeTicketSignature(t));
    }
  }

  // 3. Delete removed tickets BEFORE deleting removed boards
  for (const chunk of chunkArray(deletedTicketIds, DELETE_CHUNK_SIZE)) {
    const { error } = await supabase
      .from('tickets')
      .delete()
      .eq('user_id', userId)
      .in('id', chunk);

    if (error) {
      const msg = formatDbError('tickets', 'DELETE', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    for (const id of chunk) {
      snapshot.tickets.delete(id);
    }
  }

  // 4. Delete removed boards (clearing any remaining child tickets first for FK safety)
  for (const chunk of chunkArray(deletedBoardIds, DELETE_CHUNK_SIZE)) {
    const { error: childTicketsDeleteError } = await supabase
      .from('tickets')
      .delete()
      .eq('user_id', userId)
      .in('board_id', chunk);

    if (childTicketsDeleteError) {
      const msg = formatDbError('tickets', 'DELETE BY BOARD', childTicketsDeleteError);
      console.error('[PlanaDeck Storage]', msg, childTicketsDeleteError);
      throw new Error(msg);
    }

    const { error } = await supabase
      .from('boards')
      .delete()
      .eq('user_id', userId)
      .in('id', chunk);

    if (error) {
      const msg = formatDbError('boards', 'DELETE', error);
      console.error('[PlanaDeck Storage]', msg, error);
      throw new Error(msg);
    }

    for (const id of chunk) {
      snapshot.boards.delete(id);
    }
  }
}

export const cloudStorageRepository: StorageRepository = {
  async load(userId: string): Promise<Workspace[]> {
    const [boardRows, ticketRows] = await Promise.all([
      fetchPaginatedBoards(userId),
      fetchPaginatedTickets(userId),
    ]);

    const snapshot: SyncSnapshot = {
      boards: new Map<string, string>(),
      tickets: new Map<string, string>(),
    };

    for (const b of boardRows) {
      snapshot.boards.set(b.id, JSON.stringify(b.data));
    }

    const ticketsByBoard = new Map<string, TicketRow[]>();
    for (const t of ticketRows) {
      const resolvedBoardId = t.board_id || t.data?.boardId;
      if (!resolvedBoardId) continue;
      const normalizedTicket: TicketRow = {
        ...t,
        board_id: resolvedBoardId,
      };
      snapshot.tickets.set(t.id, serializeTicketSignature(normalizedTicket));
      const list = ticketsByBoard.get(resolvedBoardId) ?? [];
      list.push(normalizedTicket);
      ticketsByBoard.set(resolvedBoardId, list);
    }

    syncSnapshots.set(userId, snapshot);

    const workspaces: Workspace[] = [];
    for (const b of boardRows) {
      const ws = hydrateWorkspace(b, ticketsByBoard.get(b.id) ?? []);
      if (ws) {
        workspaces.push(ws);
      }
    }

    workspaces.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return workspaces;
  },

  save(userId: string, workspaces: Workspace[]): Promise<void> {
    const previous = saveQueues.get(userId) ?? Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(() => performDiffSave(userId, workspaces));
    saveQueues.set(userId, next);
    return next;
  },

  async reset(userId: string, now: Date = new Date()): Promise<AppState> {
    const pending = saveQueues.get(userId);
    if (pending) {
      await pending.catch(() => undefined);
    }

    const { error: ticketsErr } = await supabase
      .from('tickets')
      .delete()
      .eq('user_id', userId);
    if (ticketsErr) {
      const msg = formatDbError('tickets', 'RESET DELETE', ticketsErr);
      console.error('[PlanaDeck Storage]', msg, ticketsErr);
      throw new Error(msg);
    }

    const { error: boardsErr } = await supabase
      .from('boards')
      .delete()
      .eq('user_id', userId);
    if (boardsErr) {
      const msg = formatDbError('boards', 'RESET DELETE', boardsErr);
      console.error('[PlanaDeck Storage]', msg, boardsErr);
      throw new Error(msg);
    }

    syncSnapshots.delete(userId);
    saveQueues.delete(userId);

    return createEmptyAppState(now);
  },
};
