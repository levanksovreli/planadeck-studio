import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AuthActionResult } from '../storage/authRepository';
import { UserProfile } from '../types/auth';
import { PlanTier } from '../types/models';
import { validateNewPassword } from '../utils/auth';
import { TrialStatusInfo } from '../utils/trial';
import { Modal } from './Modal';

type SettingsTab = 'profile' | 'team' | 'billing' | 'data';

interface AccountSettingsModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  trialStatus: TrialStatusInfo;
  initialSection?: SettingsTab;
  onUpdateProfileName: (fullName: string) => Promise<AuthActionResult>;
  onUpdatePassword: (newPassword: string) => Promise<AuthActionResult>;
  onOpenUpgradeModal: (initialPlan?: PlanTier) => void;
  onDownloadMyData: () => void;
  onNavigateLegal: (path: '/terms' | '/privacy' | '/refund-policy') => void;
  onResetLocalAndLogOut: () => Promise<void> | void;
  onDeleteAccount: () => Promise<AuthActionResult>;
}

const SUPPORT_EMAIL = 'support@planadeck.studio';

const TABS: {
  id: SettingsTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'profile', label: 'Profile & Security', icon: User },
  { id: 'team', label: 'Team & Seats', icon: Users },
  { id: 'billing', label: 'Plan & Billing', icon: ShieldCheck },
  { id: 'data', label: 'Data & Legal', icon: Download },
];

