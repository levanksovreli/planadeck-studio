import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  ChecklistItem,
  DISCOVERY_STATUSES,
  DiscoveryItem,
  DiscoveryStatus,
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

interface DiscoveryItemModalProps {
  open: boolean;
  item: DiscoveryItem | null;
  statuses: string[];
  defaultStatus?: string;
  currentUserName: string;
  memberOptions?: string[];
  onClose: () => void;
  onSave: (values: {
    id?: string;
    problemOrOpportunity: string;
    insightOrEvidence: string;
    status: DiscoveryStatus;
    nextStep: string;
    priority: Priority;
    assignee: string;
    reporter: string;
    tags: string[];
    checklist: ChecklistItem[];
    impact: number;
    effort: number;
  }) => void;
  onDelete?: (itemId: string) => void;
}

export function DiscoveryItemModal({
  open,
  item,
  statuses,
  defaultStatus,
  currentUserName,
  memberOptions = [],
  onClose,
  onSave,
  onDelete,
}: DiscoveryItemModalProps) {
  const availableStatuses =
    statuses.length > 0 ? statuses : [...DISCOVERY_STATUSES];

  const [problemOrOpportunity, setProblemOrOpportunity] = useState('');
  const [insightOrEvidence, setInsightOrEvidence] = useState('');
  const [status, setStatus] = useState<DiscoveryStatus>(
    defaultStatus || availableStatuses[0] || 'New'
  );
  const [nextStep, setNextStep] = useState('');
  const [priority, setPriority] = useState<Priority>(DEFAULT_PRIORITY);
  const [assignee, setAssignee] = useState('');
  const [reporter, setReporter] = useState(currentUserName);
  const [tagsInput, setTagsInput] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [impact, setImpact] = useState<number>(3);
  const [effort, setEffort] = useState<number>(3);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (item) {
      setProblemOrOpportunity(item.problemOrOpportunity);
      setInsightOrEvidence(item.insightOrEvidence);
      setStatus(item.status);
      setNextStep(item.nextStep);
      setPriority(normalizePriority(item.priority));
      setAssignee(item.assignee ?? '');
      setReporter(item.reporter ?? currentUserName);
      setTagsInput((item.tags ?? []).join(', '));
      setChecklist(item.checklist ?? []);
      setImpact(item.impact ?? 3);
      setEffort(item.effort ?? 3);
    } else {
      setProblemOrOpportunity('');
      setInsightOrEvidence('');
      setStatus(defaultStatus || availableStatuses[0] || 'New');
      setNextStep('');
      setPriority(DEFAULT_PRIORITY);
      setAssignee('');
      setReporter(currentUserName);
      setTagsInput('');
      setChecklist([]);
      setImpact(3);
      setEffort(3);
    }
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, defaultStatus]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedProblem = problemOrOpportunity.trim();
    if (!trimmedProblem) {
      setError('Please describe the problem or opportunity.');
      return;
    }
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave({
      id: item?.id,
      problemOrOpportunity: trimmedProblem,
      insightOrEvidence: insightOrEvidence.trim(),
      status,
      nextStep: nextStep.trim(),
      priority,
      assignee: assignee.trim(),
      reporter: reporter.trim() || currentUserName,
      tags: parsedTags,
      checklist,
      impact,
      effort,
    });
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={item ? item.problemOrOpportunity : 'New Discovery Item'}
      subtitle="Discovery"
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="discovery-problem"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Problem / Opportunity
          </label>
          <input
            id="discovery-problem"
            type="text"
            value={problemOrOpportunity}
            onChange={(e) => {
              setProblemOrOpportunity(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., New users drop off during onboarding setup"
            autoFocus
            className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-slate-900'
            }`}
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="discovery-insight"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            User Insight / Evidence
          </label>
          <textarea
            id="discovery-insight"
            rows={3}
            value={insightOrEvidence}
            onChange={(e) => setInsightOrEvidence(e.target.value)}
            placeholder="Interview quotes, support tickets, analytics observations..."
            className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="discovery-status"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Stage
            </label>
            <select
              id="discovery-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as DiscoveryStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
            >
              {availableStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="discovery-priority"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Priority
            </label>
            <select
              id="discovery-priority"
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="discovery-impact"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Impact (1–5)
            </label>
            <input
              id="discovery-impact"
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
              htmlFor="discovery-effort"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Effort (1–5)
            </label>
            <input
              id="discovery-effort"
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
            htmlFor="discovery-next-step"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Next Step
          </label>
          <input
            id="discovery-next-step"
            type="text"
            value={nextStep}
            onChange={(e) => setNextStep(e.target.value)}
            placeholder="e.g., Interview 5 trial users"
            className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="discovery-tags"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Tags
          </label>
          <input
            id="discovery-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., onboarding, retention (comma-separated)"
            className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
          />
        </div>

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
              {item ? 'Save Changes' : 'Add Discovery Item'}
            </button>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
