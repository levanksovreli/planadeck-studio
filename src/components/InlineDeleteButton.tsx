import React, { useEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';

interface InlineDeleteButtonProps {
  isConfirming: boolean;
  onRequestConfirm: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  ariaLabel?: string;
  title?: string;
  revealOnGroupHover?: boolean;
}

export function InlineDeleteButton({
  isConfirming,
  onRequestConfirm,
  onConfirm,
  onCancel,
  ariaLabel = 'Delete ticket',
  title = 'Delete ticket',
  revealOnGroupHover = false,
}: InlineDeleteButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isConfirming) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onCancel();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      }
    };

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isConfirming, onCancel]);

  if (isConfirming) {
    return (
      <div
        ref={containerRef}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex shrink-0 items-center gap-1.5"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConfirm();
          }}
          className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:bg-rose-600 dark:hover:bg-rose-500"
        >
          Confirm
        </button>
        <button
          type="button"
          aria-label="Cancel delete"
          title="Cancel"
          onClick={(e) => {
            e.stopPropagation();
            onCancel();
          }}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 dark:focus-visible:ring-white/25"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onRequestConfirm();
      }}
      className={`inline-flex ${
        revealOnGroupHover
          ? 'h-6 w-6 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 focus:opacity-100'
          : 'h-7 w-7'
      } shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400`}
    >
      <Trash2 className="h-3.5 w-3.5 shrink-0" />
    </button>
  );
}