export function AccountSettingsModal({
  open,
  onClose,
  user,
  trialStatus,
  initialSection = 'profile',
  onUpdateProfileName,
  onUpdatePassword,
  onOpenUpgradeModal,
  onDownloadMyData,
  onNavigateLegal,
  onResetLocalAndLogOut,
  onDeleteAccount,
}: AccountSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialSection);

  // Profile state
  const [fullName, setFullName] = useState(user.fullName);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Security / Password state (collapsed by default)
  const [securityExpanded, setSecurityExpanded] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>(
    {}
  );
  const [passwordFormError, setPasswordFormError] = useState<string | null>(
    null
  );
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Team & Collaborators invite state (collapsed by default)
  const [teamInviteExpanded, setTeamInviteExpanded] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  // Support copy & reset confirmation state
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedAccountId, setCopiedAccountId] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Delete account confirmation modal state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialSection);
      setFullName(user.fullName);
      setProfileError(null);
      setProfileSuccess(null);
      setSecurityExpanded(false);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordErrors({});
      setPasswordFormError(null);
      setPasswordSuccess(null);
      setTeamInviteExpanded(false);
      setInviteEmail('');
      setInviteNotice(null);
      setCopiedEmail(false);
      setCopiedAccountId(false);
      setConfirmResetOpen(false);
      setDeleteConfirmOpen(false);
      setDeleteConfirmText('');
      setDeletingAccount(false);
      setDeleteError(null);
    }
  }, [open, user.fullName, initialSection]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmed = fullName.trim();
    if (!trimmed) {
      setProfileError('Please enter your full name.');
      return;
    }

    setProfileSaving(true);
    try {
      const result = await onUpdateProfileName(trimmed);
      if (!result.ok) {
        setProfileError(
          result.fieldErrors?.fullName ||
            result.formError ||
            'Unable to update display name.'
        );
        return;
      }
      setProfileSuccess('Display name updated.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordFormError(null);
    setPasswordSuccess(null);

    const validation = validateNewPassword(newPassword, confirmPassword);
    if (!validation.valid) {
      setPasswordErrors(validation.errors);
      return;
    }

    setPasswordSaving(true);
    try {
      const result = await onUpdatePassword(newPassword);
      if (!result.ok) {
        if (result.fieldErrors) {
          setPasswordErrors(result.fieldErrors);
        }
        if (result.formError) {
          setPasswordFormError(result.formError);
        }
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Password updated successfully.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const formattedAccountId = `PLN-${user.id.slice(0, 8).toUpperCase()}`;

  const handleCopyAccountId = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(formattedAccountId);
        setCopiedAccountId(true);
        window.setTimeout(() => setCopiedAccountId(false), 2000);
      }
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const handleCopySupportEmail = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2000);
      }
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const handleLegalClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: '/terms' | '/privacy' | '/refund-policy'
  ) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onClose();
    onNavigateLegal(path);
  };

  const isLifetime = trialStatus.phase === 'lifetime';
  const isExpired = trialStatus.phase === 'expired';
  const nameUnchanged = fullName.trim() === user.fullName.trim();
  const isAtSeatLimit = trialStatus.usedSeats >= trialStatus.seatLimit;

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAtSeatLimit) return;
    const trimmed = inviteEmail.trim();
    if (!trimmed) return;
    setInviteNotice(
      `Team invites are launching soon — ${trimmed} will be eligible once shared workspaces roll out (${trialStatus.seatLimit - trialStatus.usedSeats} collaborator ${trialStatus.seatLimit - trialStatus.usedSeats === 1 ? 'spot' : 'spots'} available).`
    );
    setInviteEmail('');
  };

  const handleOpenDeleteModal = () => {
    setDeleteConfirmText('');
    setDeleteError(null);
    setDeleteConfirmOpen(true);
  };

  const handleCloseDeleteModal = () => {
    if (deletingAccount) return;
    setDeleteConfirmOpen(false);
    setDeleteConfirmText('');
    setDeleteError(null);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText !== 'DELETE' || deletingAccount) return;
    setDeleteError(null);
    setDeletingAccount(true);
    try {
      const result = await onDeleteAccount();
      if (!result.ok) {
        setDeleteError(
          result.formError || 'Unable to delete account. Please try again.'
        );
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Unable to delete account. Please try again.'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <>
    <Modal
      open={open}
      onClose={() => {
        if (!deleteConfirmOpen) onClose();
      }}
      title="Account & Settings"
      description="Manage your profile, collaborators, plan status, and workspace data."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Account settings sections"
          className="flex flex-wrap gap-1 border-b border-slate-200 pb-2.5 dark:border-slate-800"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Profile & Security Tab */}
        {activeTab === 'profile' && (
          <div role="tabpanel" className="space-y-4">
            <form
              onSubmit={handleProfileSubmit}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div>
                <label
                  htmlFor="account-full-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Full Name / Display Name
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="account-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setProfileError(null);
                      setProfileSuccess(null);
                    }}
                    placeholder="Your full name"
                    className="w-full flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={profileSaving || !fullName.trim() || nameUnchanged}
                    className="inline-flex shrink-0 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                  >
                    {profileSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
                {profileError && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {profileError}
                  </p>
                )}
                {profileSuccess && (
                  <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                    {profileSuccess}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="account-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Email Address
                </label>
                <input
                  id="account-email"
                  type="email"
                  value={user.email}
                  readOnly
                  className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="account-id"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Account ID
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="account-id"
                    type="text"
                    value={formattedAccountId}
                    readOnly
                    className="w-full flex-1 cursor-default rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={handleCopyAccountId}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    {copiedAccountId ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Share this Account ID if you ever contact support.
                </p>
              </div>
            </form>

            {/* Collapsible Security / Password Panel */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40">
              <button
                type="button"
                aria-expanded={securityExpanded}
                onClick={() => setSecurityExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Password &amp; Security
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Update your account password
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>{securityExpanded ? 'Hide' : 'Change'}</span>
                  {securityExpanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  )}
                </span>
              </button>

              {securityExpanded && (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="space-y-3 border-t border-slate-200/80 p-4 dark:border-slate-700/80"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="account-new-password"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        New Password
                      </label>
                      <input
                        id="account-new-password"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setPasswordErrors((prev) => ({
                            ...prev,
                            password: '',
                          }));
                          setPasswordFormError(null);
                          setPasswordSuccess(null);
                        }}
                        placeholder="At least 6 characters"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-500"
                      />
                      {passwordErrors.password && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {passwordErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="account-confirm-password"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Confirm Password
                      </label>
                      <input
                        id="account-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setPasswordErrors((prev) => ({
                            ...prev,
                            confirmPassword: '',
                          }));
                          setPasswordFormError(null);
                          setPasswordSuccess(null);
                        }}
                        placeholder="Repeat new password"
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-500"
                      />
                      {passwordErrors.confirmPassword && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {passwordErrors.confirmPassword}
                        </p>
                      )}
                    </div>
                  </div>

                  {passwordFormError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {passwordFormError}
                    </p>
                  )}
                  {passwordSuccess && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      {passwordSuccess}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={
                        passwordSaving || (!newPassword && !confirmPassword)
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      {passwordSaving ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Team & Seats Tab (Compact by default; invite/upgrade revealed on click) */}
        {activeTab === 'team' && (
          <div role="tabpanel" className="space-y-4">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Workspace Collaborators
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {trialStatus.usedSeats} / {trialStatus.seatLimit}
                  </span>
                </div>
                <span className="text-[11px] font-medium capitalize text-slate-500 dark:text-slate-400">
                  {trialStatus.planTier} plan
                </span>
              </div>

              {/* Active Owner Row */}
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 dark:border-slate-700/80 dark:bg-slate-900">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {user.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user.email}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Active
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Owner
                  </span>
                </div>
              </div>

              {/* Click-to-reveal Invite & Seat Management */}
              <div className="border-t border-slate-200/80 pt-3 dark:border-slate-700/80">
                <button
                  type="button"
                  aria-expanded={teamInviteExpanded}
                  onClick={() => setTeamInviteExpanded((prev) => !prev)}
                  className="inline-flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <UserPlus className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>Invite Collaborator / Manage Seats</span>
                  </span>
                  {teamInviteExpanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>

                {teamInviteExpanded && (
                  <form
                    onSubmit={handleInviteSubmit}
                    className="mt-3 space-y-2.5"
                  >
                    <label
                      htmlFor="invite-collaborator-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Collaborator Email
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="invite-collaborator-email"
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => {
                          setInviteEmail(e.target.value);
                          setInviteNotice(null);
                        }}
                        disabled={isAtSeatLimit}
                        placeholder="colleague@company.com"
                        className="w-full flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-500 dark:disabled:bg-slate-900/60 dark:disabled:text-slate-500"
                      />
                      <button
                        type="submit"
                        disabled={isAtSeatLimit || !inviteEmail.trim()}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                      >
                        Send Invite
                      </button>
                    </div>

                    {inviteNotice && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {inviteNotice}
                      </p>
                    )}

                    {isAtSeatLimit && (
                      <div className="flex flex-col gap-3 rounded-lg border border-slate-200/90 bg-white p-3 dark:border-slate-700/80 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {trialStatus.planTier === 'solo'
                            ? 'Your Founding Lifetime plan includes 1 collaborator (personal workspace). Upgrade to Founding Company Lifetime (up to 10 collaborators) to invite your team.'
                            : `All ${trialStatus.seatLimit} workspace collaborator spots are currently in use.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenUpgradeModal('team');
                          }}
                          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                        >
                          {trialStatus.planTier === 'solo'
                            ? 'Upgrade to Company ($149)'
                            : 'Manage Plan'}
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Plan & Billing Tab */}
        {activeTab === 'billing' && (
          <div role="tabpanel" className="space-y-4">
            <div
              className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                isLifetime
                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/50'
                  : isExpired
                    ? 'border-rose-200 bg-rose-50/70 dark:border-rose-800/70 dark:bg-rose-950/50'
                    : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {isLifetime ? (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : isExpired ? (
                    <Lock className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : null}
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isLifetime
                      ? 'Founding Lifetime License — Active'
                      : isExpired
                        ? '7-Day Free Trial — Expired'
                        : '7-Day Free Trial'}
                  </p>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {isLifetime
                    ? 'Full access unlocked for your workspace with zero recurring fees.'
                    : isExpired
                      ? 'Your trial has ended. Unlock Founding Lifetime Access ($49) to resume editing.'
                      : `${trialStatus.remainingTimeLabel} remaining (${trialStatus.daysLeft} ${
                          trialStatus.daysLeft === 1 ? 'day' : 'days'
                        } left).`}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Collaborator allowance: {trialStatus.usedSeats} /{' '}
                  {trialStatus.seatLimit}{' '}
                  {trialStatus.seatLimit === 1 ? 'collaborator' : 'collaborators'}
                </p>
              </div>

              {!isLifetime && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpgradeModal();
                  }}
                  className="inline-flex shrink-0 items-center justify-center rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  Unlock Founding Lifetime ($49)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Data & Legal Tab */}
        {activeTab === 'data' && (
          <div role="tabpanel" className="space-y-4">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Export Workspace Data
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Download all boards and items as a CSV file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDownloadMyData}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Download My Data (CSV)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200/80 pt-3 text-xs dark:border-slate-700/80">
                <a
                  href="/terms"
                  onClick={(e) => handleLegalClick(e, '/terms')}
                  className="inline-flex items-center gap-1 text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Terms of Service</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </a>
                <a
                  href="/privacy"
                  onClick={(e) => handleLegalClick(e, '/privacy')}
                  className="inline-flex items-center gap-1 text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Privacy Policy</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </a>
                <a
                  href="/refund-policy"
                  onClick={(e) => handleLegalClick(e, '/refund-policy')}
                  className="inline-flex items-center gap-1 text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Refund Policy</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </a>
              </div>

              <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-700/80">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Account Deletion &amp; Support
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Need help or want to permanently delete your account?
                    Contact{' '}
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                    .
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span>Email Support</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopySupportEmail}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 shrink-0" />
                          <span>Copy {SUPPORT_EMAIL}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-200/80 pt-3 dark:border-slate-700/80">
                  {!confirmResetOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 transition-colors hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span>Reset Local Workspace Cache &amp; Sign Out</span>
                    </button>
                  ) : (
                    <div className="flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-800/70 dark:bg-rose-950/40 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-rose-900 dark:text-rose-200">
                        Clear local session cache and sign out? Your cloud
                        boards remain saved in Supabase.
                      </p>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmResetOpen(false)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            onClose();
                            await onResetLocalAndLogOut();
                          }}
                          className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500"
                        >
                          Confirm Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/70 dark:bg-rose-950/30">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <h3 className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                  Danger Zone
                </h3>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-rose-900 dark:text-rose-100">
                    Delete Account
                  </p>
                  <p className="mt-0.5 text-xs text-rose-700/90 dark:text-rose-300/80">
                    Permanently delete your account and all associated
                    workspaces and data. This action cannot be undone.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenDeleteModal}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:bg-rose-600 dark:hover:bg-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Delete Account</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Persistent Legal & Support Footer inside Account & Settings */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <nav aria-label="Account legal links" className="flex flex-wrap items-center gap-2">
            <a
              href="/terms"
              onClick={(e) => handleLegalClick(e, '/terms')}
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Terms of Service
            </a>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <a
              href="/privacy"
              onClick={(e) => handleLegalClick(e, '/privacy')}
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <a
              href="/refund-policy"
              onClick={(e) => handleLegalClick(e, '/refund-policy')}
              className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
            >
              Refund Policy
            </a>
          </nav>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
          >
            {SUPPORT_EMAIL}
          </a>
        </footer>
      </div>
    </Modal>

    <Modal
      open={deleteConfirmOpen}
      onClose={handleCloseDeleteModal}
      title="Delete Account"
      description="This action is permanent and cannot be undone."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleConfirmDeleteAccount} className="space-y-4">
        <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs leading-relaxed text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          Deleting your account will permanently remove your profile,
          workspaces, boards, and all associated items.
        </div>

        <div>
          <label
            htmlFor="delete-account-confirm-input"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Type <span className="font-semibold text-rose-600 dark:text-rose-400">DELETE</span> to confirm
          </label>
          <input
            id="delete-account-confirm-input"
            type="text"
            value={deleteConfirmText}
            onChange={(e) => {
              setDeleteConfirmText(e.target.value);
              if (deleteError) setDeleteError(null);
            }}
            disabled={deletingAccount}
            autoFocus
            autoComplete="off"
            placeholder="DELETE"
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-rose-500"
          />
        </div>

        {deleteError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300"
          >
            {deleteError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCloseDeleteModal}
            disabled={deletingAccount}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-600 dark:hover:bg-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>{deletingAccount ? 'Deleting...' : 'Delete Account'}</span>
          </button>
        </div>
      </form>
    </Modal>
    </>
  );
}
