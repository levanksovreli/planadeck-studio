import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  CustomProductItem,
  CustomProductStage,
  Priority,
} from '../../types/models';
import { AssigneeReporterFields } from '../AssigneeReporterFields';
import { ChecklistEditor } from '../ChecklistEditor';
import { Drawer } from '../Drawer';
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  normalizePriority,
} from '../../utils/priority';

interface CustomProductItemModalProps {
  open: boolean;
  item: CustomProductItem | null;
  defaultStageId: string;
  stages: CustomProductStage[];
  availableTags: string[];
  customFields: CustomFieldDefinition[];
  currentUserName: string;
  memberOptions?: string[];
  onClose: () => void;
  onSave: (values: {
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
  }) => void;
  onDelete?: (itemId: string) => void;
}

export function CustomProductItemModal({
  open,
  item,
  defaultStageId,
  stages,
  availableTags,
  customFields,
  currentUserName,
  memberOptions = [],
  onClose,
  onSave,
  onDelete,
}: CustomProductItemModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stageId, setStageId] = useState(defaultStageId);
  const [priority, setPriority] = useState<Priority>(DEFAULT_PRIORITY);
  const [assignee, setAssignee] = useState('');
  const [reporter, setReporter] = useState(currentUserName);
  const [dueDate, setDueDate] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [impact, setImpact] = useState<number>(3);
  const [effort, setEffort] = useState<number>(3);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const sortedStages = [...stages].sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setTitle(item.title);
      setDescription(item.description);
      setStageId(item.stageId);
      setPriority(normalizePriority(item.priority));
      setAssignee(item.assignee ?? '');
      setReporter(item.reporter ?? currentUserName);
      setDueDate(item.dueDate ?? '');
      setSelectedTags(item.tags);
      setChecklist(item.checklist ?? []);
      setImpact(item.impact ?? 3);
      setEffort(item.effort ?? 3);
      setCustomValues({ ...item.customValues });
    } else {
      setTitle('');
      setDescription('');
      setStageId(defaultStageId || sortedStages[0]?.id || '');
      setPriority(DEFAULT_PRIORITY);
      setAssignee('');
      setReporter(currentUserName);
      setDueDate('');
      setSelectedTags([]);
      setChecklist([]);
      setImpact(3);
      setEffort(3);
      setCustomValues({});
    }
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, defaultStageId]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter an item title.');
      return;
    }
    if (!stageId) {
      setError('Please choose a stage.');
      return;
    }
    onSave({
      id: item?.id,
      stageId,
      title: trimmed,
      description: description.trim(),
      priority,
      assignee: assignee.trim(),
      reporter: reporter.trim() || currentUserName,
      dueDate: dueDate || null,
      tags: selectedTags,
      checklist,
      impact,
      effort,
      customValues,
    });
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={item ? item.title : 'New Product Item'}
      subtitle="Custom Product Board"
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="custom-item-title"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Title
          </label>
          <input
            id="custom-item-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Self-serve pricing page experiment"
            autoFocus
            className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-slate-900'
            }`}
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="custom-item-stage"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Stage
            </label>
            <select
              id="custom-item-stage"
              value={stageId}
              onChange={(e) => setStageId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            >
              {sortedStages.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {stage.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="custom-item-priority"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Priority
            </label>
            <select
              id="custom-item-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <AssigneeReporterFields
          assignee={assignee}
          reporter={reporter}
          currentUserName={currentUserName}
          memberOptions={memberOptions}
          onAssigneeChange={setAssignee}
          onReporterChange={setReporter}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="custom-item-due"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Due Date
            </label>
            <input
              id="custom-item-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="custom-item-impact"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Impact (1–5)
            </label>
            <input
              id="custom-item-impact"
              type="number"
              min={1}
              max={5}
              value={impact}
              onChange={(e) =>
                setImpact(Math.min(5, Math.max(1, Number(e.target.value) || 1)))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="custom-item-effort"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Effort (1–5)
            </label>
            <input
              id="custom-item-effort"
              type="number"
              min={1}
              max={5}
              value={effort}
              onChange={(e) =>
                setEffort(Math.min(5, Math.max(1, Number(e.target.value) || 1)))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="custom-item-description"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Description
          </label>
          <textarea
            id="custom-item-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Context, goals, or notes..."
            className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
          />
        </div>

        {/* Tag checkboxes */}
        {availableTags.length > 0 && (
          <div>
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Tags
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {availableTags.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Fields */}
        {customFields.length > 0 && (
          <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Custom Fields
            </div>
            {customFields.map((field) => {
              const val = customValues[field.id] ?? '';
              const inputId = `custom-field-${field.id}`;
              return (
                <div key={field.id}>
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    {field.name}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={inputId}
                      value={val}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                    >
                      <option value="">Select {field.name}...</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={inputId}
                      type={field.type}
                      value={val}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <ChecklistEditor items={checklist} onChange={setChecklist} />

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
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
            >
              {item ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
