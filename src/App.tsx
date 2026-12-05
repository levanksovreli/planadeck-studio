/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  X,
} from 'lucide-react';
import { supabase, supabaseConfigError } from './lib/supabase';
import { AuthSession } from './types/auth';
import {
  AppState,
  BoardKind,
  CustomProductBoardData,
  DiscoveryBoardData,
  KanbanBoardData,
  PLAN_TIERS,
  PlanTier,
  ScrumBoardData,
  Workspace,
  calculateAdvancePlan,
} from './types/models';
import {
  ACCOUNT_SUSPENDED_MESSAGE,
  AuthActionResult,
  authRepository,
} from './storage/authRepository';
import { REMEMBERED_EMAIL_STORAGE_KEY } from './utils/auth';
import {
  cloudStorageRepository,
  createEmptyAppState,
  createEmptyWorkspace,
} from './storage/repository';
import {
  BoardTemplateId,
  createWorkspaceFromTemplate,
} from './utils/templates';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  generateAllWorkspacesCsv,
  triggerCsvDownload,
} from './utils/csv';
import { getProfileTrialStatus, getTrialStatus } from './utils/trial';
import {
  AuthLandingView,
  PasswordRecoveryView,
} from './components/auth/AuthLandingView';
import {
  LegalPageView,
  resolveLegalRoute,
} from './components/legal/LegalPageView';
import { TopBar } from './components/TopBar';
import { EmptyHomeView } from './components/EmptyHomeView';
import { CreateWorkspaceModal } from './components/CreateWorkspaceModal';
import { UpgradeModal } from './components/UpgradeModal';
import { AccountSettingsModal } from './components/AccountSettingsModal';
import { KanbanBoardView } from './components/kanban/KanbanBoardView';
import { ScrumBoardView } from './components/scrum/ScrumBoardView';
import { DiscoveryBoardView } from './components/discovery/DiscoveryBoardView';
import { CustomProductBoardView } from './components/custom/CustomProductBoardView';

const HOME_SENTINEL = '__home__';

function getActiveBoardStorageKey(userId: string): string {
  return `planadeck_active_board_${userId}`;
}

function getLegacyActiveBoardStorageKey(userId: string): string {
  return `cleardeck_active_board_${userId}`;
}

function readRememberedBoardId(userId: string): string | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    return (
      window.sessionStorage.getItem(getActiveBoardStorageKey(userId)) ??
      window.sessionStorage.getItem(getLegacyActiveBoardStorageKey(userId))
    );
  } catch {
    return null;
  }
}

