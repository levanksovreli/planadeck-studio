import {
  BoardKind,
  TrackType,
  Workspace,
} from '../types/models';
import { createEmptyWorkspace, createId } from '../storage/repository';

export type BoardTemplateId =
  | 'blank'
  | 'pm_software_sprint'
  | 'pm_kanban_flow'
  | 'pm_bug_tracker'
  | 'pm_scrum_agile'
  | 'prod_discovery'
  | 'prod_roadmap'
  | 'prod_research'
  | 'prod_gtm';

export interface BoardTemplateOption {
  id: Exclude<BoardTemplateId, 'blank'>;
  kind: BoardKind;
  track: TrackType;
  label: string;
  description: string;
  columns: string[];
  ticketTypes: string[];
}

export const BOARD_TEMPLATES: BoardTemplateOption[] = [
  {
    id: 'pm_software_sprint',
    kind: 'kanban',
    track: 'project_management',
    label: 'Software Sprint',
    description: 'Standard engineering workflow with review stage.',
    columns: ['Backlog', 'In Progress', 'Review', 'Done'],
    ticketTypes: ['Task', 'Bug', 'Feature', 'Improvement'],
  },
  {
    id: 'pm_kanban_flow',
    kind: 'kanban',
    track: 'project_management',
    label: 'Kanban Task Flow',
    description: 'Minimal three-column flow for day-to-day execution.',
    columns: ['To Do', 'Doing', 'Done'],
    ticketTypes: ['Task', 'Chore', 'Spike'],
  },
  {
    id: 'pm_bug_tracker',
    kind: 'kanban',
    track: 'project_management',
    label: 'Bug & Issue Tracker',
    description: 'Triage, investigation, fix, and verification pipeline.',
    columns: ['Triage', 'Investigating', 'Fixing', 'Verified'],
    ticketTypes: ['Bug', 'Regression', 'Hotfix', 'Task'],
  },
  {
    id: 'pm_scrum_agile',
    kind: 'scrum',
    track: 'project_management',
    label: 'Scrum Agile Sprint',
    description: 'Sprint backlog and status columns for iterative delivery.',
    columns: ['To Do', 'In Progress', 'In Review', 'Done'],
    ticketTypes: ['Story', 'Task', 'Bug', 'Spike'],
  },
  {
    id: 'prod_discovery',
    kind: 'discovery',
    track: 'product_management',
    label: 'Product Discovery',
    description: 'Capture opportunities, hypotheses, and validation status.',
    columns: ['New', 'Exploring', 'Validated', 'Parked'],
    ticketTypes: ['Opportunity', 'Hypothesis', 'Insight'],
  },
  {
    id: 'prod_roadmap',
    kind: 'custom_product',
    track: 'product_management',
    label: 'Feature Roadmap',
    description: 'Horizon-based product planning across Ideas, Now, Next, Later.',
    columns: ['Ideas', 'Now', 'Next', 'Later'],
    ticketTypes: ['Core', 'Growth', 'UX'],
  },
  {
    id: 'prod_research',
    kind: 'discovery',
    track: 'product_management',
    label: 'User Research',
    description: 'Track customer interviews, synthesis, and actionable findings.',
    columns: ['To Interview', 'Synthesizing', 'Actionable', 'Archived'],
    ticketTypes: ['Interview', 'Survey', 'Usability'],
  },
  {
    id: 'prod_gtm',
    kind: 'custom_product',
    track: 'product_management',
    label: 'Go-to-Market Launch',
    description: 'Coordinate messaging, launch assets, rollout, and metrics.',
    columns: ['Messaging', 'Assets Ready', 'Launched', 'Measured'],
    ticketTypes: ['Launch', 'Enablement', 'Campaign'],
  },
];

export function getTemplatesForTrack(track: TrackType): BoardTemplateOption[] {
  return BOARD_TEMPLATES.filter((tpl) => tpl.track === track);
}

export function normalizeTicketKeyPrefix(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
}

/**
 * Generates a clean 3-4 character uppercase ticket key prefix from a board name.
 */
export function suggestTicketKeyPrefix(
  boardName: string,
  fallback = 'KAN'
): string {
  const words = boardName
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return fallback;

  if (words.length === 1) {
    const clean = normalizeTicketKeyPrefix(words[0]);
    if (clean.length >= 3) return clean.slice(0, 4);
    return (clean + fallback).slice(0, 3);
  }

  const initials = words.map((w) => w[0]).join('');
  if (initials.length >= 3) {
    return normalizeTicketKeyPrefix(initials);
  }

  const joined = normalizeTicketKeyPrefix(words.join(''));
  return joined.slice(0, 3) || fallback;
}

/**
 * Creates a workspace from a template by pre-configuring columns and ticket types only,
 * with zero sample/dummy tickets.
 */
export function createWorkspaceFromTemplate(
  name: string,
  templateId: Exclude<BoardTemplateId, 'blank'>,
  now: Date = new Date(),
  ticketKeyPrefix?: string
): Workspace {
  const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) {
    return createEmptyWorkspace(name, 'kanban', now, ticketKeyPrefix);
  }

  const base = createEmptyWorkspace(name, tpl.kind, now, ticketKeyPrefix);

  if (base.kind === 'kanban') {
    return {
      ...base,
      data: {
        ...base.data,
        columns: tpl.columns.map((colName, idx) => ({
          id: createId('col'),
          name: colName,
          order: idx,
        })),
        ticketTypes: [...tpl.ticketTypes],
        tickets: [],
      },
    };
  }

  if (base.kind === 'scrum') {
    return {
      ...base,
      data: {
        ...base.data,
        statuses: [...tpl.columns],
        itemTypes: [...tpl.ticketTypes],
        items: [],
      },
    };
  }

  if (base.kind === 'discovery') {
    return {
      ...base,
      data: {
        ...base.data,
        statuses: [...tpl.columns],
        items: [],
      },
    };
  }

  // custom_product
  return {
    ...base,
    data: {
      ...base.data,
      stages: tpl.columns.map((stageName, idx) => ({
        id: createId('stg'),
        name: stageName,
        order: idx,
      })),
      tags: [...tpl.ticketTypes],
      items: [],
    },
  };
}
