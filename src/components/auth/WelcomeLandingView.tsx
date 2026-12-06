import React, { useState } from 'react';
import { ArrowRight, Check, FolderKanban, Lock, Sparkles } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

type PublicPath = '/login' | '/signup' | '/terms' | '/privacy' | '/refund';
type WelcomeTab = 'overview' | 'what_it_does' | 'pricing';

interface WelcomeLandingViewProps {
  onNavigate: (path: PublicPath) => void;
}

const WELCOME_TABS: ReadonlyArray<{ id: WelcomeTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'what_it_does', label: 'What It Does' },
  { id: 'pricing', label: 'Pricing' },
];

const LEGAL_LINKS: ReadonlyArray<{
  path: '/terms' | '/privacy' | '/refund';
  label: string;
}> = [
  { path: '/terms', label: 'Terms of Service' },
  { path: '/privacy', label: 'Privacy Policy' },
  { path: '/refund', label: 'Refund & Cancellation' },
];

export function WelcomeLandingView({ onNavigate }: WelcomeLandingViewProps) {
  const [activeTab, setActiveTab] = useState<WelcomeTab>('overview');

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: PublicPath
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
    onNavigate(path);
  };

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Ultra-Clean Top Header */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <div className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          <BrandMark size={26} />
          <span>PlanaDeck Studio</span>
        </div>

        <nav aria-label="Account" className="flex items-center gap-2.5 sm:gap-4">
          <a
            href="/login"
            onClick={(e) => handleNavClick(e, '/login')}
            className="inline-flex min-h-[40px] items-center rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Sign In
          </a>
          <a
            href="/signup"
            onClick={(e) => handleNavClick(e, '/signup')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:hover:text-slate-950"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </a>
        </nav>
      </header>

      {/* Main Content with Tabbed Information Panels */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-12">
        <div className="space-y-5">
          {/* Clean Horizontal Tab Bar (matching LegalPageView pattern) */}
          <div className="flex items-center">
            <div
              role="tablist"
              aria-label="PlanaDeck Studio overview"
              className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-xs sm:text-sm dark:bg-slate-800"
            >
              {WELCOME_TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`welcome-tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls={`welcome-panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Tab Panel */}
          <section
            role="tabpanel"
            id={`welcome-panel-${activeTab}`}
            aria-labelledby={`welcome-tab-${activeTab}`}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-10 dark:border-white/[0.08] dark:bg-slate-900"
          >
            {activeTab === 'overview' && (
              <div className="max-w-2xl space-y-5">
                <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  7-day free trial · No card required
                </div>

                <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance] dark:text-white">
                  Project and product management, simplified.
                </h1>

                <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                  PlanaDeck Studio is built for solo builders, product managers,
                  and operators tired of enterprise clutter—giving you calm,
                  focused Kanban boards, Scrum sprints, and Product Discovery in
                  one clean studio.
                </p>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                  <a
                    href="/signup"
                    onClick={(e) => handleNavClick(e, '/signup')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 hover:text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:hover:text-slate-950"
                  >
                    <span>Start 7-Day Free Trial</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </a>
                  <a
                    href="/login"
                    onClick={(e) => handleNavClick(e, '/login')}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
                  >
                    Sign In
                  </a>
                </div>
              </div>
            )}

            {activeTab === 'what_it_does' && (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Two focused tracks, zero bloat
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Choose the right board structure for shipping tasks or
                    validating product ideas.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center gap-2.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      <FolderKanban className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>Project Management</span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      Minimal Kanban boards with customizable columns, list
                      &amp; analytics views, CSV export, and full Scrum sprint
                      planning with backlog management.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center gap-2.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      <Sparkles className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>Product Management</span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      Structured Product Discovery workflows and customizable
                      product boards built for clarity and fast execution.
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <a
                    href="/signup"
                    onClick={(e) => handleNavClick(e, '/signup')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 hover:text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:hover:text-slate-950"
                  >
                    <span>Open Studio</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </a>
                </div>
              </div>
            )}

            {activeTab === 'pricing' && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end dark:border-slate-800">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Solo Lifetime License
                      </span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        7-day free trial
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      No card required to start. Pay once after your trial — no
                      recurring subscription fees.
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1.5 shrink-0">
                    <span className="font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      $49
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      one-time
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Included in Solo
                    </div>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Kanban, Scrum, Discovery &amp; Custom boards</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Sprint planning, analytics &amp; CSV export</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Cloud sync &amp; all future Solo updates</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>7-day free trial — no card required</span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 opacity-80 dark:border-slate-800 dark:bg-slate-800/25">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                          <span>Team &amp; Company Plans</span>
                        </span>
                        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Coming Soon
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        Multi-user studios, shared team boards, and seat
                        expansion tiers are currently locked while we focus on
                        Solo operators.
                      </p>
                    </div>
                    <div className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
                      All Solo purchases are final after the 7-day free trial.
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="/signup"
                    onClick={(e) => handleNavClick(e, '/signup')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 hover:text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:hover:text-slate-950"
                  >
                    <span>Start 7-Day Free Trial</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </a>
                  <a
                    href="/login"
                    onClick={(e) => handleNavClick(e, '/login')}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
                  >
                    Sign In
                  </a>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Public Footer with Theme Switcher */}
      <footer className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-white/10 dark:text-slate-400">
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5"
          >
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
                  onClick={(e) => handleNavClick(e, link.path)}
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
            <ThemeToggle compact />
          </div>
        </div>
      </footer>
    </div>
  );
}
