import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ChecklistItem,
  CustomFieldDefinition,
  CustomProductItem,
  CustomProductStage,
  DiscoveryItem,
  KanbanColumn,
  KanbanTicket,
  Priority,
  ScrumItem,
  ScrumSprint,
  TicketAttachment,
  TicketComment,
} from '../types/models';
import { createId } from '../storage/repository';
import { getUserInitials } from '../utils/auth';
import { AttachmentsSection } from './AttachmentsSection';
import { ChecklistEditor } from './ChecklistEditor';

export interface CurrentUserInfo {
  id: string;
  name: string;
}

export type DetailViewPayload =
  | {
      kind: 'kanban';
      item: KanbanTicket;
      columns: KanbanColumn[];
      ticketTypes: string[];
      onUpdate: (next: KanbanTicket) => void;
    }
  | {
      kind: 'scrum';
      item: ScrumItem;
      statuses: string[];
      itemTypes: string[];
      sprints: ScrumSprint[];
      onUpdate: (next: ScrumItem) => void;
    }
  | {
      kind: 'discovery';
      item: DiscoveryItem;
      statuses: string[];
      onUpdate: (next: DiscoveryItem) => void;
    }
  | {
      kind: 'custom_product';
      item: CustomProductItem;
      stages: CustomProductStage[];
      availableTags: string[];
      customFields: CustomFieldDefinition[];
      onUpdate: (next: CustomProductItem) => void;
    };

interface TicketDetailViewProps {
  boardName: string;
  currentUser: CurrentUserInfo;
  canEdit: boolean;
  onRequireEdit?: () => boolean;
  payload: DetailViewPayload;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High'];

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 caret-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:caret-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400 dark:focus:ring-slate-400/20';

function formatCommentTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TicketDetailView({
  boardName,
  currentUser,
  canEdit,
  onRequireEdit,
  payload,
  onDelete,
  onClose,
}: TicketDetailViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentBody, setEditingCommentBody] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Do not close the detail view if a modal/dialog is open above it
      const openDialogs = document.querySelectorAll('[role="dialog"]');
      if (openDialogs.length > 0) return;

      if (editingCommentId) {
        setEditingCommentId(null);
        setEditingCommentBody('');
        return;
      }

