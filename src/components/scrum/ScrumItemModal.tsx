import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ChecklistItem,
  Priority,
  SCRUM_STATUSES,
  ScrumItem,
  ScrumSprint,
  ScrumStatus,
  TicketAttachment,
} from '../../types/models';
import { AssigneeReporterFields } from '../AssigneeReporterFields';
import { AttachmentsSection } from '../AttachmentsSection';
import { ChecklistEditor } from '../ChecklistEditor';
import { Drawer } from '../Drawer';
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  normalizePriority,
} from '../../utils/priority';

interface ScrumItemModalProps {
  open: boolean;
  item: ScrumItem | null;
  defaultSprintId: string | null;
  sprints: ScrumSprint[];
  itemTypes: string[];
  statuses: string[];
  currentUserName: string;
  memberOptions?: string[];
  canEdit?: boolean;
  onRequireEdit?: () => boolean;
  onClose: () => void;
  onAddCustomType: (typeName: string) => void;
  onSave: (values: {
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
  }) => void;
  onDelete?: (itemId: string) => void;
}

const POINT_PRESETS = [0, 1, 2, 3, 5, 8, 13, 21];

export function ScrumItemModal({
  open,
  item,
  defaultSprintId,
  sprints,
  itemTypes,
  statuses,
  currentUserName,
  memberOptions = [],
  canEdit = true,
  onRequireEdit,
  onClose,
  onAddCustomType,
  onSave,
  onDelete,
}: ScrumItemModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemType, setItemType] = useState(itemTypes[0] ?? 'Story');
  const [storyPoints, setStoryPoints] = useState<string>('3');
  const [priority, setPriority] = useState<Priority>(DEFAULT_PRIORITY);
  const [assignee, setAssignee] = useState('');
  const [reporter, setReporter] = useState(currentUserName);
  const [dueDate, setDueDate] = useState('');
  const [sprintId, setSprintId] = useState<string>('backlog');
  const [status, setStatus] = useState<ScrumStatus>('To Do');
  const [tagsInput, setTagsInput] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [showCustomType, setShowCustomType] = useState(false);
  const [customTypeInput, setCustomTypeInput] = useState('');
  const [error, setError] = useState('');

  const assignableSprints = sprints.filter((s) => s.status !== 'completed');

  useEffect(() => {
    if (!open) return;
    if (item) {
      setTitle(item.title);
      setDescription(item.description ?? '');
      setItemType(item.itemType);
      setStoryPoints(String(item.storyPoints));
      setPriority(normalizePriority(item.priority));
      setAssignee(item.assignee ?? '');
      setReporter(item.reporter ?? currentUserName);
      setDueDate(item.dueDate ?? '');
      setSprintId(item.sprintId ?? 'backlog');
      setStatus(item.status);
      setTagsInput((item.tags ?? []).join(', '));
      setChecklist(item.checklist ?? []);
      setAttachments(item.attachments ?? []);
    } else {
      setTitle('');
      setDescription('');
      setItemType(itemTypes[0] ?? 'Story');
      setStoryPoints('3');
      setPriority(DEFAULT_PRIORITY);
      setAssignee('');
      setReporter(currentUserName);
      setDueDate('');
      setSprintId(defaultSprintId ?? 'backlog');
      setStatus(statuses[0] ?? SCRUM_STATUSES[0]);
      setTagsInput('');
      setChecklist([]);
      setAttachments([]);
    }
    setShowCustomType(false);
    setCustomTypeInput('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, defaultSprintId]);

  const handleAddType = () => {
    const trimmed = customTypeInput.trim();
    if (!trimmed) return;
    onAddCustomType(trimmed);
    setItemType(trimmed);
    setCustomTypeInput('');
    setShowCustomType(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (onRequireEdit && !onRequireEdit()) {
      return;
    }
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a title for this item.');
      return;
    }
    const parsedPoints = Number(storyPoints);
    if (Number.isNaN(parsedPoints) || parsedPoints < 0) {
      setError('Story points must be 0 or greater.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave({
      id: item?.id,
      title: trimmed,
      description: description.trim(),
      itemType,
      storyPoints: parsedPoints,
      priority,
      assignee: assignee.trim(),
      reporter: reporter.trim() || currentUserName,
      dueDate: dueDate || null,
      notes: item?.notes ?? '',
      tags: parsedTags,
      checklist,
      attachments,
      sprintId: sprintId === 'backlog' ? null : sprintId,
      status: sprintId === 'backlog' ? (statuses[0] ?? 'To Do') : status,
    });
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={item ? item.title : 'New Backlog Item'}
      subtitle={item ? item.itemKey : 'Scrum Item'}
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="scrum-item-title"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Title
          </label>
          <input
            id="scrum-item-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Implement onboarding checklist"
            autoFocus
            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
            }`}
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="scrum-item-type"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Type
              </label>
              <button
                type="button"
                onClick={() => setShowCustomType((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Custom</span>
              </button>
            </div>
            <select
              id="scrum-item-type"
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            >
              {itemTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="scrum-item-priority"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Priority
            </label>
            <select
              id="scrum-item-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Starts at Low — raise if urgent or blocking.
            </p>
          </div>
        </div>

        {showCustomType && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customTypeInput}
              onChange={(e) => setCustomTypeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddType();
                }
              }}
              aria-label="New custom item type"
              placeholder="e.g., Spike, Chore"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            />
            <button
              type="button"
              onClick={handleAddType}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Add
            </button>
          </div>
        )}

        {/* Story Points & Due Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="scrum-item-points"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Story Points / Effort
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <input
                id="scrum-item-points"
                type="number"
                min={0}
                step={1}
                value={storyPoints}
                onChange={(e) => setStoryPoints(e.target.value)}
                className="w-16 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
              />
              <div className="flex flex-wrap items-center gap-1">
                {POINT_PRESETS.slice(0, 6).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setStoryPoints(String(pt))}
                    className={`rounded-md border px-2 py-1 font-mono text-xs tabular-nums transition-colors ${
                      storyPoints === String(pt)
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {pt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="scrum-item-due-date"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Due Date (optional)
              </label>
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              id="scrum-item-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </div>
        </div>

        <AssigneeReporterFields
          assignee={assignee}
          reporter={reporter}
          currentUserName={currentUserName}
          memberOptions={memberOptions}
          onAssigneeChange={setAssignee}
          onReporterChange={setReporter}
          disabled={!canEdit}
        />

        {/* Assignment & Status */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="scrum-item-sprint"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Placement
            </label>
            <select
              id="scrum-item-sprint"
              value={sprintId}
              onChange={(e) => setSprintId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
            >
              <option value="backlog">Backlog</option>
              {assignableSprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status === 'active' ? 'Active' : 'Planned'})
                </option>
              ))}
            </select>
          </div>

          {sprintId !== 'backlog' && (
            <div>
              <label
                htmlFor="scrum-item-status"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Sprint Status
              </label>
              <select
                id="scrum-item-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ScrumStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400"
              >
                {(statuses.length > 0 ? statuses : [...SCRUM_STATUSES]).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="scrum-item-description"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Description
          </label>
          <textarea
            id="scrum-item-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="User story context and goal"
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />
        </div>

        <div>
          <label
            htmlFor="scrum-item-tags"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Tags
          </label>
          <input
            id="scrum-item-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., api, sprint-goal (comma-separated)"
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />
        </div>

        <ChecklistEditor
          items={checklist}
          onChange={setChecklist}
          disabled={!canEdit}
        />

        <AttachmentsSection
          attachments={attachments}
          onChange={setAttachments}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
        />

        <div className="-mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-[#F8FAFC] px-4 py-3 sm:-mx-5 sm:px-5 dark:border-slate-800 dark:bg-slate-900/80">
          <div>
            {item && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(item.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 whitespace-nowrap dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Delete Item</span>
              </button>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              {item ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
