import React, { useEffect, useState } from 'react';
import { Columns3, Compass, Layers, ListChecks, Sparkles } from 'lucide-react';
import { BoardKind, TrackType } from '../types/models';
import {
  BOARD_TEMPLATES,
  BoardTemplateId,
  getTemplatesForTrack,
} from '../utils/templates';
import { Modal } from './Modal';

interface CreateWorkspaceModalProps {
  open: boolean;
  initialKind?: BoardKind | null;
  onClose: () => void;
  onCreate: (
    name: string,
    kind: BoardKind,
    templateId: BoardTemplateId
  ) => void;
}

interface BoardOption {
  kind: BoardKind;
  track: TrackType;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BOARD_OPTIONS: BoardOption[] = [
  {
    kind: 'kanban',
    track: 'project_management',
    title: 'Minimal Kanban',
    description:
      'Customizable columns, tickets with types & priorities, list view, simple analytics, and CSV export.',
    icon: Columns3,
  },
  {
    kind: 'scrum',
    track: 'project_management',
    title: 'Scrum Board',
    description:
      'Prioritized backlog with story points, sprint planning, active sprint status board, and completion summary.',
    icon: ListChecks,
  },
  {
    kind: 'discovery',
    track: 'product_management',
    title: 'Discovery',
    description:
      'Organize problems & opportunities, user insights/evidence, validation status, and clear next steps.',
    icon: Compass,
  },
  {
    kind: 'custom_product',
    track: 'product_management',
    title: 'Custom Product Board',
    description:
      'Create your own product workflow with customizable stages, custom tags, and custom fields.',
    icon: Layers,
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
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialKind) {
      const option = BOARD_OPTIONS.find((o) => o.kind === initialKind);
      if (option) {
        setSelectedTrack(option.track);
        setSelectedKind(option.kind);
      }
    } else {
      setSelectedTrack('project_management');
      setSelectedKind('kanban');
    }
    setSelectedTemplate('blank');
    setName('');
    setError('');
  }, [open, initialKind]);

  const trackOptions = BOARD_OPTIONS.filter((o) => o.track === selectedTrack);
  const trackTemplates = getTemplatesForTrack(selectedTrack);

  const handleTrackSwitch = (track: TrackType) => {
    setSelectedTrack(track);
    const first = BOARD_OPTIONS.find((o) => o.track === track);
    if (first) {
      setSelectedKind(first.kind);
    }
    const matchingTemplate = BOARD_TEMPLATES.find(
      (t) => t.id === selectedTemplate
    );
    if (matchingTemplate && matchingTemplate.track !== track) {
      setSelectedTemplate('blank');
    }
  };

  const handleKindSelect = (kind: BoardKind) => {
    setSelectedKind(kind);
    const matchingTemplate = BOARD_TEMPLATES.find(
      (t) => t.id === selectedTemplate
    );
    if (matchingTemplate && matchingTemplate.kind !== kind) {
      setSelectedTemplate('blank');
    }
  };

  const handleTemplateSelect = (templateId: BoardTemplateId) => {
    setSelectedTemplate(templateId);
    if (templateId !== 'blank') {
      const tpl = BOARD_TEMPLATES.find((t) => t.id === templateId);
      if (tpl) {
        setSelectedTrack(tpl.track);
        setSelectedKind(tpl.kind);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a name for your studio.');
      return;
    }
    onCreate(trimmed, selectedKind, selectedTemplate);
    onClose();
  };

  const activeTemplateMeta = BOARD_TEMPLATES.find(
    (t) => t.id === selectedTemplate
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Studio"
      description="Choose a track and board type. New boards start blank by default, or opt into a starter template."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Track Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            1. Choose Track
          </label>
          <div
            className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="tablist"
            aria-label="Studio track"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedTrack === 'project_management'}
              onClick={() => handleTrackSwitch('project_management')}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                selectedTrack === 'project_management'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Project Management
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedTrack === 'product_management'}
              onClick={() => handleTrackSwitch('product_management')}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                selectedTrack === 'product_management'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Product Management
            </button>
          </div>
        </div>

        {/* Board Option Selector (Exactly 2 per track) */}
        <div>
          <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            2. Choose Board Type
          </span>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {trackOptions.map((option) => {
              const Icon = option.icon;
              const isSelected = selectedKind === option.kind;
              return (
                <button
                  key={option.kind}
                  type="button"
                  onClick={() => handleKindSelect(option.kind)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-slate-200 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50/80 dark:border-slate-300 dark:bg-slate-800/80'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {isSelected ? 'Selected' : ''}
                    </span>
                  </div>
                  <div className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {option.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Starter Template Selector */}
        <div>
          <label
            htmlFor="workspace-template-select"
            className="flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>Start with a template (optional)</span>
          </label>
          <select
            id="workspace-template-select"
            value={selectedTemplate}
            onChange={(e) =>
              handleTemplateSelect(e.target.value as BoardTemplateId)
            }
            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
          >
            <option value="blank">Blank board (default — zero sample items)</option>
            {trackTemplates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label}
              </option>
            ))}
          </select>
          {activeTemplateMeta && (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {activeTemplateMeta.description}
            </p>
          )}
        </div>

        {/* Workspace Name */}
        <div>
          <label
            htmlFor="workspace-name-input"
            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            3. Studio Name
          </label>
          <input
            id="workspace-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Website Launch, Mobile App v1, User Research"
            autoFocus
            className={`mt-2 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
            }`}
          />
          {error && (
            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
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
            Create Studio
          </button>
        </div>
      </form>
    </Modal>
  );
}
