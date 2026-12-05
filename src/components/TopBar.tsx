import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Keyboard,
  LogOut,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import { UserProfile } from '../types/auth';
import { BOARD_LABELS, TRACK_LABELS, Workspace } from '../types/models';
import { getUserInitials } from '../utils/auth';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';

interface TopBarProps {
  user: UserProfile;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onGoHome: () => void;
  onSelectWorkspace: (id: string) => void;
  onOpenCreateWorkspace: () => void;
  onDeleteWorkspace: (id: string) => void;
  onOpenAccountSettings: () => void;
  onOpenShortcutsModal?: () => void;
  onLogOut: () => void;
}

export function TopBar({
  user,
  workspaces,
  activeWorkspace,
  onGoHome,
  onSelectWorkspace,
  onOpenCreateWorkspace,
  onDeleteWorkspace,
  onOpenAccountSettings,
  onOpenShortcutsModal,
  onLogOut,
}: TopBarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(event.target as Node)
      ) {
        setSwitcherOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pmWorkspaces = workspaces.filter(
    (w) => w.track === 'project_management'
  );
  const productWorkspaces = workspaces.filter(
    (w) => w.track === 'product_management'
  );

  const initials = getUserInitials(user.fullName);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs dark:border-white/[0.08] dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        {/* Left: PlanaDeck Studio brand title, subtle workspace label & Board Switcher */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            className="flex min-w-0 max-w-[175px] sm:max-w-[280px] md:max-w-none items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors duration-150 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:hover:text-slate-300 dark:focus-visible:ring-white/25"
          >
            <BrandMark size={24} />
            <span className="truncate font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              PlanaDeck Studio
            </span>
            <span className="hidden md:inline-block truncate max-w-[180px] lg:max-w-[260px] text-xs font-medium text-slate-400 dark:text-slate-500">
              {user.workspaceName}
            </span>
          </button>

          <span
            className="text-slate-300 select-none shrink-0 dark:text-slate-700"
            aria-hidden="true"
          >
            /
          </span>

          {/* Board / Workspace Switcher */}
          <div
            className="relative min-w-0 max-w-[125px] sm:max-w-[220px]"
            ref={switcherRef}
          >
            <button
              type="button"
              onClick={() => {
                setSwitcherOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-expanded={switcherOpen}
              aria-haspopup="menu"
              aria-label="Workspace switcher"
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 sm:text-sm dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:text-white dark:focus-visible:ring-white/25"
            >
              <span className="truncate">
                {activeWorkspace ? activeWorkspace.name : 'Boards'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            </button>

            {switcherOpen && (
              <div
                role="menu"
                className="fixed left-3 right-3 top-[3.75rem] z-40 rounded-xl border border-slate-200/80 bg-white p-2 shadow-sm sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-72 dark:border-white/[0.08] dark:bg-slate-900"
              >
                {workspaces.length === 0 ? (
                  <div className="px-3 py-4 text-center">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      No boards yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Create a Kanban, Scrum, Discovery, or Custom board.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-72 space-y-3 overflow-y-auto py-1">
                    {pmWorkspaces.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                          {TRACK_LABELS.project_management}
                        </div>
                        <div className="space-y-0.5">
                          {pmWorkspaces.map((ws) => (
                            <div
                              key={ws.id}
                              className="group flex items-center justify-between gap-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  onSelectWorkspace(ws.id);
                                  setSwitcherOpen(false);
                                }}
                                className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2.5 py-2 text-left text-sm"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                                    {ws.name}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {BOARD_LABELS[ws.kind]}
                                  </div>
                                </div>
                                {activeWorkspace?.id === ws.id && (
                                  <Check className="h-4 w-4 shrink-0 text-slate-900 dark:text-slate-100" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteWorkspace(ws.id);
                                }}
                                aria-label={`Delete workspace ${ws.name}`}
                                className="mr-1.5 inline-flex shrink-0 items-center justify-center rounded-md p-1.5 text-slate-400 opacity-70 transition-colors hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4 shrink-0" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {productWorkspaces.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                          {TRACK_LABELS.product_management}
                        </div>
                        <div className="space-y-0.5">
                          {productWorkspaces.map((ws) => (
                            <div
                              key={ws.id}
                              className="group flex items-center justify-between gap-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  onSelectWorkspace(ws.id);
                                  setSwitcherOpen(false);
                                }}
                                className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2.5 py-2 text-left text-sm"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                                    {ws.name}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {BOARD_LABELS[ws.kind]}
                                  </div>
                                </div>
                                {activeWorkspace?.id === ws.id && (
                                  <Check className="h-4 w-4 shrink-0 text-slate-900 dark:text-slate-100" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteWorkspace(ws.id);
                                }}
                                aria-label={`Delete workspace ${ws.name}`}
                                className="mr-1.5 inline-flex shrink-0 items-center justify-center rounded-md p-1.5 text-slate-400 opacity-70 transition-colors hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 dark:text-slate-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4 shrink-0" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onOpenCreateWorkspace();
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Create Workspace</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Theme Toggle & Single User Profile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle compact />

          {/* User Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setSwitcherOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label="User profile menu"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white p-1 lg:pr-2.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:text-white dark:focus-visible:ring-white/25"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 font-display text-[11px] font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                {initials}
              </span>
              <span className="hidden lg:inline max-w-[120px] truncate">
                {user.fullName}
              </span>
              <ChevronDown className="hidden lg:inline h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="fixed right-3 top-[3.75rem] z-40 w-[calc(100vw-1.5rem)] max-w-72 rounded-xl border border-slate-200/80 bg-white p-2 shadow-sm sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 dark:border-white/[0.08] dark:bg-slate-900"
              >
                <div className="px-3 py-2.5">
                  <div className="font-display text-sm font-semibold text-slate-900 truncate dark:text-slate-100">
                    {user.fullName}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 truncate dark:text-slate-400">
                    {user.email}
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500 space-y-0.5 dark:border-slate-800 dark:text-slate-400">
                    <div className="truncate">
                      <span className="text-slate-400 dark:text-slate-500">Workspace: </span>
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {user.workspaceName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500">Account: </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {user.accountType === 'company'
                          ? `Company${user.companySize ? ` · ${user.companySize}` : ''}${user.role ? ` · ${user.role}` : ''}`
                          : 'Individual'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-0.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenAccountSettings();
                    }}
                    className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <Settings className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>Account Settings</span>
                  </button>
                  {onOpenShortcutsModal && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenShortcutsModal();
                      }}
                      className="inline-flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Keyboard className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>Keyboard Shortcuts</span>
                      </span>
                      <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                        ?
                      </kbd>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogOut();
                    }}
                    className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <LogOut className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
