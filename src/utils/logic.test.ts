import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KanbanBoardData,
  LicenseState,
  ScrumBoardData,
} from '../types/models';
import {
  getProfileTrialStatus,
  getTrialStatus,
  MS_PER_DAY,
  MS_PER_HOUR,
} from './trial';
import {
  escapeCsvCell,
  generateAllWorkspacesCsv,
  generateKanbanCsv,
} from './csv';
import { computeKanbanAnalytics, computePercentage } from './analytics';
import { backfillMissingReporters } from './people';
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  normalizePriority,
} from './priority';
import {
  addCustomTicketType,
  moveKanbanTicketToColumn,
  reorderKanbanColumns,
} from './kanban';
import {
  completeSprintTransition,
  computeSprintCompletionPreview,
} from './scrum';
import { createEmptyAppState, createEmptyWorkspace } from '../storage/repository';
import {
  createWorkspaceFromTemplate,
  getTemplatesForTrack,
  suggestTicketKeyPrefix,
} from './templates';

test('initial app state starts empty while newly created boards include customizable default structure with zero fake items', () => {
  const state = createEmptyAppState(new Date('2026-12-04T00:00:00.000Z'));
  assert.equal(state.workspaces.length, 0);
  assert.equal(state.activeWorkspaceId, null);
  assert.equal(state.license.isLifetime, false);

  const kanban = createEmptyWorkspace('Q1 Delivery', 'kanban');
  assert.equal(kanban.kind, 'kanban');
  assert.deepEqual(
    kanban.data.columns.map((c) => c.name),
    ['To Do', 'In Progress', 'Review', 'Done']
  );
  assert.equal(kanban.data.tickets.length, 0);

  const scrum = createEmptyWorkspace('Core App', 'scrum');
  assert.equal(scrum.kind, 'scrum');
  assert.equal(scrum.data.items.length, 0);
  assert.equal(scrum.data.sprints.length, 1);
  assert.equal(scrum.data.sprints[0].name, 'Sprint 1');
  assert.equal(scrum.data.sprints[0].status, 'planned');
  assert.deepEqual(scrum.data.statuses, ['To Do', 'In Progress', 'Done']);

  const discovery = createEmptyWorkspace('Onboarding Discovery', 'discovery');
  assert.equal(discovery.kind, 'discovery');
  assert.equal(discovery.data.items.length, 0);
  assert.deepEqual(discovery.data.statuses, [
    'New',
    'Exploring',
    'Validated',
    'Parked',
  ]);

  const custom = createEmptyWorkspace('Launch Readiness', 'custom_product');
  assert.equal(custom.kind, 'custom_product');
  assert.deepEqual(
    custom.data.stages.map((s) => s.name),
    ['Ideas', 'Now', 'Next', 'Later']
  );
  assert.ok(custom.data.tags.length > 0);
  assert.ok(custom.data.customFields.length > 0);
  assert.equal(custom.data.items.length, 0);
});

