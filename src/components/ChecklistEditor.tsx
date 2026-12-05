import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { ChecklistItem } from '../types/models';
import { createId } from '../storage/repository';

interface ChecklistEditorProps {
  items: ChecklistItem[];
  onChange: (next: ChecklistItem[]) => void;
  disabled?: boolean;
}

export function ChecklistEditor({
  items,
  onChange,
  disabled = false,
}: ChecklistEditorProps) {
  const [draft, setDraft] = useState('');

  const completedCount = items.filter((item) => item.done).length;

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed || disabled) return;
    onChange([
      ...items,
      {
        id: createId('chk'),
        text: trimmed,
        done: false,
      },
    ]);
    setDraft('');
  };

  const handleToggle = (id: string) => {
    if (disabled) return;
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const handleRemove = (id: string) => {
    if (disabled) return;
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
          Checklist
        </span>
        {items.length > 0 && (
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {completedCount}/{items.length}
          </span>
        )}
      </div>

      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="group flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-2.5 py-1.5 dark:border-white/[0.06] dark:bg-slate-800/50"
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleToggle(item.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <span
                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    item.done
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  {item.done && <Check className="h-3 w-3" />}
                </span>
                <span
                  className={`truncate text-xs ${
                    item.done
                      ? 'text-slate-400 line-through dark:text-slate-500'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {item.text}
                </span>
              </button>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove checklist item ${item.text}`}
                  className="rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!disabled && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Add a checklist item..."
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}
    </div>
  );
}
