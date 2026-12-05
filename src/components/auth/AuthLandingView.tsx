import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  User,
  X,
} from 'lucide-react';
import {
  AccountType,
  AuthSession,
  COMPANY_SIZE_OPTIONS,
  CompanySize,
} from '../../types/auth';
import {
  AuthActionResult,
  DEFAULT_REGISTRATION_CLOSED_MESSAGE,
  getRegistrationSettings,
} from '../../storage/authRepository';
import {
  readRememberedEmail,
  suggestWorkspaceName,
  validateNewPassword,
} from '../../utils/auth';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

type AuthTab = 'login' | 'signup';

interface AuthLandingViewProps {
  defaultTab: AuthTab;
  suspendedMessage?: string | null;
  onClearSuspendedMessage?: () => void;
  onSignUp: (input: {
    accountType: AccountType;
    fullName: string;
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
  onNavigateLegal?: (path: '/terms' | '/privacy' | '/refunds') => void;
}

const HIGHLIGHTS = [
  {
    title: 'Dual-track Project & Product workflows',
    description:
      'Run Minimal Kanban, Scrum sprints, user Discovery, and Custom Product Boards with ready-to-use customizable columns.',
  },
  {
    title: 'Instant column-grouped CSV export',
    description:
      'Export structured ticket and discovery lists in one click—your data stays viewable and exportable anytime.',
  },
  {
    title: '7-day free trial, then $49 one-time',
    description:
      'Explore everything free for 7 days, then unlock Solo ($49 one-time for 1 user), Team ($149 one-time for up to 100 users), or Advance ($149 + $49 per 50 users one-time).',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Start your 7-day free trial',
    description:
      'Create a personal workspace in seconds with no credit card required.',
  },
  {
    step: '02',
    title: 'Run Project & Product boards',
    description:
      'Organize Kanban, Scrum, Discovery, and Custom Product workflows in one calm view.',
  },
  {
    step: '03',
    title: 'Unlock Founding Lifetime ($49) or export anytime',
    description:
      'Pay once for the active commercial lifetime of PlanaDeck Studio—or export your boards to CSV.',
  },
];

const FAQS = [
  {
    question: 'What does Lifetime Access ($49 / $149 / Advance) cover?',
    answer:
      'Solo ($49 one-time) covers 1 user. Team ($149 one-time) covers up to 100 users. Advance ($149 + $49 per 50 users one-time) scales for larger teams above 100 users—all with full Kanban, Scrum, Discovery, and Custom Product boards, analytics, and exports with zero recurring fees.',
  },
  {
    question: 'What happens after day 7 if I don’t upgrade?',
    answer:
      'There are no surprise charges. Creating and editing items pauses, while your existing boards remain visible and exportable to CSV anytime.',
  },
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
}: AuthLandingViewProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>(
    suspendedMessage ? 'login' : defaultTab
  );
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [registrationClosedMessage, setRegistrationClosedMessage] = useState(
    DEFAULT_REGISTRATION_CLOSED_MESSAGE
  );

  // Sign Up fields
  const [fullName, setFullName] = useState('');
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

  // How It Works & FAQ modal
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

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

  useEffect(() => {
    if (!isHowItWorksOpen) {
      setOpenFaqIndex(null);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHowItWorksOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHowItWorksOpen]);

  const suggestedPersonalWorkspace =
    accountType === 'individual' ? suggestWorkspaceName(fullName) : '';

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    if (signUpErrors.fullName) {
      setSignUpErrors((prev) => ({ ...prev, fullName: '' }));
    }
    if (accountType === 'individual' && !workspaceManuallyEdited) {
      setWorkspaceName(suggestWorkspaceName(value));
      if (signUpErrors.workspaceName) {
        setSignUpErrors((prev) => ({ ...prev, workspaceName: '' }));
      }
    }
  };

  const handleSwitchAccountType = (nextType: AccountType) => {
    if (nextType === accountType) return;
    setAccountType(nextType);
    setSignUpErrors({});
    if (nextType === 'company') {
      if (!workspaceManuallyEdited) {
        setWorkspaceName('');
      }
    } else if (!workspaceManuallyEdited && fullName.trim()) {
      setWorkspaceName(suggestWorkspaceName(fullName));
    }
  };

  const handleSignUpSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || !registrationEnabled) return;
    setIsSubmitting(true);
    setSignUpFormError('');
    try {
      const latestSettings = await getRegistrationSettings();
      if (!latestSettings.registrationEnabled) {
        setRegistrationEnabled(false);
        setRegistrationClosedMessage(latestSettings.registrationClosedMessage);
        return;
      }

      const result = await onSignUp({
        accountType,
        fullName,
        workspaceName,
        companySize: accountType === 'company' ? companySize : '',
        role: accountType === 'company' ? role : '',
        email: signUpEmail,
        password: signUpPassword,
        acceptedLegal,
      });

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

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="fixed top-5 right-6 z-30">
        <ThemeToggle className="shrink-0 min-w-[96px] justify-center" />
      </div>

      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 pt-16 pb-28 sm:px-6 sm:pt-12 sm:pb-20 lg:px-8">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            <BrandMark size={26} />
            <span>PlanaDeck Studio</span>
          </div>
        </div>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left / Top Section: Product Hook */}
          <section className="lg:col-span-6">
            <div className="hidden items-center justify-between lg:flex">
              <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                <BrandMark size={28} />
                <span>PlanaDeck Studio</span>
              </div>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance] dark:text-white">
              Distraction-free boards for Project &amp; Product Managers
            </h1>

            <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              A calm, minimalist workspace built for running Kanban, Scrum,
              Discovery, and Custom boards—without the setup friction or clutter
              of heavy enterprise tools.
            </p>

            <ul className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-3 py-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-900 dark:text-slate-100" />
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsHowItWorksOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <HelpCircle className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>See how it works</span>
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                No credit card required · Start in seconds · Ready for Supabase
                sync
              </span>
            </div>
          </section>

          {/* Right / Bottom Section: Auth Card */}
          <section className="lg:col-span-6">
            <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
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
                        className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>
                          If an account exists for that email, we sent a
                          password reset link.
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={exitResetMode}
                        className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition-colors hover:bg-slate-800 dark:hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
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
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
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
                              setResetErrors((prev) => ({
                                ...prev,
                                email: '',
                              }));
                            }
                            if (resetFormError) setResetFormError('');
                          }}
                          placeholder="you@example.com"
                          className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                            resetErrors.email
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-slate-900'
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
                        className="mt-2 w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition-colors hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                      >
                        {isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}
                      </button>

                      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                        <button
                          type="button"
                          onClick={exitResetMode}
                          className="font-medium text-slate-900 dark:text-slate-100 underline hover:text-slate-700"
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
                className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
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
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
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
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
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
                      className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
                      role="radiogroup"
                      aria-label="Account type"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={accountType === 'individual'}
                        onClick={() => handleSwitchAccountType('individual')}
                        className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          accountType === 'individual'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <User className="h-4 w-4 shrink-0" />
                        <span>Individual</span>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={accountType === 'company'}
                        onClick={() => handleSwitchAccountType('company')}
                        className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          accountType === 'company'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Building2 className="h-4 w-4 shrink-0" />
                        <span>Company</span>
                      </button>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="signup-fullname"
                      className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      {accountType === 'company'
                        ? 'Full Name (Account Owner)'
                        : 'Full Name'}
                    </label>
                    <input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => handleFullNameChange(e.target.value)}
                      placeholder={
                        accountType === 'company'
                          ? 'e.g., Jordan Kim'
                          : 'e.g., Alex Rivera'
                      }
                      className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                        signUpErrors.fullName
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                    {signUpErrors.fullName && (
                      <p
                        className="mt-1 text-xs font-medium text-rose-600"
                        role="alert"
                      >
                        {signUpErrors.fullName}
                      </p>
                    )}
                  </div>

                  {/* Workspace Name / Company Name */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="signup-workspace"
                        className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                      >
                        {accountType === 'company'
                          ? 'Company / Workspace Name'
                          : 'Workspace Name'}
                      </label>
                      {accountType === 'individual' &&
                        suggestedPersonalWorkspace &&
                        workspaceName !== suggestedPersonalWorkspace && (
                          <button
                            type="button"
                            onClick={() => {
                              setWorkspaceName(suggestedPersonalWorkspace);
                              setWorkspaceManuallyEdited(false);
                              if (signUpErrors.workspaceName) {
                                setSignUpErrors((prev) => ({
                                  ...prev,
                                  workspaceName: '',
                                }));
                              }
                            }}
                            className="text-xs font-medium text-slate-500 dark:text-slate-400 underline hover:text-slate-900 dark:hover:text-white"
                          >
                            Use &ldquo;{suggestedPersonalWorkspace}&rdquo;
                          </button>
                        )}
                    </div>
                    <input
                      id="signup-workspace"
                      type="text"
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
                            "e.g., Alex's Workspace"
                      }
                      className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                        signUpErrors.workspaceName
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                    {signUpErrors.workspaceName && (
                      <p
                        className="mt-1 text-xs font-medium text-rose-600"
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
                          className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                            signUpErrors.companySize
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-slate-900'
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
                          className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                            signUpErrors.role
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-slate-200 focus:border-slate-900'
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
                      autoComplete="email"
                      value={signUpEmail}
                      onChange={(e) => {
                        setSignUpEmail(e.target.value);
                        if (signUpErrors.email) {
                          setSignUpErrors((prev) => ({ ...prev, email: '' }));
                        }
                      }}
                      placeholder={
                        accountType === 'company'
                          ? 'jordan@company.com'
                          : 'alex@example.com'
                      }
                      className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                        signUpErrors.email
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                    {signUpErrors.email && (
                      <p
                        className="mt-1 text-xs font-medium text-rose-600"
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
                        className={`w-full rounded-lg border bg-white dark:bg-slate-900 py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                          signUpErrors.password
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-slate-200 focus:border-slate-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignUpPassword((prev) => !prev)}
                        aria-label={
                          showSignUpPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700"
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
                        className="mt-1 text-xs font-medium text-rose-600"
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
                          checked={acceptedLegal}
                          aria-required="true"
                          aria-invalid={Boolean(signUpErrors.acceptedLegal)}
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
                        <span className="min-w-0 sm:whitespace-nowrap">
                          I agree to the{' '}
                          <a
                            href="/terms"
                            onClick={(e) => {
                              if (
                                e.metaKey ||
                                e.ctrlKey ||
                                e.shiftKey ||
                                e.altKey ||
                                e.button !== 0 ||
                                !onNavigateLegal
                              ) {
                                return;
                              }
                              e.preventDefault();
                              onNavigateLegal('/terms');
                            }}
                            className="whitespace-nowrap font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700 dark:text-white dark:hover:text-slate-200"
                          >
                            Terms of Service
                          </a>{' '}
                          and{' '}
                          <a
                            href="/privacy"
                            onClick={(e) => {
                              if (
                                e.metaKey ||
                                e.ctrlKey ||
                                e.shiftKey ||
                                e.altKey ||
                                e.button !== 0 ||
                                !onNavigateLegal
                              ) {
                                return;
                              }
                              e.preventDefault();
                              onNavigateLegal('/privacy');
                            }}
                            className="whitespace-nowrap font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700 dark:text-white dark:hover:text-slate-200"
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
                    disabled={isSubmitting || !registrationEnabled}
                    className="mt-2 w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition-colors hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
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
                      className="font-medium text-slate-900 dark:text-slate-100 underline hover:text-slate-700"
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
                          setLoginErrors((prev) => ({ ...prev, email: '' }));
                        }
                        if (loginFormError) setLoginFormError('');
                      }}
                      placeholder="you@example.com"
                      className={`mt-1.5 w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                        loginErrors.email
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-200 focus:border-slate-900'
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
                        className="text-xs font-medium text-slate-600 dark:text-slate-400 underline hover:text-slate-900 dark:hover:text-white"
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
                        className={`w-full rounded-lg border bg-white dark:bg-slate-900 py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                          loginErrors.password
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-slate-200 focus:border-slate-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                          showLoginPassword ? 'Hide password' : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700"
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
                    className="mt-2 w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition-colors hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    {isSubmitting ? 'Logging In...' : 'Log In'}
                  </button>

                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                    New to PlanaDeck Studio?{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('signup')}
                      className="font-medium text-slate-900 dark:text-slate-100 underline hover:text-slate-700"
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

      {/* Fixed Bottom Footer */}
      <footer className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 bg-[#FAFAFA]/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              © 2026 PlanaDeck Studio
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <a
              href="mailto:support@planadeck.studio"
              className="underline hover:text-slate-900 dark:hover:text-white"
            >
              support@planadeck.studio
            </a>
          </div>

          <nav aria-label="Legal" className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { path: '/terms', label: 'Terms of Service' },
                { path: '/privacy', label: 'Privacy Policy' },
              ] as const
            ).map((link, idx) => (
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
                  onClick={(e) => {
                    if (
                      !onNavigateLegal ||
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onNavigateLegal(link.path);
                  }}
                  className="underline hover:text-slate-900 dark:hover:text-white"
                >
                  {link.label}
                </a>
              </React.Fragment>
            ))}
          </nav>
        </div>
      </footer>

      {/* How It Works & FAQ Modal */}
      {isHowItWorksOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
          onClick={() => setIsHowItWorksOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-it-works-modal-title"
        >
          <div
            className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Modal Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 sm:px-8 dark:border-slate-800">
              <div>
                <h2
                  id="how-it-works-modal-title"
                  className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                >
                  How PlanaDeck Studio works
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Start free for 7 days, run calm Project &amp; Product boards,
                  and unlock lifetime access anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHowItWorksOpen(false)}
                aria-label="Close modal"
                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="overflow-y-auto px-6 py-5 sm:px-8 sm:py-6">
              {/* 3-Step How It Works */}
              <section aria-label="How it works">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  3-Step Guide
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {HOW_IT_WORKS.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500">
                        {item.step}
                      </div>
                      <div className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3 Collapsible FAQ Accordions */}
              <section
                aria-label="Frequently asked questions"
                className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Frequently Asked Questions
                </div>
                <div className="mt-3 space-y-2.5">
                  {FAQS.map((faq, index) => {
                    const isOpen = openFaqIndex === index;
                    const panelId = `faq-panel-${index}`;
                    return (
                      <div
                        key={faq.question}
                        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/40"
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() =>
                            setOpenFaqIndex((prev) =>
                              prev === index ? null : index
                            )
                          }
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        >
                          <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-500 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        <div
                          id={panelId}
                          className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                            isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                          }`}
                        >
                          <div className="overflow-hidden">
                            <p className="border-t border-slate-100 px-4 pt-2.5 pb-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800/80 dark:text-slate-400">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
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
    <div className="min-h-screen overflow-x-hidden bg-[#FAFAFA] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          <BrandMark size={28} />
          <span>PlanaDeck Studio</span>
        </div>

        <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8">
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
                  className={`w-full rounded-lg border bg-white dark:bg-slate-900 py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                    errors.password
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700"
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
                  className={`w-full rounded-lg border bg-white dark:bg-slate-900 py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/15 ${
                    errors.confirmPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700"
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
              className="mt-2 w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 transition-colors hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>

            {onCancel && (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={onCancel}
                  className="font-medium text-slate-900 dark:text-slate-100 underline hover:text-slate-700"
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
