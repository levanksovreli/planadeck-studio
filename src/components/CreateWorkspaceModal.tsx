import React, { useEffect, useState } from 'react';
import { Columns3, Compass, Sparkles } from 'lucide-react';
import { BoardKind, TrackType } from '../types/models';
import {
  BOARD_TEMPLATES,
  BoardTemplateId,
  getTemplatesForTrack,
  normalizeTicketKeyPrefix,
  suggestTicketKeyPrefix,
} from '../utils/templates';
import { Modal } from './Modal';

interface CreateWorkspaceModalProps {
  open: boolean;
  initialKind?: BoardKind | null;
  onClose: () => void;
  onCreate: (
    name: string,
    kind: BoardKind,
    templateId: BoardTemplateId,
    ticketKeyPrefix?: string
  ) => void;
}

const TRACK_CARDS: Array<{
  track: TrackType;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    track: 'project_management',
    title: 'Project Management',
    subtitle: 'Kanban boards & Scrum sprints for shipping tasks.',
    icon: Columns3,
  },
  {
    track: 'product_management',
    title: 'Product Management',
    subtitle: 'Product Discovery & roadmaps for validating ideas.',
    icon: Compass,
  },
];

export function CreateWorkspaceModal({
  open,
  initialKind,
  onClose,
  onCreate,
}: CreateWorkspaceModalProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackType>(
    'project_management'
  );
  const [selectedKind, setSelectedKind] = useState<BoardKind>('kanban');
  const [selectedTemplate, setSelectedTemplate] =
    useState<BoardTemplateId>('blank');
  const [name, setName] = useState('');
  const [ticketKey, setTicketKey] = useState('KAN');
  const [ticketKeyEdited, setTicketKeyEdited] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let nextTrack: TrackType = 'project_management';
    let nextKind: BoardKind = 'kanban';
    if (initialKind === 'scrum') {
      nextTrack = 'project_management';
      nextKind = 'scrum';
    } else if (initialKind === 'discovery' || initialKind === 'custom_product') {
      nextTrack = 'product_management';
      nextKind = initialKind;
    }
    setSelectedTrack(nextTrack);
    setSelectedKind(nextKind);
    setSelectedTemplate('blank');
    setName('');
    setTicketKey(nextKind === 'scrum' ? 'SCR' : nextTrack === 'product_management' ? 'PRD' : 'KAN');
    setTicketKeyEdited(false);
    setError('');
  }, [open, initialKind]);

  const trackTemplates = getTemplatesForTrack(selectedTrack);
  const defaultPrefixForState =
    selectedKind === 'scrum'
      ? 'SCR'
      : selectedTrack === 'product_management'
        ? 'PRD'
        : 'KAN';

  const handleTrackSwitch = (track: TrackType) => {
    if (track === selectedTrack) return;
    setSelectedTrack(track);
    const nextKind: BoardKind =
      track === 'project_management' ? 'kanban' : 'discovery';
    setSelectedKind(nextKind);

    const matchingTemplate = BOARD_TEMPLATES.find(
      (t) => t.id === selectedTemplate
    );
    if (matchingTemplate && matchingTemplate.track !== track) {
      setSelectedTemplate('blank');
    }

    if (!ticketKeyEdited) {
      const nextFallback = track === 'product_management' ? 'PRD' : 'KAN';
      setTicketKey(
        name.trim() ? suggestTicketKeyPrefix(name, nextFallback) : nextFallback
      );
    }
  };

  const handleProjectWorkflowChange = (kind: 'kanban' | 'scrum') => {
    setSelectedKind(kind);
    const matchingTemplate = BOARD_TEMPLATES.find(
      (t) => t.id === selectedTemplate
    );
    if (matchingTemplate && matchingTemplate.kind !== kind) {
      setSelectedTemplate('blank');
    }
    if (!ticketKeyEdited && !name.trim()) {
      setTicketKey(kind === 'scrum' ? 'SCR' : 'KAN');
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (error) setError('');
    if (!ticketKeyEdited) {
      setTicketKey(suggestTicketKeyPrefix(value, defaultPrefixForState));
    }
  };

  const handleTemplateSelect = (templateId: BoardTemplateId) => {
    setSelectedTemplate(templateId);
    if (templateId !== 'blank') {
      const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
      if (tpl && tpl.track === selectedTrack) {
        setSelectedKind(tpl.kind);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a board name.');
      return;
    }
    const cleanKey =
      normalizeTicketKeyPrefix(ticketKey) || defaultPrefixForState;
    onCreate(trimmed, selectedKind, selectedTemplate, cleanKey);
    onClose();
  };

  const activeTemplateMeta =
    selectedTemplate === 'blank'
      ? null
      : (BOARD_TEMPLATES.find((t) => t.id === selectedTemplate) ?? null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Board"
      description="Pick a track, name your board, and start building."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* 1. 2-Track Selection */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TRACK_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = selectedTrack === card.track;
              return (
                <button
                  key={card.track}
                  type="button"
                  onClick={() => handleTrackSwitch(card.track)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-slate-200 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50/90 dark:border-slate-200 dark:bg-slate-800/80'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span>{card.title}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {card.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Workflow style toggle revealed only for Project Management */}
          {selectedTrack === 'project_management' && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Workflow style
              </span>
              <div
                role="radiogroup"
                aria-label="Project workflow style"
                className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedKind === 'kanban'}
                  onClick={() => handleProjectWorkflowChange('kanban')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    selectedKind === 'kanban'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Kanban
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedKind === 'scrum'}
                  onClick={() => handleProjectWorkflowChange('scrum')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    selectedKind === 'scrum'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Scrum
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Board Name & Inline Ticket Key */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label
              htmlFor="workspace-name-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Board Name
            </label>
            <input
              id="workspace-name-input"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={
                selectedTrack === 'project_management'
                  ? 'e.g., Website Launch'
                  : 'e.g., Q4 Product Discovery'
              }
              autoFocus
              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                error
                  ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                  : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
              }`}
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="workspace-key-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Ticket Key
            </label>
            <input
              id="workspace-key-input"
              type="text"
              maxLength={4}
              value={ticketKey}
              onChange={(e) => {
                setTicketKeyEdited(true);
                setTicketKey(normalizeTicketKeyPrefix(e.target.value));
              }}
              placeholder="KAN"
              aria-label="Ticket key prefix"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-medium uppercase text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
            />
          </div>
        </div>

        {error && (
          <p
            className="-mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* 3. Optional: Start from a template (Pills filtered strictly by track) */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
            <span>Optional: Start from a template</span>
          </div>

          <div
            role="radiogroup"
            aria-label="Board starter templates"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={selectedTemplate === 'blank'}
              onClick={() => handleTemplateSelect('blank')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                selectedTemplate === 'blank'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white'
              }`}
            >
              Start Blank
            </button>

            {trackTemplates.map((tpl) => {
              const isSelected = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleTemplateSelect(tpl.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>

          {activeTemplateMeta && (
            <p className="truncate rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              Columns: {activeTemplateMeta.columns.join(' → ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Create Board
          </button>
        </div>
      </form>
    </Modal>
  );
}