test('7-day (168-hour) free trial countdown, expiration, and lifetime unlock rules', () => {
  const start = Date.parse('2026-12-01T10:00:00.000Z');
  const baseLicense: LicenseState = {
    trialStartedAt: new Date(start).toISOString(),
    isLifetime: false,
    lifetimeUnlockedAt: null,
    provider: 'local_mvp',
    externalOrderId: null,
    simulatedExpired: false,
  };

  // Immediately after start -> 7 days left
  const day0 = getTrialStatus(baseLicense, start + 1000);
  assert.equal(day0.phase, 'active_trial');
  assert.equal(day0.daysLeft, 7);
  assert.equal(day0.canEdit, true);
  assert.equal(day0.badgeLabel, 'Free Trial: 7 days left');

  // After 6.5 days -> 1 day left
  const day6Half = getTrialStatus(baseLicense, start + 6.5 * MS_PER_DAY);
  assert.equal(day6Half.daysLeft, 1);
  assert.equal(day6Half.badgeLabel, 'Free Trial: 1 day left');
  assert.equal(day6Half.canEdit, true);

  // After 7 days + 1s -> expired
  const expired = getTrialStatus(baseLicense, start + 7 * MS_PER_DAY + 1000);
  assert.equal(expired.phase, 'expired');
  assert.equal(expired.canEdit, false);
  assert.equal(expired.badgeLabel, 'Trial Expired');

  // Simulated expired overrides active window
  const simExpired = getTrialStatus(
    { ...baseLicense, simulatedExpired: true },
    start + 1000
  );
  assert.equal(simExpired.phase, 'expired');
  assert.equal(simExpired.canEdit, false);

  // Lifetime unlock overrides everything
  const lifetime = getTrialStatus(
    {
      ...baseLicense,
      isLifetime: true,
      simulatedExpired: true,
      lifetimeUnlockedAt: new Date(start + 9 * MS_PER_DAY).toISOString(),
    },
    start + 14 * MS_PER_DAY
  );
  assert.equal(lifetime.phase, 'lifetime');
  assert.equal(lifetime.canEdit, true);
  assert.equal(lifetime.badgeLabel, 'Lifetime Pro');

  // Profile-based 168-hour trial checks (trial_started_at + is_paid)
  const active167h = getProfileTrialStatus(
    { trialStartedAt: new Date(start).toISOString(), isPaid: false },
    start + 167 * MS_PER_HOUR
  );
  assert.equal(active167h.phase, 'active_trial');
  assert.equal(active167h.canEdit, true);
  assert.equal(active167h.remainingTimeLabel, '1h 0m');

  const expired168h = getProfileTrialStatus(
    { trialStartedAt: new Date(start).toISOString(), isPaid: false },
    start + 168 * MS_PER_HOUR
  );
  assert.equal(expired168h.phase, 'expired');
  assert.equal(expired168h.canEdit, false);

  const paidAfter168h = getProfileTrialStatus(
    { trialStartedAt: new Date(start).toISOString(), isPaid: true },
    start + 200 * MS_PER_HOUR
  );
  assert.equal(paidAfter168h.phase, 'lifetime');
  assert.equal(paidAfter168h.canEdit, true);
});