function writeRememberedBoardId(userId: string, boardId: string | null): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(
      getActiveBoardStorageKey(userId),
      boardId ?? HOME_SENTINEL
    );
  } catch {
    // Ignore storage access errors
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [authLoading, setAuthLoading] = useState(true);
  const [boardsLoading, setBoardsLoading] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [preferredAuthTab, setPreferredAuthTab] = useState<'login' | 'signup'>(
    'login'
  );
  const [state, setState] = useState<AppState>(() => createEmptyAppState());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [presetBoardKind, setPresetBoardKind] = useState<BoardKind | null>(
    null
  );
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeInitialPlan, setUpgradeInitialPlan] = useState<PlanTier>('solo');
  const [accountSettingsModalOpen, setAccountSettingsModalOpen] =
    useState(false);
  const [accountSettingsInitialSection, setAccountSettingsInitialSection] =
    useState<'profile' | 'team'>('profile');
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [quickCreateSignal, setQuickCreateSignal] = useState(0);
  const [dbError, setDbError] = useState<string | null>(supabaseConfigError);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [passwordUpdatedBanner, setPasswordUpdatedBanner] = useState(false);
  const [suspendedMessage, setSuspendedMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const hydratedUserIdRef = useRef<string | null>(null);
  const autoOpenedExpiredRef = useRef<string | null>(null);
  const manualAuthInFlightRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: '/' | '/terms' | '/privacy' | '/refund-policy') => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setPathname(path);
  };

  const legalRoute = resolveLegalRoute(pathname);

  // Restore active Supabase session & profile on mount and keep synced via onAuthStateChange
  useEffect(() => {
    let active = true;

    const applyHydratedUser = async (authUser: User | null) => {
      if (!authUser) {
        if (!active) return;
        hydratedUserIdRef.current = null;
        autoOpenedExpiredRef.current = null;
        setSession(null);
        setState(createEmptyAppState());
        setAuthLoading(false);
        return;
      }

      try {
        const result = await authRepository.hydrateSessionFromUser(authUser);
        if (!active) return;
        if (result.suspended || !result.session) {
          hydratedUserIdRef.current = null;
          autoOpenedExpiredRef.current = null;
          setIsPasswordRecovery(false);
          setSession(null);
          setState(createEmptyAppState());
          setPreferredAuthTab('login');
          if (result.suspended) {
            setSuspendedMessage(ACCOUNT_SUSPENDED_MESSAGE);
          }
          return;
        }
        if (result.dbError) {
          setDbError(result.dbError);
        }
        setSession(result.session);
      } catch (err) {
        console.error('[PlanaDeck Auth] Failed to restore session profile:', err);
        if (active) {
          setDbError(
            err instanceof Error
              ? err.message
              : 'Failed to load profile from Supabase.'
          );
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    };

    authRepository
      .getSession()
      .then((restored) => {
        if (!active) return;
        if (restored?.suspended) {
          setSession(null);
          setState(createEmptyAppState());
          setPreferredAuthTab('login');
          setSuspendedMessage(ACCOUNT_SUSPENDED_MESSAGE);
          return;
        }
        if (restored?.session) {
          if (restored.dbError) {
            setDbError(restored.dbError);
          }
          setSession(restored.session);
        } else {
          setPreferredAuthTab('login');
        }
      })
      .catch((err) => {
        console.error('[PlanaDeck Auth] Initial getSession failed:', err);
        if (active) {
          setDbError(
            err instanceof Error ? err.message : 'Failed to check auth session.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, supaSession) => {
      if (!active) return;

      if (event === 'SIGNED_OUT') {
        hydratedUserIdRef.current = null;
        autoOpenedExpiredRef.current = null;
        setIsPasswordRecovery(false);
        setSession(null);
        setState(createEmptyAppState());
        setAuthLoading(false);
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setAuthLoading(false);
        if (supaSession?.user) {
          window.setTimeout(() => {
            if (active && !manualAuthInFlightRef.current) {
              void applyHydratedUser(supaSession.user);
            }
          }, 0);
        }
        return;
      }

      if (manualAuthInFlightRef.current) {
        return;
      }

      if (
        (event === 'INITIAL_SESSION' ||
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED') &&
        supaSession?.user
      ) {
        // Defer profile query outside GoTrue's internal auth lock callback
        window.setTimeout(() => {
          if (active && !manualAuthInFlightRef.current) {
            void applyHydratedUser(supaSession.user);
          }
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load boards and tickets from Supabase once authenticated
  useEffect(() => {
    const userId = session?.user.id;
    if (!userId) {
      hydratedUserIdRef.current = null;
      return;
    }

    let cancelled = false;
    hydratedUserIdRef.current = null;
    setBoardsLoading(true);

    cloudStorageRepository
      .load(userId)
      .then((workspaces) => {
        if (cancelled) return;
        const remembered = readRememberedBoardId(userId);
        setState((prev) => {
          const unsavedLocal = prev.workspaces.filter(
            (lw) => !workspaces.some((rw) => rw.id === lw.id)
          );
          const mergedWorkspaces = [...workspaces, ...unsavedLocal];

          let nextActiveId: string | null = null;
          if (
            prev.activeWorkspaceId &&
            mergedWorkspaces.some((w) => w.id === prev.activeWorkspaceId)
          ) {
            nextActiveId = prev.activeWorkspaceId;
          } else if (remembered === HOME_SENTINEL) {
            nextActiveId = null;
          } else if (
            remembered &&
            mergedWorkspaces.some((w) => w.id === remembered)
          ) {
            nextActiveId = remembered;
          } else if (mergedWorkspaces.length > 0) {
            nextActiveId = mergedWorkspaces[mergedWorkspaces.length - 1].id;
          }

          return {
            ...prev,
            workspaces: mergedWorkspaces,
            activeWorkspaceId: nextActiveId,
          };
        });
        hydratedUserIdRef.current = userId;
      })
      .catch((err) => {
        console.error('[PlanaDeck Storage] Failed to load boards/tickets:', err);
        if (!cancelled) {
          setDbError(
            err instanceof Error
              ? err.message
              : 'Failed to load boards and tickets from Supabase.'
          );
          hydratedUserIdRef.current = userId;
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBoardsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [session?.user.id]);

  // Remember which board tab is open across page refreshes
  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || hydratedUserIdRef.current !== userId) return;
    writeRememberedBoardId(userId, state.activeWorkspaceId);
  }, [state.activeWorkspaceId, session?.user.id]);

  // Persist workspace & ticket changes to Supabase (`boards` upserted before `tickets`)
  useEffect(() => {
    const userId = session?.user.id;
    if (!userId || hydratedUserIdRef.current !== userId) return;

    cloudStorageRepository.save(userId, state.workspaces).catch((err) => {
      console.error('[PlanaDeck Storage] Save failed:', err);
      setDbError(
        err instanceof Error
          ? err.message
          : 'Failed to save changes to Supabase.'
      );
    });
  }, [state.workspaces, session?.user.id]);

  // Periodically refresh current time so the 168-hour (7-day) trial check stays accurate
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const trialStatus = useMemo(() => {
    if (!session) {
      return getTrialStatus(state.license, nowMs);
    }
    return getProfileTrialStatus(
      {
        trialStartedAt: session.user.trialStartedAt,
        isPaid: session.user.isPaid,
        planTier: session.user.planTier,
        seatLimit: session.user.seatLimit,
        usedSeats: session.user.usedSeats,
      },
      nowMs
    );
  }, [session, state.license, nowMs]);

  // Automatically open the Upgrade Modal when the 168-hour (7-day) free trial has expired
  useEffect(() => {
    if (!session) return;
    if (trialStatus.phase === 'expired') {
      if (autoOpenedExpiredRef.current !== session.user.id) {
        autoOpenedExpiredRef.current = session.user.id;
        setUpgradeModalOpen(true);
      }
    } else {
      autoOpenedExpiredRef.current = null;
    }
  }, [trialStatus.phase, session]);

  const activeWorkspace: Workspace | null = useMemo(
    () =>
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? null,
    [state.workspaces, state.activeWorkspaceId]
  );

  const isLifetimeUnlocked = trialStatus.phase === 'lifetime';
  const isTrialExpired = trialStatus.phase === 'expired';

  // Global productivity keyboard shortcuts (C, /, ?)
  useEffect(() => {
    if (!session || legalRoute || isPasswordRecovery) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.closest('[contenteditable]')
        ) {
          return;
        }
      }

      if (event.key === '?') {
        event.preventDefault();
        setShortcutsModalOpen((prev) => !prev);
        return;
      }

      if (event.key === '/') {
        const searchInput = document.getElementById(
          'board-search-input'
        ) as HTMLInputElement | null;
        if (searchInput) {
          event.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      if (event.key === 'c' || event.key === 'C') {
        if (
          createModalOpen ||
          upgradeModalOpen ||
          accountSettingsModalOpen ||
          shortcutsModalOpen
        ) {
          return;
        }
        event.preventDefault();
        if (isTrialExpired && !isLifetimeUnlocked) {
          setUpgradeModalOpen(true);
          return;
        }
        if (activeWorkspace) {
          setQuickCreateSignal((prev) => prev + 1);
        } else {
          setPresetBoardKind(null);
          setCreateModalOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    session,
    legalRoute,
    isPasswordRecovery,
    activeWorkspace,
    createModalOpen,
    upgradeModalOpen,
    accountSettingsModalOpen,
    shortcutsModalOpen,
    isTrialExpired,
    isLifetimeUnlocked,
  ]);

  const handleSignUp = async (
    input: Parameters<typeof authRepository.signUp>[0]
  ) => {
    manualAuthInFlightRef.current = true;
    try {
      const res = await authRepository.signUp(input);
      if (res.dbError) {
        setDbError(res.dbError);
      }
      return res;
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const handleLogIn = async (
    input: Parameters<typeof authRepository.logIn>[0]
  ) => {
    manualAuthInFlightRef.current = true;
    try {
      const res = await authRepository.logIn(input);
      if (res.dbError) {
        setDbError(res.dbError);
      }
      return res;
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSuspendedMessage(null);
    setSession(nextSession);
    setNowMs(Date.now());
  };

  const handleLogOut = async () => {
    hydratedUserIdRef.current = null;
    autoOpenedExpiredRef.current = null;
    setIsPasswordRecovery(false);
    setSuspendedMessage(null);
    await authRepository.signOut();
    setSession(null);
    setDbError(supabaseConfigError);
    setState(createEmptyAppState());
    setPreferredAuthTab('login');
  };

  const handleRequestPasswordReset = (email: string) =>
    authRepository.requestPasswordReset(email);

  const handleUpdatePassword = (newPassword: string) =>
    authRepository.updateUserPassword(newPassword);

  if (legalRoute && (session || authLoading || isPasswordRecovery)) {
    return <LegalPageView route={legalRoute} onNavigate={navigateTo} />;
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading PlanaDeck Studio...
      </div>
    );
  }

  if (isPasswordRecovery) {
    return (
      <PasswordRecoveryView
        onUpdatePassword={handleUpdatePassword}
        onSuccess={() => {
          setIsPasswordRecovery(false);
          setPasswordUpdatedBanner(true);
        }}
        onCancel={handleLogOut}
      />
    );
  }

  // Gate the entire PlanaDeck Studio workspace behind authentication.
  // Keep AuthLandingView mounted (hidden) when viewing /terms or /privacy
  // so any in-progress registration form inputs are preserved upon return.
  if (!session) {
    return (
      <>
        {legalRoute && (
          <LegalPageView route={legalRoute} onNavigate={navigateTo} />
        )}
        <div
          className={legalRoute ? 'hidden' : undefined}
          aria-hidden={Boolean(legalRoute)}
        >
          {dbError && (
            <div
              role="alert"
              className="border-b border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-900 sm:px-6"
            >
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span className="font-medium">{dbError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDbError(null)}
                  aria-label="Dismiss error"
                  className="inline-flex shrink-0 items-center justify-center rounded p-1 text-rose-700 hover:bg-rose-100"
                >
                  <X className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          )}
          <AuthLandingView
            key={preferredAuthTab}
            defaultTab={preferredAuthTab}
            suspendedMessage={suspendedMessage}
            onClearSuspendedMessage={() => setSuspendedMessage(null)}
            onSignUp={handleSignUp}
            onLogIn={handleLogIn}
            onRequestPasswordReset={handleRequestPasswordReset}
            onAuthenticated={handleAuthenticated}
            onNavigateLegal={navigateTo}
          />
        </div>
      </>
    );
  }

  /**
   * Gate for all mutating operations.
   * When 168-hour (7-day) trial has passed and is_paid is false, opens the $99 Lifetime Upgrade Modal.
   */
  const requireActivePlan = (): boolean => {
    if (isTrialExpired && !isLifetimeUnlocked) {
      setUpgradeModalOpen(true);
      return false;
    }
    return true;
  };

  const handleOpenCreateWorkspace = (presetKind?: BoardKind) => {
    if (!requireActivePlan()) return;
    setPresetBoardKind(presetKind ?? null);
    setCreateModalOpen(true);
  };

  const handleCreateWorkspace = (
    name: string,
    kind: BoardKind,
    templateId: BoardTemplateId = 'blank'
  ) => {
    if (!requireActivePlan()) return;
    const workspace =
      templateId !== 'blank'
        ? createWorkspaceFromTemplate(name, templateId)
        : createEmptyWorkspace(name, kind);
    writeRememberedBoardId(session.user.id, workspace.id);
    setState((prev) => ({
      ...prev,
      workspaces: [...prev.workspaces, workspace],
      activeWorkspaceId: workspace.id,
    }));
  };

  const handleDeleteWorkspace = (id: string) => {
    if (!requireActivePlan()) return;
    setState((prev) => {
      const remaining = prev.workspaces.filter((w) => w.id !== id);
      const nextActive =
        prev.activeWorkspaceId === id
          ? (remaining[0]?.id ?? null)
          : prev.activeWorkspaceId;
      writeRememberedBoardId(session.user.id, nextActive);
      return {
        ...prev,
        workspaces: remaining,
        activeWorkspaceId: nextActive,
      };
    });
  };

  const handleRenameWorkspace = (id: string, name: string) => {
    if (!requireActivePlan()) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === id ? { ...w, name, updatedAt: nowIso } : w
      ),
    }));
  };

  const handleUpdateKanban = (
    workspaceId: string,
    updater: (data: KanbanBoardData) => KanbanBoardData
  ) => {
    if (!requireActivePlan()) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === workspaceId && w.kind === 'kanban'
          ? { ...w, data: updater(w.data), updatedAt: nowIso }
          : w
      ),
    }));
  };

  const handleUpdateScrum = (
    workspaceId: string,
    updater: (data: ScrumBoardData) => ScrumBoardData
  ) => {
    if (!requireActivePlan()) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === workspaceId && w.kind === 'scrum'
          ? { ...w, data: updater(w.data), updatedAt: nowIso }
          : w
      ),
    }));
  };

  const handleUpdateDiscovery = (
    workspaceId: string,
    updater: (data: DiscoveryBoardData) => DiscoveryBoardData
  ) => {
    if (!requireActivePlan()) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === workspaceId && w.kind === 'discovery'
          ? { ...w, data: updater(w.data), updatedAt: nowIso }
          : w
      ),
    }));
  };

  const handleUpdateCustomProduct = (
    workspaceId: string,
    updater: (data: CustomProductBoardData) => CustomProductBoardData
  ) => {
    if (!requireActivePlan()) return;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workspaces: prev.workspaces.map((w) =>
        w.id === workspaceId && w.kind === 'custom_product'
          ? { ...w, data: updater(w.data), updatedAt: nowIso }
          : w
      ),
    }));
  };

  const handleDownloadMyData = () => {
    const csv = generateAllWorkspacesCsv(state.workspaces);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerCsvDownload(`planadeck-studio-export-${dateStamp}.csv`, csv);
    showToast('Workspace CSV export downloaded.');
  };

  const handleUpdateProfileName = async (fullName: string) => {
    const result = await authRepository.updateProfileName(
      session.user.id,
      fullName
    );
    if (result.dbError) {
      setDbError(result.dbError);
    }
    if (result.ok) {
      const updatedFullName =
        result.session?.user.fullName ?? fullName.trim();
      setSession((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                fullName: updatedFullName,
              },
            }
          : prev
      );
    }
    return result;
  };

  const handleResetLocalAndLogOut = async () => {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.removeItem(
          getActiveBoardStorageKey(session.user.id)
        );
      } catch {
        // Ignore storage access errors
      }
    }
    await handleLogOut();
  };

  const handleDeleteAccount = async (): Promise<AuthActionResult> => {
    const result = await authRepository.deleteOwnAccount();
    if (!result.ok) {
      return result;
    }

    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage?.removeItem(
          getActiveBoardStorageKey(session.user.id)
        );
        window.sessionStorage?.removeItem(
          getLegacyActiveBoardStorageKey(session.user.id)
        );
      } catch {
        // Ignore storage access errors
      }
      try {
        window.localStorage?.removeItem(REMEMBERED_EMAIL_STORAGE_KEY);
      } catch {
        // Ignore storage access errors
      }
    }

    setAccountSettingsModalOpen(false);
    setUpgradeModalOpen(false);
    setCreateModalOpen(false);
    setShortcutsModalOpen(false);
    setToastMessage(null);
    navigateTo('/');
    await handleLogOut();
    return { ok: true };
  };

  const openUpgradeModal = (planTier: PlanTier = 'solo') => {
    setUpgradeInitialPlan(planTier);
    setUpgradeModalOpen(true);
  };

  // Placeholder checkout handler wired to the Lifetime Access checkout button
  const handlePlaceholderLifetimeCheckout = async (
    planTier: PlanTier = 'solo',
    advanceExtraBlocks = 1
  ): Promise<string> => {
    const plan = PLAN_TIERS[planTier];
    const advance =
      planTier === 'advance' ? calculateAdvancePlan(advanceExtraBlocks) : null;
    const priceUsd = advance ? advance.priceUsd : plan.priceUsd;
    const userLimit = advance ? advance.includedUsers : plan.includedSeats;

    console.info(
      `[PlanaDeck Checkout Placeholder] Unlock ${plan.name} ($${priceUsd}) requested`,
      {
        userId: session.user.id,
        email: session.user.email,
        planTier,
        userLimit,
      }
    );
    const notice = `Checkout placeholder: Merchant of Record checkout (${plan.name} — $${priceUsd} one-time for ${userLimit === 1 ? '1 user' : `up to ${userLimit} users`}) will open here once connected.`;
    showToast('Checkout placeholder triggered (not yet connected).');
    return notice;
  };

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        user={session.user}
        workspaces={state.workspaces}
        activeWorkspace={activeWorkspace}
        onGoHome={() => {
          writeRememberedBoardId(session.user.id, null);
          setState((prev) => ({ ...prev, activeWorkspaceId: null }));
        }}
        onSelectWorkspace={(id) => {
          writeRememberedBoardId(session.user.id, id);
          setState((prev) => ({ ...prev, activeWorkspaceId: id }));
        }}
        onOpenCreateWorkspace={() => handleOpenCreateWorkspace()}
        onDeleteWorkspace={handleDeleteWorkspace}
        onOpenAccountSettings={() => {
          setAccountSettingsInitialSection('profile');
          setAccountSettingsModalOpen(true);
        }}
        onOpenShortcutsModal={() => setShortcutsModalOpen(true)}
        onLogOut={handleLogOut}
      />

      {/* Password updated success banner */}
      {passwordUpdatedBanner && (
        <div
          role="status"
          className="border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 sm:px-6 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="font-medium">
                Your password has been updated successfully.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPasswordUpdatedBanner(false)}
              aria-label="Dismiss notification"
              className="inline-flex shrink-0 items-center justify-center rounded p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              <X className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* Visible Supabase / RLS / Database Error Banner */}
      {dbError && (
        <div
          role="alert"
          className="border-b border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-900 sm:px-6 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="mx-auto flex max-w-[1440px] items-start justify-between gap-3 sm:items-center">
            <div className="flex min-w-0 items-start gap-2 sm:items-center">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 sm:mt-0 dark:text-rose-400" />
              <span className="break-words font-medium">{dbError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDbError(null)}
              aria-label="Dismiss error"
              className="inline-flex shrink-0 items-center justify-center rounded p-1 text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/50"
            >
              <X className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle low-contrast trial status pill during active 168-hour (7-day) free trial when is_paid is false */}
      {trialStatus.phase === 'active_trial' && (
        <div
          role="status"
          className="mx-auto flex max-w-[1440px] justify-center px-4 pt-3 sm:px-6"
        >
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/70 bg-slate-100/70 px-3 py-1 text-[11px] text-slate-500 dark:border-white/[0.08] dark:bg-slate-900/60 dark:text-slate-400">
            <Clock className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="tabular-nums">
              Trial:{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {trialStatus.remainingTimeLabel}
              </span>{' '}
              left
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => setUpgradeModalOpen(true)}
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-slate-900 hover:decoration-slate-500 dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-white dark:hover:decoration-slate-400"
            >
              Founding lifetime ($49)
            </button>
          </div>
        </div>
      )}

      {/* Read-only notice when 7-day (168-hour) free trial has expired */}
      {isTrialExpired && !isLifetimeUnlocked && (
        <div
          role="status"
          className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 sm:px-6 dark:border-rose-900/60 dark:bg-rose-950/50"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col items-stretch gap-2.5 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:text-rose-200">
            <div className="flex min-w-0 flex-wrap items-start gap-2 sm:items-center">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 sm:mt-0 dark:text-rose-400" />
              <span>
                Your 7-day free trial has ended — read-only mode. Unlock
                Founding Lifetime Access ($49) to continue editing.
              </span>
              <span className="inline-flex items-center gap-2 text-[11px] text-rose-800/90 dark:text-rose-300">
                <a
                  href="/terms"
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    navigateTo('/terms');
                  }}
                  className="underline hover:text-rose-950 dark:hover:text-white"
                >
                  Terms of Service
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    navigateTo('/privacy');
                  }}
                  className="underline hover:text-rose-950 dark:hover:text-white"
                >
                  Privacy Policy
                </a>
              </span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleDownloadMyData}
                className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 font-medium text-rose-900 transition-colors hover:bg-rose-100/60 whitespace-nowrap sm:w-auto sm:py-1 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200 dark:hover:bg-rose-950"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>Download My Data (CSV)</span>
              </button>
              <button
                type="button"
                onClick={() => setUpgradeModalOpen(true)}
                className="inline-flex w-full shrink-0 items-center justify-center rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white transition-colors hover:bg-rose-800 whitespace-nowrap sm:w-auto sm:py-1"
              >
                Unlock ($49)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1">
        <ErrorBoundary
          variant="workspace"
          resetKey={activeWorkspace?.id ?? 'home'}
          onReset={() => {
            writeRememberedBoardId(session.user.id, null);
            setState((prev) => ({ ...prev, activeWorkspaceId: null }));
          }}
        >
        {boardsLoading ? (
          <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Syncing boards...
          </div>
        ) : !activeWorkspace ? (
          <EmptyHomeView
            accountWorkspaceName={session.user.workspaceName}
            workspaces={state.workspaces}
            canEdit={trialStatus.canEdit}
            onOpenCreate={handleOpenCreateWorkspace}
            onSelectWorkspace={(id) => {
              writeRememberedBoardId(session.user.id, id);
              setState((prev) => ({ ...prev, activeWorkspaceId: id }));
            }}
            onDeleteWorkspace={handleDeleteWorkspace}
          />
        ) : activeWorkspace.kind === 'kanban' ? (
          <KanbanBoardView
            workspace={activeWorkspace}
            currentUser={{ id: session.user.id, name: session.user.fullName }}
            canEdit={trialStatus.canEdit}
            quickCreateSignal={quickCreateSignal}
            onRequireEdit={requireActivePlan}
            onUpdateData={(updater) =>
              handleUpdateKanban(activeWorkspace.id, updater)
            }
            onRenameWorkspace={(name) =>
              handleRenameWorkspace(activeWorkspace.id, name)
            }
            onNotify={showToast}
          />
        ) : activeWorkspace.kind === 'scrum' ? (
          <ScrumBoardView
            workspace={activeWorkspace}
            currentUser={{ id: session.user.id, name: session.user.fullName }}
            canEdit={trialStatus.canEdit}
            quickCreateSignal={quickCreateSignal}
            onRequireEdit={requireActivePlan}
            onUpdateData={(updater) =>
              handleUpdateScrum(activeWorkspace.id, updater)
            }
            onRenameWorkspace={(name) =>
              handleRenameWorkspace(activeWorkspace.id, name)
            }
          />
        ) : activeWorkspace.kind === 'discovery' ? (
          <DiscoveryBoardView
            workspace={activeWorkspace}
            currentUser={{ id: session.user.id, name: session.user.fullName }}
            canEdit={trialStatus.canEdit}
            quickCreateSignal={quickCreateSignal}
            onRequireEdit={requireActivePlan}
            onUpdateData={(updater) =>
              handleUpdateDiscovery(activeWorkspace.id, updater)
            }
            onRenameWorkspace={(name) =>
              handleRenameWorkspace(activeWorkspace.id, name)
            }
            onNotify={showToast}
          />
        ) : (
          <CustomProductBoardView
            workspace={activeWorkspace}
            currentUser={{ id: session.user.id, name: session.user.fullName }}
            canEdit={trialStatus.canEdit}
            quickCreateSignal={quickCreateSignal}
            onRequireEdit={requireActivePlan}
            onUpdateData={(updater) =>
              handleUpdateCustomProduct(activeWorkspace.id, updater)
            }
            onRenameWorkspace={(name) =>
              handleRenameWorkspace(activeWorkspace.id, name)
            }
            onNotify={showToast}
          />
        )}
        </ErrorBoundary>
      </div>

      {/* Subtle Authenticated Workspace Footer */}
      <footer className="border-t border-slate-200/80 bg-white/60 dark:border-white/[0.08] dark:bg-slate-950/60">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2.5 text-xs text-slate-500 sm:px-6 dark:text-slate-400">
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-2.5">
            <a
              href="/terms"
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                ) {
                  return;
                }
                e.preventDefault();
                navigateTo('/terms');
              }}
              className="transition-colors hover:text-slate-800 dark:hover:text-slate-200"
            >
              Terms of Service
            </a>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              |
            </span>
            <a
              href="/privacy"
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                ) {
                  return;
                }
                e.preventDefault();
                navigateTo('/privacy');
              }}
              className="transition-colors hover:text-slate-800 dark:hover:text-slate-200"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              |
            </span>
            <a
              href="/refund-policy"
              onClick={(e) => {
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey ||
                  e.button !== 0
                ) {
                  return;
                }
                e.preventDefault();
                navigateTo('/refund-policy');
              }}
              className="transition-colors hover:text-slate-800 dark:hover:text-slate-200"
            >
              Refund Policy
            </a>
          </nav>
          <a
            href="mailto:support@planadeck.studio"
            className="transition-colors hover:text-slate-800 dark:hover:text-slate-200"
          >
            support@planadeck.studio
          </a>
        </div>
      </footer>

      {/* Modals */}
      <CreateWorkspaceModal
        open={createModalOpen}
        initialKind={presetBoardKind}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateWorkspace}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        trialStatus={trialStatus}
        initialPlan={upgradeInitialPlan}
        onUnlockLifetime={handlePlaceholderLifetimeCheckout}
        onDownloadMyData={handleDownloadMyData}
        onNavigateLegal={navigateTo}
      />

      <AccountSettingsModal
        open={accountSettingsModalOpen}
        onClose={() => setAccountSettingsModalOpen(false)}
        user={session.user}
        trialStatus={trialStatus}
        initialSection={accountSettingsInitialSection}
        onUpdateProfileName={handleUpdateProfileName}
        onUpdatePassword={handleUpdatePassword}
        onOpenUpgradeModal={(initialPlan) => openUpgradeModal(initialPlan ?? 'solo')}
        onDownloadMyData={handleDownloadMyData}
        onNavigateLegal={navigateTo}
        onResetLocalAndLogOut={handleResetLocalAndLogOut}
        onDeleteAccount={handleDeleteAccount}
      />

      <KeyboardShortcutsModal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />

      {/* Minimal Auto-Dismissing Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 shadow-sm transition-all duration-150 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-100"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="ml-1 inline-flex shrink-0 items-center justify-center rounded p-0.5 text-slate-400 transition-colors duration-150 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}
