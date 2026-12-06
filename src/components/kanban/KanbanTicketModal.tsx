import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ChecklistItem,
  KanbanColumn,
  KanbanTicket,
  Priority,
  TicketAttachment,
} from '../../types/models';
import { AttachmentsSection } from '../AttachmentsSection';
import { ChecklistEditor } from '../ChecklistEditor';
import { Drawer } from '../Drawer';
import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  normalizePriority,
} from '../../utils/priority';

interface KanbanTicketModalProps {
  open: boolean;
  ticket: KanbanTicket | null;
  defaultColumnId: string;
  columns: KanbanColumn[];
  ticketTypes: string[];
  canEdit?: boolean;
  onRequireEdit?: () => boolean;
  onClose: () => void;
  onAddCustomType: (typeName: string) => void;
  onSave: (values: {
    id?: string;
    columnId: string;
    title: string;
    description: string;
    ticketType: string;
    priority: Priority;
    dueDate: string | null;
    notes: string;
    tags: string[];
    checklist: ChecklistItem[];
    attachments: TicketAttachment[];
  }) => void;
  onDelete?: (ticketId: string) => void;
}

export function KanbanTicketModal({
  open,
  ticket,
  defaultColumnId,
  columns,
  ticketTypes,
  canEdit = true,
  onRequireEdit,
  onClose,
  onAddCustomType,
  onSave,
  onDelete,
}: KanbanTicketModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [columnId, setColumnId] = useState(defaultColumnId);
  const [ticketType, setTicketType] = useState(ticketTypes[0] ?? 'Task');
  const [priority, setPriority] = useState<Priority>(DEFAULT_PRIORITY);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [customTypeInput, setCustomTypeInput] = useState('');
  const [showCustomType, setShowCustomType] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (ticket) {
      setTitle(ticket.title);
      setDescription(ticket.description);
      setColumnId(ticket.columnId);
      setTicketType(ticket.ticketType);
      setPriority(normalizePriority(ticket.priority));
      setDueDate(ticket.dueDate ?? '');
      setNotes(ticket.notes);
      setTagsInput((ticket.tags ?? []).join(', '));
      setChecklist(ticket.checklist ?? []);
      setAttachments(ticket.attachments ?? []);
    } else {
      setTitle('');
      setDescription('');
      setColumnId(defaultColumnId || columns[0]?.id || '');
      setTicketType(ticketTypes[0] ?? 'Task');
      setPriority(DEFAULT_PRIORITY);
      setDueDate('');
      setNotes('');
      setTagsInput('');
      setChecklist([]);
      setAttachments([]);
    }
    setCustomTypeInput('');
    setShowCustomType(false);
    setError('');
    // Only re-initialize when the modal opens or switches to a different ticket
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ticket?.id, defaultColumnId]);

  const handleAddType = () => {
    const trimmed = customTypeInput.trim();
    if (!trimmed) return;
    onAddCustomType(trimmed);
    setTicketType(trimmed);
    setCustomTypeInput('');
    setShowCustomType(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (onRequireEdit && !onRequireEdit()) {
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a ticket title.');
      return;
    }
    if (!columnId) {
      setError('Please select a column.');
      return;
    }
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave({
      id: ticket?.id,
      columnId,
      title: trimmedTitle,
      description: description.trim(),
      ticketType,
      priority,
      dueDate: dueDate || null,
      notes: notes.trim(),
      tags: parsedTags,
      checklist,
      attachments,
    });
    onClose();
  };

  const sortedColumns = [...columns].sort((a, b) => a.order - b.order);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={ticket ? ticket.title : 'New Ticket'}
      subtitle={ticket ? ticket.ticketKey : 'Kanban Ticket'}
    >
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="kanban-ticket-title"
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Title
          </label>
          <input
            id="kanban-ticket-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Draft release checklist"
            autoFocus
            className={`mt-1 w-full rounded-lg border bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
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

        <div className="space-y-2.5 rounded-lg border border-slate-200/80 bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="kanban-ticket-column"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Column
              </label>
              <select
                id="kanban-ticket-column"
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
              >
                {sortedColumns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="kanban-ticket-priority"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Priority
              </label>
              <select
                id="kanban-ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="kanban-ticket-type"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Ticket Type
                </label>
                <button
                  type="button"
                  onClick={() => setShowCustomType((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <Plus className="h-3 w-3 shrink-0" />
                  <span>Custom</span>
                </button>
              </div>
              <select
                id="kanban-ticket-type"
                value={ticketType}
                onChange={(e) => setTicketType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
              >
                {ticketTypes.map((typeOption) => (
                  <option key={typeOption} value={typeOption}>
                    {typeOption}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="kanban-ticket-due-date"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Due Date (optional)
                </label>
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="kanban-ticket-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
              />
            </div>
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
              aria-label="New custom ticket type"
              placeholder="e.g., Research, Design, Ops"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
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

        <div>
          <label
            htmlFor="kanban-ticket-description"
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Description
          </label>
          <textarea
            id="kanban-ticket-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What needs to be done?"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
          />
        </div>

        <div>
          <label
            htmlFor="kanban-ticket-tags"
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Tags
          </label>
          <input
            id="kanban-ticket-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., frontend, q4-release (comma-separated)"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
          />
        </div>

        <ChecklistEditor
          items={checklist}
          onChange={setChecklist}
          disabled={!canEdit}
        />

        <div>
          <label
            htmlFor="kanban-ticket-notes"
            className="block text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Notes
          </label>
          <textarea
            id="kanban-ticket-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Links, open questions, or quick context"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20"
          />
        </div>

        <AttachmentsSection
          attachments={attachments}
          onChange={setAttachments}
          canEdit={canEdit}
          onRequireEdit={onRequireEdit}
        />

        <div className="-mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-[#F8FAFC] px-4 py-3 sm:-mx-5 sm:px-5 dark:border-slate-800 dark:bg-slate-900/80">
          <div>
            {ticket && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(ticket.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 whitespace-nowrap dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Delete Ticket</span>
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
              {ticket ? 'Save Changes' : 'Create Ticket'}
            </button>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