      if (confirmDelete) {
        setConfirmDelete(false);
        return;
      }

      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, editingCommentId, confirmDelete]);

  const item = payload.item;
  const nowIso = () => new Date().toISOString();

  const titleValue =
    payload.kind === 'discovery'
      ? payload.item.problemOrOpportunity
      : payload.item.title;

  const descriptionValue =
    payload.kind === 'discovery'
      ? payload.item.insightOrEvidence
      : payload.item.description ?? '';

  const itemKey =
    payload.kind === 'kanban'
      ? payload.item.ticketKey
      : payload.kind === 'scrum'
      ? payload.item.itemKey
      : payload.kind === 'discovery'
      ? 'Discovery'
      : 'Custom Board';

  const priorityValue: Priority = item.priority ?? 'Medium';
  const assigneeValue = item.assignee ?? '';
  const dueDateValue = item.dueDate ?? '';
  const tagsValue = item.tags ?? [];
  const checklistValue = item.checklist ?? [];
  const commentsValue = item.comments ?? [];

  const updateTitle = (nextTitle: string) => {
    if (onRequireEdit && !onRequireEdit()) return;
    const ts = nowIso();
    if (payload.kind === 'kanban') {
      payload.onUpdate({ ...payload.item, title: nextTitle, updatedAt: ts });
    } else if (payload.kind === 'scrum') {
      payload.onUpdate({ ...payload.item, title: nextTitle, updatedAt: ts });
    } else if (payload.kind === 'discovery') {
      payload.onUpdate({
        ...payload.item,
        problemOrOpportunity: nextTitle,
        updatedAt: ts,
      });
    } else {
      payload.onUpdate({ ...payload.item, title: nextTitle, updatedAt: ts });
    }
  };

  const updateDescription = (nextDesc: string) => {
    if (onRequireEdit && !onRequireEdit()) return;
    const ts = nowIso();
    if (payload.kind === 'kanban') {
      payload.onUpdate({
        ...payload.item,
        description: nextDesc,
        updatedAt: ts,
      });
    } else if (payload.kind === 'scrum') {
      payload.onUpdate({
        ...payload.item,
        description: nextDesc,
        updatedAt: ts,
      });
    } else if (payload.kind === 'discovery') {
      payload.onUpdate({
        ...payload.item,
        insightOrEvidence: nextDesc,
        updatedAt: ts,
      });
    } else {
      payload.onUpdate({
        ...payload.item,
        description: nextDesc,
        updatedAt: ts,
      });
    }
  };

  const updateCommonFields = (patch: {
    priority?: Priority;
    assignee?: string;
    dueDate?: string | null;
    tags?: string[];
    checklist?: ChecklistItem[];
    comments?: TicketComment[];
  }) => {
    if (onRequireEdit && !onRequireEdit()) return;
    const ts = nowIso();
    if (payload.kind === 'kanban') {
      payload.onUpdate({ ...payload.item, ...patch, updatedAt: ts });
    } else if (payload.kind === 'scrum') {
      payload.onUpdate({ ...payload.item, ...patch, updatedAt: ts });
    } else if (payload.kind === 'discovery') {
      payload.onUpdate({ ...payload.item, ...patch, updatedAt: ts });
    } else {
      payload.onUpdate({ ...payload.item, ...patch, updatedAt: ts });
    }
  };

  const handleAddTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    if (!tagsValue.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      updateCommonFields({ tags: [...tagsValue, trimmed] });
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    updateCommonFields({ tags: tagsValue.filter((t) => t !== tag) });
  };

  const handlePostComment = () => {
    const trimmed = commentDraft.trim();
    if (!trimmed) return;
    if (onRequireEdit && !onRequireEdit()) return;
    const nextComment: TicketComment = {
      id: createId('cmt'),
      authorId: currentUser.id,
      authorName: currentUser.name,
      body: trimmed,
      createdAt: nowIso(),
    };
    updateCommonFields({ comments: [...commentsValue, nextComment] });
    setCommentDraft('');
  };

  const handleSaveCommentEdit = (commentId: string) => {
    const trimmed = editingCommentBody.trim();
    if (!trimmed) return;
    if (onRequireEdit && !onRequireEdit()) return;
    updateCommonFields({
      comments: commentsValue.map((c) =>
        c.id === commentId ? { ...c, body: trimmed, updatedAt: nowIso() } : c
      ),
    });
    setEditingCommentId(null);
    setEditingCommentBody('');
  };

  const handleDeleteComment = (commentId: string) => {
    if (onRequireEdit && !onRequireEdit()) return;
    updateCommonFields({
      comments: commentsValue.filter((c) => c.id !== commentId),
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Workspace Header */}
      <header className="shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Back to board</span>
            </button>
            <span className="hidden rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block dark:border-slate-800 dark:text-slate-500">
              Esc
            </span>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate font-medium">{boardName}</span>
              <span aria-hidden="true">/</span>
              <span className="shrink-0 font-mono text-slate-700 dark:text-slate-300">
                {itemKey}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {canEdit &&
              (confirmDelete ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 dark:border-rose-900/60 dark:bg-rose-950/50">
                  <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    Delete?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      onClose();
                    }}
                    className="rounded bg-rose-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded px-1.5 py-0.5 text-xs text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              ))}
          </div>
        </div>
      </header>

      {/* Scrollable Two-Column Workspace */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-12">
          {/* Left / Center: Main Content & Discussion */}
          <div className="space-y-7 lg:col-span-8">
            {/* Inline Editable Title */}
            <div>
              <label htmlFor="detail-title-input" className="sr-only">
                Title
              </label>
              <input
                id="detail-title-input"
                type="text"
                disabled={!canEdit}
                value={titleValue}
                onChange={(e) => updateTitle(e.target.value)}
                placeholder="Untitled item..."
                className="w-full rounded-lg border border-transparent bg-transparent px-1 py-1 font-display text-2xl font-bold tracking-tight text-slate-900 caret-slate-900 placeholder:text-slate-400 hover:border-slate-200 focus:border-slate-300 focus:bg-white focus:px-3 focus:outline-none dark:text-white dark:caret-white dark:placeholder:text-slate-500 dark:hover:border-slate-800 dark:focus:border-slate-700 dark:focus:bg-slate-900"
              />
            </div>

            {/* Inline Editable Description / Evidence */}
            <div>
              <label
                htmlFor="detail-description-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {payload.kind === 'discovery'
                  ? 'User Insight / Evidence'
                  : 'Description'}
              </label>
              <textarea
                id="detail-description-input"
                rows={4}
                disabled={!canEdit}
                value={descriptionValue}
                onChange={(e) => updateDescription(e.target.value)}
                placeholder={
                  payload.kind === 'discovery'
                    ? 'Add interview quotes, support evidence, or analytics observations...'
                    : 'Add context, acceptance criteria, or implementation notes...'
                }
                className={`mt-2 ${INPUT_CLASS}`}
              />
            </div>

            {/* Notes for Kanban / Scrum */}
            {(payload.kind === 'kanban' || payload.kind === 'scrum') && (
              <div>
                <label
                  htmlFor="detail-notes-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Notes
                </label>
                <textarea
                  id="detail-notes-input"
                  rows={2}
                  disabled={!canEdit}
                  value={payload.item.notes}
                  onChange={(e) => {
                    if (onRequireEdit && !onRequireEdit()) return;
                    const ts = nowIso();
                    if (payload.kind === 'kanban') {
                      payload.onUpdate({
                        ...payload.item,
                        notes: e.target.value,
                        updatedAt: ts,
                      });
                    } else {
                      payload.onUpdate({
                        ...payload.item,
                        notes: e.target.value,
                        updatedAt: ts,
                      });
                    }
                  }}
                  placeholder="Quick links, open questions, or references..."
                  className={`mt-2 ${INPUT_CLASS}`}
                />
              </div>
            )}

            {/* Interactive Checklist / Subtasks */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
              <ChecklistEditor
                items={checklistValue}
                onChange={(next) => updateCommonFields({ checklist: next })}
                disabled={!canEdit}
              />
            </div>

            {/* Attachments for Kanban / Scrum */}
            {(payload.kind === 'kanban' || payload.kind === 'scrum') && (
              <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
                <AttachmentsSection
                  attachments={payload.item.attachments ?? []}
                  onChange={(next: TicketAttachment[]) => {
                    if (onRequireEdit && !onRequireEdit()) return;
                    const ts = nowIso();
                    if (payload.kind === 'kanban') {
                      payload.onUpdate({
                        ...payload.item,
                        attachments: next,
                        updatedAt: ts,
                      });
                    } else {
                      payload.onUpdate({
                        ...payload.item,
                        attachments: next,
                        updatedAt: ts,
                      });
                    }
                  }}
                  canEdit={canEdit}
                  onRequireEdit={onRequireEdit}
                />
              </div>
            )}

            {/* Comments & Activity Thread */}
            <section
              aria-label="Comments and activity"
              className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <MessageSquare className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <span>Comments &amp; Activity</span>
                </h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                  {commentsValue.length}
                </span>
              </div>

              {commentsValue.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  No comments yet. Start the discussion below.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {commentsValue.map((comment) => {
                    const isOwn = comment.authorId === currentUser.id;
                    const isEditingThis = editingCommentId === comment.id;
                    return (
                      <li
                        key={comment.id}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-white/[0.06] dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                              {getUserInitials(comment.authorName)}
                            </span>
                            <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {comment.authorName}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              {formatCommentTimestamp(comment.createdAt)}
                              {comment.updatedAt ? ' · edited' : ''}
                            </span>
                          </div>
                          {isOwn && canEdit && !isEditingThis && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditingCommentBody(comment.body);
                                }}
                                aria-label="Edit comment"
                                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(comment.id)}
                                aria-label="Delete comment"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditingThis ? (
                          <div className="mt-2.5 space-y-2">
                            <textarea
                              rows={2}
                              value={editingCommentBody}
                              onChange={(e) =>
                                setEditingCommentBody(e.target.value)
                              }
                              autoFocus
                              className={INPUT_CLASS}
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditingCommentBody('');
                                }}
                                className="rounded px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveCommentEdit(comment.id)}
                                className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                              >
                                <Check className="h-3 w-3" />
                                <span>Save</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                            {comment.body}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {canEdit && (
                <div className="mt-4 space-y-2">
                  <textarea
                    rows={2}
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handlePostComment();
                      }
                    }}
                    placeholder="Write a comment... (Cmd/Ctrl + Enter to post)"
                    className={INPUT_CLASS}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      Cmd/Ctrl + Enter to submit
                    </span>
                    <button
                      type="button"
                      disabled={!commentDraft.trim()}
                      onClick={handlePostComment}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Post Comment</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: Structured Metadata Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-6 space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-slate-900">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Properties
              </div>

              {/* Column / Status / Stage */}
              <div>
                <label
                  htmlFor="detail-status-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {payload.kind === 'kanban'
                    ? 'Column'
                    : payload.kind === 'scrum'
                    ? 'Status'
                    : 'Stage'}
                </label>
                {payload.kind === 'kanban' && (
                  <select
                    id="detail-status-select"
                    disabled={!canEdit}
                    value={payload.item.columnId}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        columnId: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    className={`mt-1 ${INPUT_CLASS}`}
                  >
                    {[...payload.columns]
                      .sort((a, b) => a.order - b.order)
                      .map((col) => (
                        <option key={col.id} value={col.id}>
                          {col.name}
                        </option>
                      ))}
                  </select>
                )}
                {payload.kind === 'scrum' && (
                  <select
                    id="detail-status-select"
                    disabled={!canEdit}
                    value={payload.item.status}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        status: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    className={`mt-1 ${INPUT_CLASS}`}
                  >
                    {payload.statuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                )}
                {payload.kind === 'discovery' && (
                  <select
                    id="detail-status-select"
                    disabled={!canEdit}
                    value={payload.item.status}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        status: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    className={`mt-1 ${INPUT_CLASS}`}
                  >
                    {payload.statuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                )}
                {payload.kind === 'custom_product' && (
                  <select
                    id="detail-status-select"
                    disabled={!canEdit}
                    value={payload.item.stageId}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        stageId: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    className={`mt-1 ${INPUT_CLASS}`}
                  >
                    {[...payload.stages]
                      .sort((a, b) => a.order - b.order)
                      .map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {/* Priority */}
              <div>
                <label
                  htmlFor="detail-priority-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Priority
                </label>
                <select
                  id="detail-priority-select"
                  disabled={!canEdit}
                  value={priorityValue}
                  onChange={(e) =>
                    updateCommonFields({ priority: e.target.value as Priority })
                  }
                  className={`mt-1 ${INPUT_CLASS}`}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Collaborator / Assignee */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="detail-assignee-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Collaborator / Assignee
                  </label>
                  {canEdit && assigneeValue !== currentUser.name && (
                    <button
                      type="button"
                      onClick={() =>
                        updateCommonFields({ assignee: currentUser.name })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      <UserPlus className="h-3 w-3" />
                      <span>Assign to me</span>
                    </button>
                  )}
                </div>
                <input
                  id="detail-assignee-input"
                  type="text"
                  disabled={!canEdit}
                  value={assigneeValue}
                  onChange={(e) =>
                    updateCommonFields({ assignee: e.target.value })
                  }
                  placeholder="Unassigned"
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </div>

              {/* Due Date */}
              <div>
                <label
                  htmlFor="detail-duedate-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Due Date
                </label>
                <input
                  id="detail-duedate-input"
                  type="date"
                  disabled={!canEdit}
                  value={dueDateValue}
                  onChange={(e) =>
                    updateCommonFields({ dueDate: e.target.value || null })
                  }
                  className={`mt-1 ${INPUT_CLASS}`}
                />
              </div>

              {/* Tags */}
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tags
                </span>
                {tagsValue.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {tagsValue.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <span>{tag}</span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            aria-label={`Remove tag ${tag}`}
                            className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {canEdit && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Add tag..."
                      className={INPUT_CLASS}
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      disabled={!newTagInput.trim()}
                      aria-label="Add tag"
                      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Track-Specific Fields */}
              {payload.kind === 'kanban' && (
                <div>
                  <label
                    htmlFor="detail-ticket-type"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Ticket Type
                  </label>
                  <select
                    id="detail-ticket-type"
                    disabled={!canEdit}
                    value={payload.item.ticketType}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        ticketType: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    className={`mt-1 ${INPUT_CLASS}`}
                  >
                    {payload.ticketTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {payload.kind === 'scrum' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="detail-scrum-type"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Item Type
                      </label>
                      <select
                        id="detail-scrum-type"
                        disabled={!canEdit}
                        value={payload.item.itemType}
                        onChange={(e) => {
                          if (onRequireEdit && !onRequireEdit()) return;
                          payload.onUpdate({
                            ...payload.item,
                            itemType: e.target.value,
                            updatedAt: nowIso(),
                          });
                        }}
                        className={`mt-1 ${INPUT_CLASS}`}
                      >
                        {payload.itemTypes.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="detail-story-points"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Story Points
                      </label>
                      <input
                        id="detail-story-points"
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={payload.item.storyPoints}
                        onChange={(e) => {
                          if (onRequireEdit && !onRequireEdit()) return;
                          payload.onUpdate({
                            ...payload.item,
                            storyPoints: Math.max(0, Number(e.target.value) || 0),
                            updatedAt: nowIso(),
                          });
                        }}
                        className={`mt-1 ${INPUT_CLASS}`}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="detail-scrum-sprint"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Sprint
                    </label>
                    <select
                      id="detail-scrum-sprint"
                      disabled={!canEdit}
                      value={payload.item.sprintId ?? 'backlog'}
                      onChange={(e) => {
                        if (onRequireEdit && !onRequireEdit()) return;
                        payload.onUpdate({
                          ...payload.item,
                          sprintId:
                            e.target.value === 'backlog' ? null : e.target.value,
                          updatedAt: nowIso(),
                        });
                      }}
                      className={`mt-1 ${INPUT_CLASS}`}
                    >
                      <option value="backlog">Backlog</option>
                      {payload.sprints
                        .filter((s) => s.status !== 'completed')
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}

              {(payload.kind === 'discovery' ||
                payload.kind === 'custom_product') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="detail-impact"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Impact (1–5)
                    </label>
                    <input
                      id="detail-impact"
                      type="number"
                      min={1}
                      max={5}
                      disabled={!canEdit}
                      value={payload.item.impact ?? 3}
                      onChange={(e) => {
                        if (onRequireEdit && !onRequireEdit()) return;
                        const val = Math.min(
                          5,
                          Math.max(1, Number(e.target.value) || 1)
                        );
                        const ts = nowIso();
                        if (payload.kind === 'discovery') {
                          payload.onUpdate({
                            ...payload.item,
                            impact: val,
                            updatedAt: ts,
                          });
                        } else {
                          payload.onUpdate({
                            ...payload.item,
                            impact: val,
                            updatedAt: ts,
                          });
                        }
                      }}
                      className={`mt-1 ${INPUT_CLASS}`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="detail-effort"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Effort (1–5)
                    </label>
                    <input
                      id="detail-effort"
                      type="number"
                      min={1}
                      max={5}
                      disabled={!canEdit}
                      value={payload.item.effort ?? 3}
                      onChange={(e) => {
                        if (onRequireEdit && !onRequireEdit()) return;
                        const val = Math.min(
                          5,
                          Math.max(1, Number(e.target.value) || 1)
                        );
                        const ts = nowIso();
                        if (payload.kind === 'discovery') {
                          payload.onUpdate({
                            ...payload.item,
                            effort: val,
                            updatedAt: ts,
                          });
                        } else {
                          payload.onUpdate({
                            ...payload.item,
                            effort: val,
                            updatedAt: ts,
                          });
                        }
                      }}
                      className={`mt-1 ${INPUT_CLASS}`}
                    />
                  </div>
                </div>
              )}

              {payload.kind === 'discovery' && (
                <div>
                  <label
                    htmlFor="detail-next-step"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Next Step
                  </label>
                  <input
                    id="detail-next-step"
                    type="text"
                    disabled={!canEdit}
                    value={payload.item.nextStep}
                    onChange={(e) => {
                      if (onRequireEdit && !onRequireEdit()) return;
                      payload.onUpdate({
                        ...payload.item,
                        nextStep: e.target.value,
                        updatedAt: nowIso(),
                      });
                    }}
                    placeholder="e.g., Interview 5 trial users"
                    className={`mt-1 ${INPUT_CLASS}`}
                  />
                </div>
              )}

              {payload.kind === 'custom_product' &&
                payload.customFields.length > 0 && (
                  <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Custom Fields
                    </div>
                    {payload.customFields.map((field) => {
                      const val = payload.item.customValues[field.id] ?? '';
                      return (
                        <div key={field.id}>
                          <label
                            htmlFor={`detail-cf-${field.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            {field.name}
                          </label>
                          {field.type === 'select' ? (
                            <select
                              id={`detail-cf-${field.id}`}
                              disabled={!canEdit}
                              value={val}
                              onChange={(e) => {
                                if (onRequireEdit && !onRequireEdit()) return;
                                payload.onUpdate({
                                  ...payload.item,
                                  customValues: {
                                    ...payload.item.customValues,
                                    [field.id]: e.target.value,
                                  },
                                  updatedAt: nowIso(),
                                });
                              }}
                              className={`mt-1 ${INPUT_CLASS}`}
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
                              id={`detail-cf-${field.id}`}
                              type={field.type}
                              disabled={!canEdit}
                              value={val}
                              onChange={(e) => {
                                if (onRequireEdit && !onRequireEdit()) return;
                                payload.onUpdate({
                                  ...payload.item,
                                  customValues: {
                                    ...payload.item.customValues,
                                    [field.id]: e.target.value,
                                  },
                                  updatedAt: nowIso(),
                                });
                              }}
                              className={`mt-1 ${INPUT_CLASS}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
