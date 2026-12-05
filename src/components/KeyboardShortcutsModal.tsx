import React from 'react';
import { Modal } from './Modal';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'C', description: 'Create a new ticket or item on the active board' },
  { key: '/', description: 'Focus the board search input' },
  { key: '?', description: 'Toggle this keyboard shortcuts cheat-sheet' },
  { key: 'Esc', description: 'Close the active modal or dialog' },
];

export function KeyboardShortcutsModal({
  open,
  onClose,
}: KeyboardShortcutsModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard Shortcuts"
      description="Navigate and create faster without leaving your keyboard."
      maxWidthClass="max-w-md"
    >
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {SHORTCUTS.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
          >
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {item.description}
            </span>
            <kbd className="inline-flex min-w-[2rem] shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs font-medium text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {item.key}
            </kbd>
          </div>
        ))}
      </div>
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Shortcuts are automatically paused while typing in inputs, textareas, or
        select menus.
      </p>
    </Modal>
  );
}
