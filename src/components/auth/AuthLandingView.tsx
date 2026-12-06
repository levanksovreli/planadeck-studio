import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Plus,
  User,
  Users,
} from 'lucide-react';
import {
  AccountType,
  AuthSession,
  COMPANY_SIZE_OPTIONS,
  CompanySize,
} from '../../types/auth';
import { PLAN_TIERS, PlanTier, calculateAdvancePlan } from '../../types/models';
import {
  AuthActionResult,
  DEFAULT_REGISTRATION_CLOSED_MESSAGE,
  getRegistrationSettings,
} from '../../storage/authRepository';
import {
  combineFullName,
  readRememberedEmail,
  suggestWorkspaceName,
  validateNewPassword,
  validateSignUpInput,
} from '../../utils/auth';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

type AuthTab = 'login' | 'signup';
type OverviewTab = 'project' | 'product' | 'pricing';
type LegalPath = '/terms' | '/privacy' | '/refund';

interface AuthLandingViewProps {
  defaultTab: AuthTab;
  suspendedMessage?: string | null;
  onClearSuspendedMessage?: () => void;
  onSignUp: (input: {
    accountType: AccountType;
    firstName: string;
    lastName: string;
    workspaceName: string;
    companySize: CompanySize | '';
    role: string;
    email: string;
    password: string;
    acceptedLegal: boolean;
  }) => Promise<AuthActionResult> | AuthActionResult;
  onLogIn: (input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<AuthActionResult> | AuthActionResult;
  onRequestPasswordReset: (
    email: string
  ) => Promise<AuthActionResult> | AuthActionResult;
  onAuthenticated: (session: AuthSession) => void;
  onNavigateLegal?: (path: LegalPath) => void;
  onNavigateHome?: () => void;
}

const OVERVIEW_TABS: ReadonlyArray<{ id: OverviewTab; label: string }> = [
  { id: 'project', label: 'Project Management' },
  { id: 'product', label: 'Product Management' },
  { id: 'pricing', label: 'Pricing & Calculator' },
];

const LEGAL_LINKS: ReadonlyArray<{ path: LegalPath; label: string }> = [
  { path: '/terms', label: 'Terms of Service' },
  { path: '/privacy', label: 'Privacy Policy' },
  { path: '/refund', label: 'Refund & Cancellation' },
];

export function AuthLandingView({
  defaultTab,
  suspendedMessage,
  onClearSuspendedMessage,
  onSignUp,
  onLogIn,
  onRequestPasswordReset,
  onAuthenticated,
  onNavigateLegal,
  onNavigateHome,
}: AuthLandingViewProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>(
    suspendedMessage ? 'login' : defaultTab
  );
  const [overviewTab, setOverviewTab] = useState<OverviewTab>('project');
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>('solo');
  const [advanceBlocks, setAdvanceBlocks] = useState<number>(1);
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [registrationClosedMessage, setRegistrationClosedMessage] = useState(
    DEFAULT_REGISTRATION_CLOSED_MESSAGE
  );

  // Sign Up fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceManuallyEdited, setWorkspaceManuallyEdited] = useState(false);
  const [companySize, setCompanySize] = useState<CompanySize | ''>('1–10');
  const [role, setRole] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [signUpErrors, setSignUpErrors] = useState<Record<string, string>>({});
  const [signUpFormError, setSignUpFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Log In fields
  const [loginEmail, setLoginEmail] = useState(() => readRememberedEmail());
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [loginFormError, setLoginFormError] = useState('');

  // Reset Password fields
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetErrors, setResetErrors] = useState<Record<string, string>>({});
  const [resetFormError, setResetFormError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const signUpNameInputRef = useRef<HTMLInputElement>(null);

  const advanceCalc = calculateAdvancePlan(advanceBlocks);

  const handleLegalLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: LegalPath
  ) => {
    if (
      !onNavigateLegal ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onNavigateLegal(path);
  };

  useEffect(() => {
    if (suspendedMessage) {
      setActiveTab('login');
    }
  }, [suspendedMessage]);

  useEffect(() => {
    if (activeTab !== 'signup') return;
    let active = true;
    void getRegistrationSettings().then((settings) => {
      if (!active) return;
      setRegistrationEnabled(settings.registrationEnabled);
      setRegistrationClosedMessage(settings.registrationClosedMessage);
    });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const combinedFullName = combineFullName(firstName, lastName);
  const suggestedPersonalWorkspace =
    accountType === 'individual' ? suggestWorkspaceName(combinedFullName) : '';

  const handleFirstNameChange = (value: string) => {
    setFirstName(value);
    if (signUpErrors.firstName) {
      setSignUpErrors((prev) => ({ ...prev, firstName: '' }));
    }
    if (accountType === 'individual' && !workspaceManuallyEdited) {
      setWorkspaceName(suggestWorkspaceName(combineFullName(value, lastName)));
      if (signUpErrors.workspaceName) {
        setSignUpErrors((prev) => ({ ...prev, workspaceName: '' }));
      }
    }
  };

  const handleLastNameChange = (value: string) => {
    setLastName(value);
    if (signUpErrors.lastName) {
      setSignUpErrors((prev) => ({ ...prev, lastName: '' }));
    }
    if (accountType === 'individual' && !workspaceManuallyEdited) {
      setWorkspaceName(suggestWorkspaceName(combineFullName(firstName, value)));
      if (signUpErrors.workspaceName) {
        setSignUpErrors((prev) => ({ ...prev, workspaceName: '' }));
      }
    }
  };

  const handleSwitchAccountType = (nextType: AccountType) => {
    // Company workspaces are Coming Soon; only Solo ('individual') registration is active at MVP launch.
    if (nextType === 'company' || nextType === accountType) return;
    setAccountType(nextType);
    setSignUpErrors({});
    if (!workspaceManuallyEdited && combinedFullName) {
      setWorkspaceName(suggestWorkspaceName(combinedFullName));
    }
  };

  const handleSignUpSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !registrationEnabled) return;

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = signUpEmail.trim();
    const signUpPayload = {
      accountType: 'individual' as const,
      firstName: trimmedFirst,
      lastName: trimmedLast,
      workspaceName: workspaceName.trim(),
      companySize: '' as const,
      role: '',
      email: trimmedEmail,
      password: signUpPassword,
      acceptedLegal,
    };

    const validation = validateSignUpInput(signUpPayload);
    if (!validation.valid) {
      setSignUpErrors(validation.errors);
      setSignUpFormError('');
      return;
    }

    setIsSubmitting(true);
    setSignUpFormError('');
    try {
      const latestSettings = await getRegistrationSettings();
      if (!latestSettings.registrationEnabled) {
        setRegistrationEnabled(false);
        setRegistrationClosedMessage(latestSettings.registrationClosedMessage);
        return;
      }

      const result = await onSignUp(signUpPayload);

      if (!result.ok || !result.session) {
        setSignUpErrors(result.fieldErrors ?? {});
        setSignUpFormError(result.formError ?? '');
        return;
      }

      setSignUpErrors({});
      setSignUpFormError('');
      onAuthenticated(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setLoginFormError('');
    onClearSuspendedMessage?.();
    try {
      const result = await onLogIn({
        email: loginEmail,
        password: loginPassword,
        rememberMe,
      });

      if (!result.ok || !result.session) {
        setLoginErrors(result.fieldErrors ?? {});
        setLoginFormError(result.formError ?? '');
        return;
      }

      setLoginErrors({});
      setLoginFormError('');
      onAuthenticated(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openResetMode = () => {
    setIsResetMode(true);
    setResetEmail(loginEmail.trim() ? loginEmail : '');
    setResetErrors({});
    setResetFormError('');
    setResetSuccess(false);
  };

  const exitResetMode = () => {
    setIsResetMode(false);
    setResetErrors({});
    setResetFormError('');
    setResetSuccess(false);
    setActiveTab('login');
  };

  const handleResetSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setResetFormError('');
    try {
      const result = await onRequestPasswordReset(resetEmail);
      if (!result.ok) {
        setResetErrors(result.fieldErrors ?? {});
        setResetFormError(result.formError ?? '');
        return;
      }

      setResetErrors({});
      setResetFormError('');
      setResetSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const planCards: Array<{
    key: PlanTier;
    group: string;
    title: string;
    price: string;
    subtitle: string;
    caption: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'solo',
      group: 'Individual',
      title: 'Solo',
      price: `$${PLAN_TIERS.solo.priceUsd}`,
      subtitle: '1 user',
      caption: 'Personal studio',
      icon: User,
    },
    {
      key: 'team',
      group: 'Company',
      title: 'Team',
      price: 'Coming Soon',
      subtitle: 'Multi-user teams',
      caption: 'Shared studios',
      icon: Users,
    },
    {
      key: 'advance',
      group: 'Company',
      title: 'Advance',
      price: 'Coming Soon',
      subtitle: 'Seat expansion',
      caption: 'Larger organizations',
      icon: Building2,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-hidden bg-[#FAFAFA] py-4 text-slate-900 sm:py-5 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            <BrandMark size={26} />
            <span>PlanaDeck Studio</span>
          </div>
          {onNavigateHome && (
            <a
              href="/"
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
                onNavigateHome();
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Back to Overview</span>
            </a>
          )}
        </div>
      </header>

      <main className="flex flex-1 items-center py-6">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
          {/* Two-Column Split Layout */}
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Headline, Summary & Interactive Tabs */}
          <section className="space-y-6 lg:col-span-7">
            <div className="space-y-2.5">
              <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Simple project and product boards
              </h1>
              <p className="text-sm text-slate-600 sm:text-base dark:text-slate-300">
                Minimalist studio for beginner Project and Product Managers.
              </p>
            </div>

            {/* Interactive Pill Tabs */}
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Explore PlanaDeck Studio"
                className="flex flex-wrap items-center gap-2"
              >
                {OVERVIEW_TABS.map((tab) => {
                  const isSelected = overviewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`overview-tab-${tab.id}`}
                      aria-selected={isSelected}
                      aria-controls={`overview-panel-${tab.id}`}
                      onClick={() => setOverviewTab(tab.id)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Panel */}
              <div
                role="tabpanel"
                id={`overview-panel-${overviewTab}`}
                aria-labelledby={`overview-tab-${overviewTab}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                {overviewTab === 'project' && (
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <li className="lg:whitespace-nowrap">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        Kanban:
                      </strong>{' '}
                      Customizable columns, analytics &amp; CSV export.
                    </li>
                    <li className="lg:whitespace-nowrap">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        Scrum:
                      </strong>{' '}
                      Structured backlog &amp; sprint planning.
                    </li>
                  </ul>
                )}

                {overviewTab === 'product' && (
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <li className="lg:whitespace-nowrap">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        Discovery:
                      </strong>{' '}
                      Prioritization &amp; product roadmap boards.
                    </li>
                    <li className="lg:whitespace-nowrap">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        Custom Boards:
                      </strong>{' '}
                      Flexible workflows tailored to your team.
                    </li>
                  </ul>
                )}

                {overviewTab === 'pricing' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        7-Day Free Trial · One-time lifetime license
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        No recurring subscription
                      </span>
                    </div>

                    {/* Individual & Company Plan Cards */}
                    <div
                      role="radiogroup"
                      aria-label="Lifetime license plans"
                      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                    >
                      {planCards.map((plan) => {
                        const isComingSoon = plan.key !== 'solo';
                        const isSelected = !isComingSoon && selectedPlan === plan.key;
                        const Icon = plan.icon;
                        return (
                          <button
                            key={plan.key}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-disabled={isComingSoon || undefined}
                            disabled={isComingSoon}
                            onClick={() => {
                              if (!isComingSoon) setSelectedPlan(plan.key);
                            }}
                            className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                              isComingSoon
                                ? 'cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-75 dark:border-white/[0.06] dark:bg-slate-900/30'
                                : isSelected
                                  ? 'cursor-pointer border-slate-900 bg-slate-50/70 dark:border-slate-200 dark:bg-slate-800/70'
                                  : 'cursor-pointer border-slate-200/80 bg-white hover:border-slate-300 dark:border-white/[0.08] dark:bg-slate-900/50 dark:hover:border-white/[0.16]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  {plan.group}
                                </span>
                                {isComingSoon && (
                                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    Coming Soon
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                                <span>{plan.title}</span>
                              </div>
                              <div className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                                {plan.subtitle}
                              </div>
                            </div>

                            <div className="mt-3">
                              {isComingSoon ? (
                                <div className="font-display text-base font-semibold tracking-tight text-slate-500 dark:text-slate-400">
                                  Coming Soon
                                </div>
                              ) : (
                                <div className="flex items-baseline gap-1">
                                  <span className="font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                                    {plan.price}
                                  </span>
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                    one-time
                                  </span>
                                </div>
                              )}
                              <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                                {plan.caption}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Included in Solo */}
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-3 dark:border-white/[0.08] dark:bg-slate-800/40">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Included in Solo ($49 lifetime after 7-day free trial)
                      </div>
                      <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] text-slate-600 sm:grid-cols-2 dark:text-slate-300">
                        <li className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>Kanban, Scrum, Discovery &amp; Custom boards</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>Sprint planning, analytics &amp; CSV export</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>Cloud sync &amp; all future Solo updates</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>7-day free trial — no card required</span>
                        </li>
                      </ul>
                    </div>

                    {/* Team Seat Calculator (Coming Soon) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 opacity-75 dark:border-white/[0.08] dark:bg-slate-800/40">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <span>Company &amp; team seat calculator</span>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Coming Soon
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Multi-user Company and team tiers are coming soon.
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled
                          aria-label="Decrease seats (Coming Soon)"
                          className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
                        >
                          <Minus className="h-3.5 w-3.5 shrink-0" />
                        </button>
                        <span className="min-w-[76px] text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Coming Soon
                        </span>
                        <button
                          type="button"
                          disabled
                          aria-label="Increase seats (Coming Soon)"
                          className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </div>
                    </div>

                    {/* Contact & Legal Links */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      {LEGAL_LINKS.map((link, idx) => (
                        <React.Fragment key={link.path}>
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-slate-300 dark:text-slate-700"
                            >
                              |
                            </span>
                          )}
                          <a
                            href={link.path}
                            onClick={(e) => handleLegalLinkClick(e, link.path)}
                            className="font-medium text-slate-900 transition-colors hover:text-slate-600 dark:text-slate-200 dark:hover:text-white"
                          >
                            {link.label}
                          </a>
                        </React.Fragment>
                      ))}
                      <span
                        aria-hidden="true"
                        className="text-slate-300 dark:text-slate-700"
                      >
                        |
                      </span>
                      <a
                        href="mailto:support@planadeckstudio.com"
                        className="font-medium text-slate-900 transition-colors hover:text-slate-600 dark:text-white dark:hover:text-slate-200"
                      >
                        support@planadeckstudio.com
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Always-visible Solo Pricing & Trial Summary */}
              {overviewTab !== 'pricing' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Solo: $49 lifetime access
                    </span>{' '}
                    after a 7-day free trial · Team &amp; Company plans{' '}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      Coming Soon
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverviewTab('pricing')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-white"
                  >
                    See plan details
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Auth Card */}
          <section aria-label="Account access" className="lg:col-span-5">
            <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              {isResetMode ? (
                <div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    Reset Password
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                    Enter your email address and we&apos;ll send you a link to
                    reset your password.
                  </p>

                  {resetSuccess ? (
                    <div className="mt-6 space-y-5">
                      <div
                        role="status"
                        className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          If an account exists for that email, we sent a
                          password reset link.
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={exitResetMode}
                        className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                      >
                        Back to Log In
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleResetSubmit}
                      className="mt-6 space-y-4"
                      noValidate
                    >
                      {resetFormError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          {resetFormError}
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="reset-email"
                          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                        >
                          Email Address
                        </label>
                        <input
                          id="reset-email"
                          type="email"
                          autoComplete="email"
                          value={resetEmail}
                          onChange={(e) => {
                            setResetEmail(e.target.value);
                            if (resetErrors.email) {
                              setResetErrors((prev) => ({ ...prev, email: '' }));
                            }
                            if (resetFormError) setResetFormError('');
                          }}
                          placeholder="you@example.com"
                          className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                            resetErrors.email
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                          }`}
                        />
                        {resetErrors.email && (
                          <p
                            className="mt-1 text-xs font-medium text-rose-600"
                            role="alert"
                          >
                            {resetErrors.email}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                      >
                        {isSubmitting
                          ? 'Sending Reset Link...'
                          : 'Send Reset Link'}
                      </button>

                      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                        <button
                          type="button"
                          onClick={exitResetMode}
                          className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-white"
                        >
                          Back to Log In
                        </button>
                      </p>
                    </form>
                  )}
                </div>
              ) : (
                <>
                  {/* Log In / Sign Up Tabs */}
                  <div
                    className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                    role="tablist"
                    aria-label="Authentication mode"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'login'}
                      onClick={() => {
                        setActiveTab('login');
                        setLoginFormError('');
                        setLoginErrors({});
                      }}
                      className={`rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                        activeTab === 'login'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      Log In
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'signup'}
                      onClick={() => {
                        setActiveTab('signup');
                        setSignUpErrors({});
                      }}
                      className={`rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                        activeTab === 'signup'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>

                  {/* SIGN UP FLOW */}
                  {activeTab === 'signup' && (
                    <form
                      onSubmit={handleSignUpSubmit}
                      className="mt-6 space-y-4"
                      noValidate
                    >
                      {!registrationEnabled && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200"
                        >
                          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>{registrationClosedMessage}</span>
                        </div>
                      )}

                      {signUpFormError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                          {signUpFormError}
                        </div>
                      )}

                      <fieldset
                        disabled={!registrationEnabled}
                        className="space-y-4 disabled:opacity-60"
                      >
                        <div>
                          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                            Account Type
                          </span>
                          <div
                            className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                            role="radiogroup"
                            aria-label="Account type"
                          >
                            <button
                              type="button"
                              role="radio"
                              aria-checked={accountType === 'individual'}
                              onClick={() =>
                                handleSwitchAccountType('individual')
                              }
                              className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                                accountType === 'individual'
                                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                              }`}
                            >
                              <User className="h-4 w-4 shrink-0" />
                              <span>Solo</span>
                            </button>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={false}
                              aria-disabled="true"
                              disabled
                              title="Team and company studios are coming soon"
                              className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-400 opacity-75 dark:text-slate-500"
                            >
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Company</span>
                              <span className="rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                                Coming Soon
                              </span>
                            </button>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            Solo accounts include a 7-day free trial. Team &amp;
                            Company studios are coming soon.
                          </p>
                        </div>

                        {/* First Name & Last Name */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="signup-firstname"
                              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                            >
                              First Name
                            </label>
                            <input
                              ref={signUpNameInputRef}
                              id="signup-firstname"
                              type="text"
                              required
                              aria-required="true"
                              aria-invalid={Boolean(signUpErrors.firstName)}
                              autoComplete="given-name"
                              value={firstName}
                              onChange={(e) =>
                                handleFirstNameChange(e.target.value)
                              }
                              placeholder={
                                accountType === 'company'
                                  ? 'e.g., Jordan'
                                  : 'e.g., Alex'
                              }
                              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                                signUpErrors.firstName
                                  ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                                  : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
                              }`}
                            />
                            {signUpErrors.firstName && (
                              <p
                                className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                                role="alert"
                              >
                                {signUpErrors.firstName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-lastname"
                              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                            >
                              Last Name
                            </label>
                            <input
                              id="signup-lastname"
                              type="text"
                              required
                              aria-required="true"
                              aria-invalid={Boolean(signUpErrors.lastName)}
                              autoComplete="family-name"
                              value={lastName}
                              onChange={(e) =>
                                handleLastNameChange(e.target.value)
                              }
                              placeholder={
                                accountType === 'company'
                                  ? 'e.g., Kim'
                                  : 'e.g., Rivera'
                              }
                              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                                signUpErrors.lastName
                                  ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                                  : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
                              }`}
                            />
                            {signUpErrors.lastName && (
                              <p
                                className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                                role="alert"
                              >
                                {signUpErrors.lastName}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Workspace Name / Company Name */}
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="signup-workspace"
                              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                            >
                              {accountType === 'company'
                                ? 'Company / Studio Name'
                                : 'Studio Name'}
                            </label>
                            {accountType === 'individual' &&
                              suggestedPersonalWorkspace &&
                              workspaceName !== suggestedPersonalWorkspace && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setWorkspaceName(
                                      suggestedPersonalWorkspace
                                    );
                                    setWorkspaceManuallyEdited(false);
                                    if (signUpErrors.workspaceName) {
                                      setSignUpErrors((prev) => ({
                                        ...prev,
                                        workspaceName: '',
                                      }));
                                    }
                                  }}
                                  className="text-xs font-medium text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                >
                                  Use &ldquo;{suggestedPersonalWorkspace}&rdquo;
                                </button>
                              )}
                          </div>
                          <input
                            id="signup-workspace"
                            type="text"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(signUpErrors.workspaceName)}
                            value={workspaceName}
                            onChange={(e) => {
                              setWorkspaceName(e.target.value);
                              setWorkspaceManuallyEdited(true);
                              if (signUpErrors.workspaceName) {
                                setSignUpErrors((prev) => ({
                                  ...prev,
                                  workspaceName: '',
                                }));
                              }
                            }}
                            placeholder={
                              accountType === 'company'
                                ? 'e.g., Northstar Labs'
                                : suggestedPersonalWorkspace ||
                                  "e.g., Alex's Studio"
                            }
                            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                              signUpErrors.workspaceName
                                ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
                            }`}
                          />
                          {signUpErrors.workspaceName && (
                            <p
                              className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                              role="alert"
                            >
                              {signUpErrors.workspaceName}
                            </p>
                          )}
                        </div>

                        {/* Company-only fields: Company Size & Role / Title */}
                        {accountType === 'company' && (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="signup-company-size"
                                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                              >
                                Company Size
                              </label>
                              <select
                                id="signup-company-size"
                                value={companySize}
                                onChange={(e) => {
                                  setCompanySize(e.target.value as CompanySize);
                                  if (signUpErrors.companySize) {
                                    setSignUpErrors((prev) => ({
                                      ...prev,
                                      companySize: '',
                                    }));
                                  }
                                }}
                                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 ${
                                  signUpErrors.companySize
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                                }`}
                              >
                                {COMPANY_SIZE_OPTIONS.map((size) => (
                                  <option key={size} value={size}>
                                    {size}
                                  </option>
                                ))}
                              </select>
                              {signUpErrors.companySize && (
                                <p
                                  className="mt-1 text-xs font-medium text-rose-600"
                                  role="alert"
                                >
                                  {signUpErrors.companySize}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="signup-role"
                                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                              >
                                Role / Title
                              </label>
                              <input
                                id="signup-role"
                                type="text"
                                value={role}
                                onChange={(e) => {
                                  setRole(e.target.value);
                                  if (signUpErrors.role) {
                                    setSignUpErrors((prev) => ({
                                      ...prev,
                                      role: '',
                                    }));
                                  }
                                }}
                                placeholder="e.g., Product Manager"
                                className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                                  signUpErrors.role
                                    ? 'border-rose-400 focus:border-rose-500'
                                    : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                                }`}
                              />
                              {signUpErrors.role && (
                                <p
                                  className="mt-1 text-xs font-medium text-rose-600"
                                  role="alert"
                                >
                                  {signUpErrors.role}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Email */}
                        <div>
                          <label
                            htmlFor="signup-email"
                            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                          >
                            {accountType === 'company'
                              ? 'Work Email Address'
                              : 'Email Address'}
                          </label>
                          <input
                            id="signup-email"
                            type="email"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(signUpErrors.email)}
                            autoComplete="email"
                            value={signUpEmail}
                            onChange={(e) => {
                              setSignUpEmail(e.target.value);
                              if (signUpErrors.email) {
                                setSignUpErrors((prev) => ({
                                  ...prev,
                                  email: '',
                                }));
                              }
                            }}
                            placeholder={
                              accountType === 'company'
                                ? 'jordan@company.com'
                                : 'alex@example.com'
                            }
                            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                              signUpErrors.email
                                ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
                            }`}
                          />
                          {signUpErrors.email && (
                            <p
                              className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                              role="alert"
                            >
                              {signUpErrors.email}
                            </p>
                          )}
                        </div>

                        {/* Password */}
                        <div>
                          <label
                            htmlFor="signup-password"
                            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                          >
                            Password
                          </label>
                          <div className="relative mt-1.5">
                            <input
                              id="signup-password"
                              type={showSignUpPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              aria-required="true"
                              aria-invalid={Boolean(signUpErrors.password)}
                              autoComplete="new-password"
                              value={signUpPassword}
                              onChange={(e) => {
                                setSignUpPassword(e.target.value);
                                if (signUpErrors.password) {
                                  setSignUpErrors((prev) => ({
                                    ...prev,
                                    password: '',
                                  }));
                                }
                              }}
                              placeholder="At least 6 characters"
                              className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-slate-400/20 ${
                                signUpErrors.password
                                  ? 'border-rose-400 focus:border-rose-500 dark:border-rose-500'
                                  : 'border-slate-200 focus:border-slate-900 dark:border-slate-700 dark:focus:border-slate-400'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowSignUpPassword((prev) => !prev)
                              }
                              aria-label={
                                showSignUpPassword
                                  ? 'Hide password'
                                  : 'Show password'
                              }
                              className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                            >
                              {showSignUpPassword ? (
                                <EyeOff className="h-4 w-4 shrink-0" />
                              ) : (
                                <Eye className="h-4 w-4 shrink-0" />
                              )}
                            </button>
                          </div>
                          {signUpErrors.password && (
                            <p
                              className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                              role="alert"
                            >
                              {signUpErrors.password}
                            </p>
                          )}
                        </div>

                        {/* Mandatory Terms of Service & Privacy Policy Agreement */}
                        <div>
                          <div
                            className={`rounded-lg border px-3 py-2.5 transition-colors ${
                              signUpErrors.acceptedLegal
                                ? 'border-rose-400 bg-rose-50/50 dark:border-rose-500/70 dark:bg-rose-950/25'
                                : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/60'
                            }`}
                          >
                            <label
                              htmlFor="signup-accept-legal"
                              className="flex cursor-pointer items-center gap-2.5 text-xs leading-5 text-slate-600 dark:text-slate-300"
                            >
                              <input
                                id="signup-accept-legal"
                                type="checkbox"
                                required
                                checked={acceptedLegal}
                                aria-required="true"
                                aria-invalid={Boolean(
                                  signUpErrors.acceptedLegal
                                )}
                                onChange={(e) => {
                                  setAcceptedLegal(e.target.checked);
                                  if (signUpErrors.acceptedLegal) {
                                    setSignUpErrors((prev) => ({
                                      ...prev,
                                      acceptedLegal: '',
                                    }));
                                  }
                                }}
                                className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 focus-visible:ring-offset-0 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus-visible:ring-slate-400/35"
                              />
                              <span className="min-w-0">
                                I agree to the{' '}
                                <a
                                  href="/terms"
                                  onClick={(e) =>
                                    handleLegalLinkClick(e, '/terms')
                                  }
                                  className="whitespace-nowrap font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-white dark:hover:text-slate-200"
                                >
                                  Terms of Service
                                </a>{' '}
                                and{' '}
                                <a
                                  href="/privacy"
                                  onClick={(e) =>
                                    handleLegalLinkClick(e, '/privacy')
                                  }
                                  className="whitespace-nowrap font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-white dark:hover:text-slate-200"
                                >
                                  Privacy Policy
                                </a>
                              </span>
                            </label>
                          </div>
                          {signUpErrors.acceptedLegal && (
                            <p
                              className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                              role="alert"
                            >
                              {signUpErrors.acceptedLegal}
                            </p>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={
                            !acceptedLegal || isSubmitting || !registrationEnabled
                          }
                          className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                        >
                          {isSubmitting
                            ? 'Starting Free Trial...'
                            : 'Start 7-Day Free Trial'}
                        </button>
                      </fieldset>

                      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('login')}
                          className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-white"
                        >
                          Log In
                        </button>
                      </p>
                    </form>
                  )}

                  {/* LOG IN FLOW */}
                  {activeTab === 'login' && (
                    <form
                      onSubmit={handleLoginSubmit}
                      className="mt-6 space-y-4"
                      noValidate
                    >
                      {(suspendedMessage || loginFormError) && (
                        <div
                          role="alert"
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                          {suspendedMessage || loginFormError}
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="login-email"
                          className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                        >
                          Email Address
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          value={loginEmail}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            if (loginErrors.email) {
                              setLoginErrors((prev) => ({
                                ...prev,
                                email: '',
                              }));
                            }
                            if (loginFormError) setLoginFormError('');
                          }}
                          placeholder="you@example.com"
                          className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                            loginErrors.email
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                          }`}
                        />
                        {loginErrors.email && (
                          <p
                            className="mt-1 text-xs font-medium text-rose-600"
                            role="alert"
                          >
                            {loginErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="login-password"
                            className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                          >
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={openResetMode}
                            className="text-xs font-medium text-slate-600 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative mt-1.5">
                          <input
                            id="login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => {
                              setLoginPassword(e.target.value);
                              if (loginErrors.password) {
                                setLoginErrors((prev) => ({
                                  ...prev,
                                  password: '',
                                }));
                              }
                              if (loginFormError) setLoginFormError('');
                            }}
                            placeholder="Enter your password"
                            className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                              loginErrors.password
                                ? 'border-rose-400 focus:border-rose-500'
                                : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowLoginPassword((prev) => !prev)
                            }
                            aria-label={
                              showLoginPassword
                                ? 'Hide password'
                                : 'Show password'
                            }
                            className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="h-4 w-4 shrink-0" />
                            ) : (
                              <Eye className="h-4 w-4 shrink-0" />
                            )}
                          </button>
                        </div>
                        {loginErrors.password && (
                          <p
                            className="mt-1 text-xs font-medium text-rose-600"
                            role="alert"
                          >
                            {loginErrors.password}
                          </p>
                        )}
                      </div>

                      {/* Remember me */}
                      <div className="flex items-center">
                        <label
                          htmlFor="login-remember-me"
                          className="flex cursor-pointer items-center gap-2.5 text-xs leading-5 text-slate-600 dark:text-slate-300"
                        >
                          <input
                            id="login-remember-me"
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 focus-visible:ring-offset-0 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus-visible:ring-slate-400/35"
                          />
                          <span className="whitespace-nowrap">Remember me</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                      >
                        {isSubmitting ? 'Logging In...' : 'Log In'}
                      </button>

                      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                        New to PlanaDeck Studio?{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('signup')}
                          className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-white"
                        >
                          Start 7-day free trial
                        </button>
                      </p>
                    </form>
                  )}
                </>
              )}
            </div>
          </section>
          </div>
        </div>
      </main>

      {/* Minimal Footer with Theme Switcher */}
      <footer className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-white/10 dark:text-slate-400">
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            {LEGAL_LINKS.map((link, idx) => (
              <React.Fragment key={link.path}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="text-slate-300 dark:text-slate-700"
                  >
                    |
                  </span>
                )}
                <a
                  href={link.path}
                  onClick={(e) => handleLegalLinkClick(e, link.path)}
                  className="py-1 transition-colors hover:text-slate-900 dark:hover:text-white"
                >
                  {link.label}
                </a>
              </React.Fragment>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="mailto:support@planadeckstudio.com"
              className="py-1 transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              support@planadeckstudio.com
            </a>
            <ThemeToggle />
          </div>
        </div>
      </footer>
    </div>
  );
}

interface PasswordRecoveryViewProps {
  onUpdatePassword: (
    newPassword: string
  ) => Promise<AuthActionResult> | AuthActionResult;
  onSuccess: () => void;
  onCancel?: () => void;
}

export function PasswordRecoveryView({
  onUpdatePassword,
  onSuccess,
  onCancel,
}: PasswordRecoveryViewProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validation = validateNewPassword(newPassword, confirmPassword);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError('');
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setFormError('');
    try {
      const result = await onUpdatePassword(newPassword);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.formError ?? '');
        return;
      }
      onSuccess();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          <BrandMark size={28} />
          <span>PlanaDeck Studio</span>
        </div>

        <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Create New Password
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Enter a new password for your PlanaDeck Studio account.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="recovery-new-password"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                New Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="recovery-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: '' }));
                    }
                    if (formError) setFormError('');
                  }}
                  placeholder="At least 6 characters"
                  className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    errors.password
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4 shrink-0" />
                  ) : (
                    <Eye className="h-4 w-4 shrink-0" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  className="mt-1 text-xs font-medium text-rose-600"
                  role="alert"
                >
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="recovery-confirm-password"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Confirm Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="recovery-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }
                    if (formError) setFormError('');
                  }}
                  placeholder="Re-enter your new password"
                  className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                    errors.confirmPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900 dark:border-slate-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 shrink-0" />
                  ) : (
                    <Eye className="h-4 w-4 shrink-0" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p
                  className="mt-1 text-xs font-medium text-rose-600"
                  role="alert"
                >
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>

            {onCancel && (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={onCancel}
                  className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-white"
                >
                  Cancel and return to Log In
                </button>
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
