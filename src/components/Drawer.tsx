import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-lg',
  children,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] justify-start bg-slate-900/35 backdrop-blur-[1px] dark:bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`drawer-slide-left relative flex h-full w-full ${widthClass} flex-col border-r border-[#DCE2EA] bg-white shadow-2xl dark:border-white/[0.08] dark:bg-slate-900`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/90 bg-[#F8FAFC] px-4 py-3 sm:px-5 dark:border-white/[0.08] dark:bg-slate-900">
          <div className="min-w-0">
            {subtitle && (
              <div className="font-mono text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {subtitle}
              </div>
            )}
            <h2
              id="drawer-title"
              className="mt-0.5 truncate font-display text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-slate-200/60 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 dark:focus-visible:ring-white/25"
          >
            <X className="h-4 w-4 shrink-0" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain bg-white px-4 py-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-5 dark:bg-slate-900">
          {children}
        </div>
      </div>
    </div>
  );
}
