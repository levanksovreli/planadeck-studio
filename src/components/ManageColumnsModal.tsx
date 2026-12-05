import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Gauge,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from './Modal';

export interface ManagedColumnItem {
  id: string;
  name: string;
  itemCount: number;
  wipLimit?: number | null;
}

interface ManageColumnsModalProps {
  open: boolean;
  columns: ManagedColumnItem[];
  allowDeleteLast?: boolean;
  onClose: () => void;
  onAddColumn: (name: string) => string | void;
  onRenameColumn: (id: string, nextName: string) => void;
  onMoveColumn: (id: string, dir: 'left' | 'right') => void;
  onUpdateWipLimit: (id: string, limit: number | null) => void;
  onDeleteColumn: (id: string) => void;
}

export function isWipEligibleColumn(name: string): boolean {
  return /^(in\s*progress|review)$/i.test(name.trim());
}

export function ManageColumnsModal({
  open,
  columns,
  allowDeleteLast = false,
  onClose,
  onAddColumn,
  onRenameColumn,
  onMoveColumn,
  onUpdateWipLimit,
  onDeleteColumn,
}: ManageColumnsModalProps) {
  const [newColName, setNewColName] = useState('');
  const [error, setError] = useState('');
  const [wipError, setWipError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  const wipColumns = columns.filter((col) => isWipEligibleColumn(col.name));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newColName.trim();
    if (!trimmed) {
      setError('Please enter a column name.');
      return;
    }
    const maybeErr = onAddColumn(trimmed);
    if (typeof maybeErr === 'string' && maybeErr) {
      setError(maybeErr);
      return;
    }
    setNewColName('');
    setError('');
  };

  const handleSaveRename = (id: string) => {
    const trimmed = editingDraft.trim();
    if (trimmed) {
      onRenameColumn(id, trimmed);
    }
    setEditingId(null);
    setEditingDraft('');
  };

  const handleWipChange = (colId: string, rawValue: string) => {
    const trimmed = rawValue.trim();
    if (trimmed === '' || trimmed === '0') {
      setWipError('');
      onUpdateWipLimit(colId, null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setWipError('WIP limits must be a positive whole number (or 0 / blank to disable).');
      return;
    }
    setWipError('');
    onUpdateWipLimit(colId, parsed);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Board Settings & Columns"
      description="Add, rename, reorder, or remove columns, and configure WIP limits for active work stages."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-6">
        {/* Columns List */}
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Columns ({columns.length})
          </div>
          <p className="mb-2.5 text-xs text-slate-500 dark:text-slate-400">
            Columns flow left to right as work progresses from start to finish.
          </p>
          {columns.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No columns yet. Add your first column below.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {columns.map((col, idx) => {
                const isEditing = editingId === col.id;
                const canDelete = allowDeleteLast || columns.length > 1;
                return (
                  <li
                    key={col.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveRename(col.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          autoFocus
                          className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          aria-label="Save column name"
                          className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                              {col.name}
                            </span>
                            <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                              {col.itemCount}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onMoveColumn(col.id, 'left')}
                            disabled={idx === 0}
                            aria-label={`Move ${col.name} up`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveColumn(col.id, 'right')}
                            disabled={idx === columns.length - 1}
                            aria-label={`Move ${col.name} down`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(col.id);
                              setEditingDraft(col.name);
                            }}
                            aria-label={`Rename ${col.name}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteColumn(col.id)}
                              aria-label={`Delete ${col.name}`}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Add Column Form */}
          <form onSubmit={handleAdd} className="mt-3 space-y-2" noValidate>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newColName}
                onChange={(e) => {
                  setNewColName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="New column name..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add column</span>
              </button>
            </div>
            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                {error}
              </p>
            )}
          </form>
        </div>

        {/* Dedicated WIP Limits Section (In Progress & Review only) */}
        <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Gauge className="h-3.5 w-3.5" />
            <span>WIP Limits</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cap active work in{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              In Progress
            </span>{' '}
            and{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Review
            </span>{' '}
            to prevent bottlenecks and keep tasks moving to Done (blank or 0 to
            disable).
          </p>

          {wipColumns.length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Add an &ldquo;In Progress&rdquo; or &ldquo;Review&rdquo; column to
              configure WIP limits.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {wipColumns.map((col) => (
                <div
                  key={col.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <label
                    htmlFor={`board-wip-${col.id}`}
                    className="min-w-0 truncate text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    {col.name}
                  </label>
                  <input
                    id={`board-wip-${col.id}`}
                    type="number"
                    min={0}
                    step={1}
                    value={col.wipLimit ?? ''}
                    onChange={(e) => handleWipChange(col.id, e.target.value)}
                    placeholder="Off"
                    className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-center font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>
              ))}
            </div>
          )}
          {wipError && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              {wipError}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
