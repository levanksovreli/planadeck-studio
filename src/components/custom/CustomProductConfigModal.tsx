import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CustomFieldDefinition,
  CustomFieldType,
  CustomProductBoardData,
} from '../../types/models';
import { createId } from '../../storage/repository';
import { Modal } from '../Modal';

interface CustomProductConfigModalProps {
  open: boolean;
  board: CustomProductBoardData;
  onClose: () => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onAddField: (field: CustomFieldDefinition) => void;
  onRemoveField: (fieldId: string) => void;
}

export function CustomProductConfigModal({
  open,
  board,
  onClose,
  onAddTag,
  onRemoveTag,
  onAddField,
  onRemoveField,
}: CustomProductConfigModalProps) {
  const [tagInput, setTagInput] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<CustomFieldType>('text');
  const [fieldOptionsRaw, setFieldOptionsRaw] = useState('');
  const [fieldError, setFieldError] = useState('');

  const handleAddTag = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    onAddTag(trimmed);
    setTagInput('');
  };

  const handleAddField = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = fieldName.trim();
    if (!trimmed) {
      setFieldError('Enter a field name.');
      return;
    }
    const options =
      fieldType === 'select'
        ? fieldOptionsRaw
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : [];
    if (fieldType === 'select' && options.length === 0) {
      setFieldError('Enter at least one comma-separated option.');
      return;
    }

    onAddField({
      id: createId('fld'),
      name: trimmed,
      type: fieldType,
      options,
    });
    setFieldName('');
    setFieldType('text');
    setFieldOptionsRaw('');
    setFieldError('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customize Tags & Fields"
      description="Tailor reusable tags and custom fields for items on this product board."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-6">
        {/* Custom Tags */}
        <section>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Custom Tags
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Create tags (e.g., Q1, Growth, Mobile, Pricing) to categorize and
            filter items.
          </p>

          <form onSubmit={handleAddTag} className="mt-3 flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              aria-label="New custom tag"
              placeholder="e.g., Growth, Retention, Core"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Tag</span>
            </button>
          </form>

          {board.tags.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">No tags added yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
              {board.tags.map((tag) => (
                <div
                  key={tag}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate text-slate-800 dark:text-slate-200">{tag}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="inline-flex shrink-0 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Custom Fields */}
        <section className="border-t border-slate-100 dark:border-slate-800 pt-5">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Custom Fields
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Add structured fields (e.g., Owner, Target Quarter, Impact Score,
            Launch Date).
          </p>

          <form onSubmit={handleAddField} className="mt-3 space-y-3" noValidate>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={fieldName}
                onChange={(e) => {
                  setFieldName(e.target.value);
                  if (fieldError) setFieldError('');
                }}
                aria-label="Custom field name"
                placeholder="Field name (e.g., Impact)"
                className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
              />
              <select
                value={fieldType}
                onChange={(e) =>
                  setFieldType(e.target.value as CustomFieldType)
                }
                aria-label="Custom field type"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-900 focus:outline-none"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="select">Dropdown Select</option>
                <option value="date">Date</option>
              </select>
            </div>

            {fieldType === 'select' && (
              <input
                type="text"
                value={fieldOptionsRaw}
                onChange={(e) => {
                  setFieldOptionsRaw(e.target.value);
                  if (fieldError) setFieldError('');
                }}
                aria-label="Dropdown options"
                placeholder="Comma-separated options (e.g., Low, Medium, High)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-slate-900 focus:outline-none"
              />
            )}

            {fieldError && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {fieldError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Custom Field</span>
            </button>
          </form>

          {board.customFields.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
              No custom fields added yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
              {board.customFields.map((field) => (
                <div
                  key={field.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {field.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 break-words">
                      Type: {field.type}
                      {field.type === 'select' &&
                        field.options.length > 0 &&
                        ` (${field.options.join(', ')})`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveField(field.id)}
                    aria-label={`Remove field ${field.name}`}
                    className="inline-flex shrink-0 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
