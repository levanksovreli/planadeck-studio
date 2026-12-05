import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { CustomFieldDefinition, CustomFieldType } from '../types/models';
import { createId } from '../storage/repository';
import { Modal } from './Modal';

interface CustomFieldsModalProps {
  open: boolean;
  fields: CustomFieldDefinition[];
  onClose: () => void;
  onAddField: (field: CustomFieldDefinition) => void;
  onRenameField: (fieldId: string, nextName: string) => void;
  onRemoveField: (fieldId: string) => void;
}

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Select' },
  { value: 'date', label: 'Date' },
  { value: 'checkbox', label: 'Checkbox' },
];

export function CustomFieldsModal({
  open,
  fields,
  onClose,
  onAddField,
  onRenameField,
  onRemoveField,
}: CustomFieldsModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<CustomFieldType>('text');
  const [optionsInput, setOptionsInput] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a field name.');
      return;
    }
    if (fields.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('A custom field with that name already exists.');
      return;
    }
    const parsedOptions =
      type === 'select'
        ? optionsInput
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : [];

    if (type === 'select' && parsedOptions.length === 0) {
      setError('Please enter at least one comma-separated option for Select.');
      return;
    }

    onAddField({
      id: createId('cf'),
      name: trimmed,
      type,
      options: parsedOptions,
    });
    setName('');
    setType('text');
    setOptionsInput('');
    setError('');
  };

  const handleSaveRename = (fieldId: string) => {
    const trimmed = editingName.trim();
    if (
      trimmed &&
      !fields.some(
        (f) => f.id !== fieldId && f.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      onRenameField(fieldId, trimmed);
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Custom Fields"
      description="Add user-defined columns to your list view and ticket details."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-6">
        {/* Existing Custom Fields */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Fields ({fields.length})
          </div>
          {fields.length === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-slate-200 px-4 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No custom fields yet. Add one below.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {fields.map((field) => {
                const isEditing = editingId === field.id;
                return (
                  <li
                    key={field.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveRename(field.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          autoFocus
                          className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          aria-label="Save field name"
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
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {field.name}
                          </div>
                          <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                            {field.type}
                            {field.type === 'select' && field.options.length > 0
                              ? ` · ${field.options.join(', ')}`
                              : ''}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(field.id);
                              setEditingName(field.name);
                            }}
                            aria-label={`Rename field ${field.name}`}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveField(field.id)}
                            aria-label={`Remove field ${field.name}`}
                            className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Add Custom Field Form */}
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
          noValidate
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Add New Field
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cf-new-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Field Name
              </label>
              <input
                id="cf-new-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g., Customer, Estimate, Ready"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label
                htmlFor="cf-new-type"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Field Type
              </label>
              <select
                id="cf-new-type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as CustomFieldType);
                  if (error) setError('');
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {type === 'select' && (
            <div>
              <label
                htmlFor="cf-new-options"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Options (comma-separated)
              </label>
              <input
                id="cf-new-options"
                type="text"
                value={optionsInput}
                onChange={(e) => {
                  setOptionsInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g., Small, Medium, Large"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-600 dark:text-rose-400"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Add Field</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
