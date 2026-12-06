import {
  BoardKind,
  CustomProductBoardData,
  DiscoveryBoardData,
  KanbanBoardData,
  ScrumBoardData,
  TrackType,
  Workspace,
} from '../types/models';
import { createEmptyWorkspace, createId } from '../storage/repository';

export type BoardTemplateId =
  | 'blank'
  | 'kanban_launch'
  | 'scrum_sprint'
  | 'discovery_validation'
  | 'custom_roadmap';

export interface BoardTemplateOption {
  id: Exclude<BoardTemplateId, 'blank'>;
  kind: BoardKind;
  track: TrackType;
  label: string;
  description: string;
}

export const BOARD_TEMPLATES: BoardTemplateOption[] = [
  {
    id: 'kanban_launch',
    kind: 'kanban',
    track: 'project_management',
    label: 'Kanban — Website / App Launch',
    description: 'Standard columns with 4 realistic launch tasks.',
  },
  {
    id: 'scrum_sprint',
    kind: 'scrum',
    track: 'project_management',
    label: 'Scrum — 2-Week Feature Sprint',
    description: 'Active 2-week sprint with starter tasks and backlog items.',
  },
  {
    id: 'discovery_validation',
    kind: 'discovery',
    track: 'product_management',
    label: 'Product Discovery — New Feature Validation',
    description: 'Initial problem, hypothesis, and user-interview cards.',
  },
  {
    id: 'custom_roadmap',
    kind: 'custom_product',
    track: 'product_management',
    label: 'Custom Board — Feature Roadmap & GTM',
    description: 'Now / Next / Later product roadmap with sample launch initiatives.',
  },
];

export function getTemplatesForTrack(track: TrackType): BoardTemplateOption[] {
  return BOARD_TEMPLATES.filter((tpl) => tpl.track === track);
}

