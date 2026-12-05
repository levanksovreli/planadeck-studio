import React from 'react';
import { CustomFieldDefinition } from '../types/models';

interface CustomFieldCellProps {
  field: CustomFieldDefinition;
  value: string;
  canEdit: boolean;
  onChange: (nextValue: string) => void;
}

export function CustomFieldCell({
  field,
  value,
  canEdit,
  onChange,
}: CustomFieldCellProps) {
  if (field.type === 'checkbox') {
    const checked = value === 'true';
    return (
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          disabled={!canEdit}
          checked={checked}
          onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
          aria-label={field.name}
          className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
        />
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {checked ? 'Yes' : 'No'}
        </span>
      </label>
    );
  }

  if (field.type === 'select') {
    return (
      <select
        disabled={!canEdit}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={field.name}
        className="max-w-[140px] rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-slate-400"
      >
        <option value="">—</option>
        {field.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  return (
    <input
      type={field.type}
      disabled={!canEdit}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="—"
      aria-label={field.name}
      className="w-28 min-w-[96px] rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-700 placeholder:text-slate-300 hover:border-slate-200 focus:border-slate-400 focus:bg-white focus:outline-none dark:text-slate-200 dark:placeholder:text-slate-600 dark:hover:border-slate-700 dark:focus:border-slate-500 dark:focus:bg-slate-800"
    />
  );
}