test('Kanban CSV export groups by column order and escapes commas and quotes', () => {
  const board: KanbanBoardData = {
    columns: [
      { id: 'c2', name: 'Done', order: 1 },
      { id: 'c1', name: 'To Do', order: 0 },
    ],
    tickets: [
      {
        id: 't2',
        ticketKey: 'KAN-2',
        columnId: 'c2',
        title: 'Ship "MVP", v1',
        description: 'Line 1\nLine 2',
        ticketType: 'Feature',
        priority: 'High',
        dueDate: '2026-12-10',
        notes: '',
        order: 0,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 't1',
        ticketKey: 'KAN-1',
        columnId: 'c1',
        title: 'Write onboarding',
        description: 'Simple text',
        ticketType: 'Task',
        priority: 'Medium',
        notes: '',
        order: 0,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    ticketTypes: ['Task', 'Bug', 'Feature', 'Improvement'],
    nextTicketNumber: 3,
  };

  assert.equal(escapeCsvCell('a,b'), '"a,b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');

  const csv = generateKanbanCsv(board);
  const lines = csv.split('\r\n');
  assert.equal(
    lines[0],
    'Column Order,Column Name,Ticket ID,Title,Type,Priority,Assignee,Reporter,Due Date,Description,Attachments'
  );
  // Column order 1 is 'To Do' (order: 0)
  assert.equal(
    lines[1],
    '1,To Do,KAN-1,Write onboarding,Task,Medium,,,,Simple text,'
  );
  // Column order 2 is 'Done' (order: 1), with escaped quotes/newline
  assert.equal(
    lines.slice(2).join('\r\n'),
    '2,Done,KAN-2,"Ship ""MVP"", v1",Feature,High,,,2026-12-10,"Line 1\nLine 2",'
  );
});

test('Kanban analytics computes counts and percentages by column and ticket type', () => {
  const board: KanbanBoardData = {
    columns: [
      { id: 'c1', name: 'Backlog', order: 0 },
      { id: 'c2', name: 'Done', order: 1 },
    ],
    tickets: [
      {
        id: 't1',
        ticketKey: 'KAN-1',
        columnId: 'c1',
        title: 'One',
        description: '',
        ticketType: 'Task',
        priority: 'Low',
        notes: '',
        order: 0,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 't2',
        ticketKey: 'KAN-2',
        columnId: 'c2',
        title: 'Two',
        description: '',
        ticketType: 'Bug',
        priority: 'High',
        notes: '',
        order: 0,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 't3',
        ticketKey: 'KAN-3',
        columnId: 'c2',
        title: 'Three',
        description: '',
        ticketType: 'Bug',
        priority: 'Medium',
        notes: '',
        order: 1,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 't4',
        ticketKey: 'KAN-4',
        columnId: 'c2',
        title: 'Four',
        description: '',
        ticketType: 'Research',
        priority: 'Low',
        notes: '',
        order: 2,
        createdAt: '',
        updatedAt: '',
      },
    ],
    ticketTypes: ['Task', 'Bug', 'Feature', 'Improvement', 'Research'],
    nextTicketNumber: 5,
  };

  const analytics = computeKanbanAnalytics(board);
  assert.equal(analytics.totalTickets, 4);
  assert.equal(analytics.byColumn[0].count, 1);
  assert.equal(analytics.byColumn[0].percentage, 25);
  assert.equal(analytics.byColumn[1].count, 3);
  assert.equal(analytics.byColumn[1].percentage, 75);

  const bugBucket = analytics.byType.find((b) => b.label === 'Bug');
  assert.equal(bugBucket?.count, 2);
  assert.equal(bugBucket?.percentage, 50);

  const reordered = reorderKanbanColumns(board.columns, 'c2', 'left');
  assert.equal(reordered[0].id, 'c2');
  assert.equal(reordered[0].order, 0);

  const movedTickets = moveKanbanTicketToColumn(board.tickets, 't1', 'c2');
  assert.equal(movedTickets.find((t) => t.id === 't1')?.columnId, 'c2');

  const withType = addCustomTicketType(board, 'Design');
  assert.ok(withType.ticketTypes.includes('Design'));
  // Case-insensitive dedupe
  const deduped = addCustomTicketType(withType, 'design');
  assert.equal(deduped.ticketTypes.length, withType.ticketTypes.length);
});

test('Scrum sprint completion summarizes progress and returns unfinished items to Backlog', () => {
  const board: ScrumBoardData = {
    sprints: [
      {
        id: 'sp1',
        name: 'Sprint 1',
        goal: 'Ship MVP',
        startDate: '2026-12-01',
        endDate: '2026-12-14',
        status: 'active',
        createdAt: '2026-12-01T00:00:00.000Z',
        startedAt: '2026-12-01T00:00:00.000Z',
        completedAt: null,
        summary: null,
      },
    ],
    items: [
      {
        id: 'i1',
        itemKey: 'SCR-1',
        title: 'Build login',
        itemType: 'Story',
        storyPoints: 5,
        priority: 'High',
        notes: '',
        sprintId: 'sp1',
        status: 'Done',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'i2',
        itemKey: 'SCR-2',
        title: 'Add billing webhook',
        itemType: 'Task',
        storyPoints: 8,
        priority: 'High',
        notes: '',
        sprintId: 'sp1',
        status: 'In Progress',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'i3',
        itemKey: 'SCR-3',
        title: 'Backlog item',
        itemType: 'Bug',
        storyPoints: 2,
        priority: 'Low',
        notes: '',
        sprintId: null,
        status: 'To Do',
        createdAt: '',
        updatedAt: '',
      },
    ],
    itemTypes: ['Story', 'Task', 'Bug', 'Improvement'],
    nextItemNumber: 4,
  };

  const preview = computeSprintCompletionPreview('sp1', board.items);
  assert.equal(preview.completedCount, 1);
  assert.equal(preview.completedPoints, 5);
  assert.equal(preview.unfinishedCount, 1);
  assert.equal(preview.unfinishedPoints, 8);

  const completed = completeSprintTransition(
    board,
    'sp1',
    '2026-12-14T12:00:00.000Z'
  );
  const sprint = completed.sprints[0];
  assert.equal(sprint.status, 'completed');
  assert.equal(sprint.summary?.completedPoints, 5);
  assert.equal(sprint.summary?.unfinishedPoints, 8);

  // Done item remains archived on sprint
  const doneItem = completed.items.find((i) => i.id === 'i1');
  assert.equal(doneItem?.sprintId, 'sp1');
  assert.equal(doneItem?.status, 'Done');

  // Unfinished item returned to Backlog with status reset to To Do
  const returnedItem = completed.items.find((i) => i.id === 'i2');
  assert.equal(returnedItem?.sprintId, null);
  assert.equal(returnedItem?.status, 'To Do');
});

test('track-filtered templates configure columns and types only with zero sample tickets', () => {
  const now = new Date('2026-12-05T10:00:00.000Z');

  assert.equal(suggestTicketKeyPrefix('Website Launch'), 'WEB');
  assert.equal(suggestTicketKeyPrefix('Mobile App v1'), 'MAV');
  assert.equal(suggestTicketKeyPrefix('Marketing'), 'MARK');
  assert.equal(suggestTicketKeyPrefix('   ', 'KAN'), 'KAN');

  const swSprint = createWorkspaceFromTemplate(
    'App Launch',
    'pm_software_sprint',
    now,
    'APP'
  );
  assert.equal(swSprint.kind, 'kanban');
  if (swSprint.kind === 'kanban') {
    assert.deepEqual(
      swSprint.data.columns.map((c) => c.name),
      ['Backlog', 'In Progress', 'Review', 'Done']
    );
    assert.equal(swSprint.data.tickets.length, 0);
    assert.equal(swSprint.data.ticketKeyPrefix, 'APP');
  }

  const scrumAgile = createWorkspaceFromTemplate(
    'Feature Sprint',
    'pm_scrum_agile',
    now,
    'FEAT'
  );
  assert.equal(scrumAgile.kind, 'scrum');
  if (scrumAgile.kind === 'scrum') {
    assert.equal(scrumAgile.data.items.length, 0);
    assert.equal(scrumAgile.data.ticketKeyPrefix, 'FEAT');
  }

  const discoveryVal = createWorkspaceFromTemplate(
    'Feature Validation',
    'prod_discovery',
    now
  );
  assert.equal(discoveryVal.kind, 'discovery');
  if (discoveryVal.kind === 'discovery') {
    assert.equal(discoveryVal.data.items.length, 0);
  }

  const projectTemplates = getTemplatesForTrack('project_management');
  assert.ok(projectTemplates.length > 0 && projectTemplates.length <= 4);
  assert.ok(projectTemplates.every((t) => t.track === 'project_management'));

  const productTemplates = getTemplatesForTrack('product_management');
  assert.ok(productTemplates.length > 0 && productTemplates.length <= 4);
  assert.ok(productTemplates.every((t) => t.track === 'product_management'));

  const customRoadmap = createWorkspaceFromTemplate(
    'Product Roadmap',
    'prod_roadmap',
    now
  );
  assert.equal(customRoadmap.kind, 'custom_product');
  if (customRoadmap.kind === 'custom_product') {
    assert.equal(customRoadmap.data.items.length, 0);
    assert.deepEqual(
      customRoadmap.data.stages.map((s) => s.name),
      ['Ideas', 'Now', 'Next', 'Later']
    );
  }
});

test('CSV export includes Attachments summary for Kanban and Scrum items while staying backward-compatible', () => {
  const kanbanBoard: KanbanBoardData = {
    columns: [{ id: 'c1', name: 'To Do', order: 0 }],
    tickets: [
      {
        id: 't1',
        ticketKey: 'KAN-1',
        columnId: 'c1',
        title: 'Spec review',
        description: 'Check attached files',
        ticketType: 'Task',
        priority: 'High',
        notes: '',
        attachments: [
          {
            id: 'a1',
            name: 'wireframe.png',
            size: 2048,
            type: 'image/png',
            dataUrl: 'data:image/png;base64,AAAA',
            createdAt: '2026-12-05T10:00:00.000Z',
          },
          {
            id: 'a2',
            name: 'PRD Doc',
            size: 0,
            type: 'text/uri-list',
            url: 'https://docs.example.com/prd',
            createdAt: '2026-12-05T10:01:00.000Z',
          },
        ],
        order: 0,
        createdAt: '2026-12-05T10:00:00.000Z',
        updatedAt: '2026-12-05T10:00:00.000Z',
      },
      {
        id: 't2',
        ticketKey: 'KAN-2',
        columnId: 'c1',
        title: 'Legacy ticket without attachments',
        description: '',
        ticketType: 'Task',
        priority: 'Low',
        notes: '',
        order: 1,
        createdAt: '2026-12-05T10:00:00.000Z',
        updatedAt: '2026-12-05T10:00:00.000Z',
      },
    ],
    ticketTypes: ['Task'],
    nextTicketNumber: 3,
  };

  const kanbanCsv = generateKanbanCsv(kanbanBoard);
  const kanbanLines = kanbanCsv.split('\r\n');
  assert.equal(
    kanbanLines[1],
    '1,To Do,KAN-1,Spec review,Task,High,,,,Check attached files,wireframe.png; PRD Doc (https://docs.example.com/prd)'
  );
  assert.equal(
    kanbanLines[2],
    '1,To Do,KAN-2,Legacy ticket without attachments,Task,Low,,,,,'
  );

  const scrumWs = createEmptyWorkspace('Sprint Space', 'scrum');
  assert.equal(scrumWs.kind, 'scrum');
  scrumWs.data.items.push({
    id: 's1',
    itemKey: 'SCR-1',
    title: 'API Contract',
    itemType: 'Story',
    storyPoints: 3,
    priority: 'Medium',
    notes: '',
    attachments: [
      {
        id: 'a3',
        name: 'openapi.yaml',
        size: 1024,
        type: 'text/yaml',
        dataUrl: 'data:text/yaml;base64,AAAA',
        createdAt: '2026-12-05T10:00:00.000Z',
      },
    ],
    sprintId: null,
    status: 'To Do',
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  });

  const allCsv = generateAllWorkspacesCsv([scrumWs]);
  const allLines = allCsv.split('\r\n');
  assert.ok(allLines[0].endsWith(',Attachments,Updated At'));
  assert.ok(allLines[1].includes(',openapi.yaml,'));
});

test('priority defaults to Low and normalizes Low, Medium, High, and Critical', () => {
  assert.equal(DEFAULT_PRIORITY, 'Low');
  assert.deepEqual(PRIORITIES, ['Low', 'Medium', 'High', 'Critical']);
  assert.equal(normalizePriority('critical'), 'Critical');
  assert.equal(normalizePriority('HIGH'), 'High');
  assert.equal(normalizePriority('medium'), 'Medium');
  assert.equal(normalizePriority('low'), 'Low');
  assert.equal(normalizePriority(undefined), 'Low');
  assert.equal(normalizePriority(''), 'Low');
  assert.equal(normalizePriority('urgent-legacy'), 'Low');
});

test('analytics math handles zero-ticket boards and ticket deletion cleanup without NaN', () => {
  assert.equal(computePercentage(0, 0), 0);
  assert.equal(computePercentage(2, 0), 0);

  const ws = createEmptyWorkspace('QA Board', 'kanban');
  assert.equal(ws.kind, 'kanban');

  const emptyAnalytics = computeKanbanAnalytics(ws.data);
  assert.equal(emptyAnalytics.totalTickets, 0);
  emptyAnalytics.byColumn.forEach((b) => {
    assert.equal(b.count, 0);
    assert.equal(b.percentage, 0);
    assert.ok(Number.isFinite(b.percentage));
  });

  const colId = ws.data.columns[0].id;
  ws.data.tickets.push({
    id: 't-del-1',
    ticketKey: 'KAN-1',
    columnId: colId,
    title: 'Delete me',
    description: '',
    ticketType: 'Task',
    priority: DEFAULT_PRIORITY,
    notes: '',
    order: 0,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  });
  assert.equal(computeKanbanAnalytics(ws.data).totalTickets, 1);

  ws.data.tickets = ws.data.tickets.filter((t) => t.id !== 't-del-1');
  const afterDelete = computeKanbanAnalytics(ws.data);
  assert.equal(afterDelete.totalTickets, 0);
  assert.equal(afterDelete.byColumn[0].count, 0);
  assert.equal(afterDelete.byColumn[0].percentage, 0);
});

test('backfillMissingReporters defaults missing reporters while preserving manual edits', () => {
  const ws = createEmptyWorkspace('Product Board', 'kanban');
  if (ws.kind !== 'kanban') throw new Error('Expected kanban');
  ws.data.tickets.push(
    {
      id: 't1',
      ticketKey: 'KAN-1',
      columnId: ws.data.columns[0].id,
      title: 'Legacy ticket without reporter',
      description: '',
      ticketType: 'Task',
      priority: 'Low',
      notes: '',
      order: 0,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 't2',
      ticketKey: 'KAN-2',
      columnId: ws.data.columns[0].id,
      title: 'Manually edited reporter ticket',
      description: '',
      ticketType: 'Task',
      priority: 'Medium',
      reporter: 'Jordan Kim',
      notes: '',
      order: 1,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    }
  );

  const [updated] = backfillMissingReporters([ws], 'Alex Rivera');
  assert.equal(updated.kind, 'kanban');
  if (updated.kind === 'kanban') {
    assert.equal(updated.data.tickets[0].reporter, 'Alex Rivera');
    assert.equal(updated.data.tickets[1].reporter, 'Jordan Kim');
  }
});