function addDaysIsoDate(base: Date, days: number): string {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  const year = next.getFullYear();
  const month = String(next.getMonth() + 1).padStart(2, '0');
  const day = String(next.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createWorkspaceFromTemplate(
  name: string,
  templateId: Exclude<BoardTemplateId, 'blank'>,
  now: Date = new Date()
): Workspace {
  const iso = now.toISOString();

  if (templateId === 'kanban_launch') {
    const base = createEmptyWorkspace(name, 'kanban', now);
    if (base.kind !== 'kanban') return base;

    const [todoCol, inProgressCol, reviewCol, doneCol] = base.data.columns;
    const data: KanbanBoardData = {
      ...base.data,
      nextTicketNumber: 5,
      tickets: [
        {
          id: createId('tkt'),
          ticketKey: 'KAN-1',
          columnId: doneCol?.id ?? base.data.columns[0].id,
          title: 'Finalize landing page copy & pricing FAQ',
          description:
            'Confirm headline messaging, feature list, and lifetime pricing FAQ before launch.',
          ticketType: 'Task',
          priority: 'Medium',
          dueDate: addDaysIsoDate(now, 0),
          notes: 'Reviewed with design.',
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('tkt'),
          ticketKey: 'KAN-2',
          columnId: reviewCol?.id ?? base.data.columns[0].id,
          title: 'Run end-to-end onboarding & checkout QA',
          description:
            'Verify signup, trial countdown, CSV export, and mobile responsive views across Safari and Chrome.',
          ticketType: 'Improvement',
          priority: 'High',
          dueDate: addDaysIsoDate(now, 2),
          notes: '',
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('tkt'),
          ticketKey: 'KAN-3',
          columnId: inProgressCol?.id ?? base.data.columns[0].id,
          title: 'Configure production DNS, SSL & analytics',
          description:
            'Point custom domain, verify HTTPS certificate, and confirm error logging.',
          ticketType: 'Task',
          priority: 'High',
          dueDate: addDaysIsoDate(now, 3),
          notes: '',
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('tkt'),
          ticketKey: 'KAN-4',
          columnId: todoCol?.id ?? base.data.columns[0].id,
          title: 'Publish launch announcement & changelog',
          description:
            'Share release notes with early-access waitlist and post product walkthrough.',
          ticketType: 'Feature',
          priority: 'Low',
          dueDate: addDaysIsoDate(now, 5),
          notes: '',
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
      ],
    };

    return { ...base, data };
  }

  if (templateId === 'scrum_sprint') {
    const base = createEmptyWorkspace(name, 'scrum', now);
    if (base.kind !== 'scrum') return base;

    const activeSprintId = base.data.sprints[0]?.id ?? createId('spr');
    const startDate = addDaysIsoDate(now, 0);
    const endDate = addDaysIsoDate(now, 14);

    const data: ScrumBoardData = {
      ...base.data,
      sprints: [
        {
          id: activeSprintId,
          name: 'Sprint 1 — Core Feature Delivery',
          goal: 'Ship self-serve studio onboarding and CSV export polish.',
          startDate,
          endDate,
          status: 'active',
          createdAt: iso,
          startedAt: iso,
          completedAt: null,
          summary: null,
        },
      ],
      nextItemNumber: 6,
      items: [
        {
          id: createId('scr'),
          itemKey: 'SCR-1',
          title: 'Add keyboard-accessible filter controls to board header',
          itemType: 'Story',
          storyPoints: 3,
          priority: 'High',
          dueDate: addDaysIsoDate(now, 4),
          notes: 'Include priority, type, and overdue filters.',
          sprintId: activeSprintId,
          status: 'In Progress',
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('scr'),
          itemKey: 'SCR-2',
          title: 'Include due dates in CSV export',
          itemType: 'Task',
          storyPoints: 2,
          priority: 'Medium',
          dueDate: addDaysIsoDate(now, 6),
          notes: '',
          sprintId: activeSprintId,
          status: 'To Do',
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('scr'),
          itemKey: 'SCR-3',
          title: 'Fix mobile modal scroll lock on iOS Safari',
          itemType: 'Bug',
          storyPoints: 3,
          priority: 'High',
          dueDate: addDaysIsoDate(now, 3),
          notes: '',
          sprintId: activeSprintId,
          status: 'To Do',
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('scr'),
          itemKey: 'SCR-4',
          title: 'Design empty-state onboarding checklist',
          itemType: 'Story',
          storyPoints: 5,
          priority: 'Medium',
          notes: 'Candidate for Sprint 2.',
          sprintId: null,
          status: 'To Do',
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('scr'),
          itemKey: 'SCR-5',
          title: 'Add bulk archive for completed sprint items',
          itemType: 'Improvement',
          storyPoints: 2,
          priority: 'Low',
          notes: '',
          sprintId: null,
          status: 'To Do',
          createdAt: iso,
          updatedAt: iso,
        },
      ],
    };

    return { ...base, data };
  }

  if (templateId === 'custom_roadmap') {
    const base = createEmptyWorkspace(name, 'custom_product', now);
    if (base.kind !== 'custom_product') return base;

    const [nowStage, nextStage, laterStage] = base.data.stages;
    const data: CustomProductBoardData = {
      ...base.data,
      items: [
        {
          id: createId('cpi'),
          stageId: nowStage?.id ?? base.data.stages[0].id,
          title: 'Self-serve onboarding & trial checklist',
          description:
            'Guide new solo users from signup to their first live board in under 2 minutes.',
          priority: 'High',
          dueDate: addDaysIsoDate(now, 4),
          tags: ['Retention'],
          impact: 5,
          effort: 2,
          customValues: {},
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('cpi'),
          stageId: nextStage?.id ?? base.data.stages[0].id,
          title: 'Weekly CSV digest & stakeholder export',
          description:
            'Allow PMs to export clean weekly status snapshots for leadership.',
          priority: 'Medium',
          dueDate: addDaysIsoDate(now, 10),
          tags: ['UX'],
          impact: 4,
          effort: 3,
          customValues: {},
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
        {
          id: createId('cpi'),
          stageId: laterStage?.id ?? base.data.stages[0].id,
          title: 'Multi-user team collaboration & shared studios',
          description:
            'Introduce seat management and shared permissions for Company plans.',
          priority: 'Low',
          dueDate: null,
          tags: ['Growth'],
          impact: 5,
          effort: 5,
          customValues: {},
          order: 0,
          createdAt: iso,
          updatedAt: iso,
        },
      ],
    };

    return { ...base, data };
  }

  // discovery_validation
  const base = createEmptyWorkspace(name, 'discovery', now);
  if (base.kind !== 'discovery') return base;

  const data: DiscoveryBoardData = {
    ...base.data,
    items: [
      {
        id: createId('disc'),
        problemOrOpportunity:
          'New users hesitate to set up a board from scratch without seeing a realistic example',
        insightOrEvidence:
          '3 of 5 onboarding interviews mentioned wanting optional starter templates while keeping blank boards as the default.',
        status: 'Validated',
        nextStep: 'Ship opt-in template selector in Create Studio modal.',
        createdAt: iso,
        updatedAt: iso,
      },
      {
        id: createId('disc'),
        problemOrOpportunity:
          'Hypothesis: Adding due-date badges and an Overdue filter will reduce missed sprint deadlines',
        insightOrEvidence:
          'Power users currently encode dates inside ticket titles like "[Dec 10]" because there is no native date field.',
        status: 'Exploring',
        nextStep:
          'Run 5 customer interviews on date badge visibility and CSV export format.',
        createdAt: iso,
        updatedAt: iso,
      },
      {
        id: createId('disc'),
        problemOrOpportunity:
          'User interview script: Weekly status reporting workflow for solo PMs',
        insightOrEvidence:
          'Schedule 20-minute calls with 4 beta users to observe how they export and share weekly progress.',
        status: 'New',
        nextStep: 'Send interview invites and log key friction points here.',
        createdAt: iso,
        updatedAt: iso,
      },
    ],
  };

  return { ...base, data };
}
