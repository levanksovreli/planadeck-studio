import React from 'react';
import { ArrowRight, Check, FolderKanban, Sparkles } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

type PublicPath = '/login' | '/signup' | '/terms' | '/privacy' | '/refund';

interface WelcomeLandingViewProps {
  onNavigate: (path: PublicPath) => void;
}

const LEGAL_LINKS: ReadonlyArray<{
  path: '/terms' | '/privacy' | '/refund';
  label: string;
}> = [
  { path: '/terms', label: 'Terms of Service' },
  { path: '/privacy', label: 'Privacy Policy' },
  { path: '/refund', label: 'Refund & Cancellation' },
];

export function WelcomeLandingView({ onNavigate }: WelcomeLandingViewProps) {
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
      {/* Top Navigation Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-5 sm:px-8">
        <div className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          <BrandMark size={26} />
          <span>PlanaDeck Studio</span>
        </div>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm"
        >
          <a
            href="#what-it-does"
            className="hidden sm:inline-block font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            What It Does
          </a>
          <a
            href="#pricing"
            className="hidden sm:inline-block font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            Pricing
          </a>
          <ThemeToggle compact />
          <a
            href="/login"
            onClick={(e) => handleNavClick(e, '/login')}
            className="font-medium text-slate-700 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            Sign In
          </a>
          <a
            href="/signup"
            onClick={(e) => handleNavClick(e, '/signup')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </a>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 sm:px-8 sm:py-16">
        {/* Hero Section */}
        <section className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span>7-day free trial · No card required</span>
          </div>

          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance] dark:text-white">
            Project and product management, simplified.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            PlanaDeck Studio is a focused workspace for builders, product
            managers, and solo operators who want to run Kanban boards, Scrum
            sprints, and Product Discovery without heavy enterprise clutter.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/signup"
              onClick={(e) => handleNavClick(e, '/signup')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:outline-slate-200"
            >
              <span>Start 7-Day Free Trial</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </a>
            <a
              href="/login"
              onClick={(e) => handleNavClick(e, '/login')}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:text-white"
            >
              Sign In
            </a>
          </div>
        </section>

        {/* What We Do (Two Focused Tracks) */}
        <section id="what-it-does" className="mt-14 sm:mt-16 scroll-mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            What PlanaDeck Studio Does
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                <FolderKanban className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span>Project Management</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Minimal Kanban boards with customizable columns, list &amp;
                analytics views, CSV export, and full Scrum sprint planning with
                backlog management.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span>Product Management</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Structured Product Discovery workflows and customizable product
                boards built for clarity and fast execution.
              </p>
            </div>
          </div>
        </section>

        {/* Simple Transparent Pricing Strip */}
        <section id="pricing" className="mt-12 sm:mt-14 scroll-mt-8">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Solo Lifetime License
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    7-day free trial
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    $49 one-time payment
                  </strong>{' '}
                  after your 7-day free trial — no card required to start, no
                  recurring subscription fees.
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>All 4 board types included</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Analytics &amp; CSV export</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Cloud sync &amp; Solo updates</span>
                  </span>
                </div>
                <p className="pt-1 text-xs text-slate-500 dark:text-slate-400">
                  Team &amp; Company multi-user plans are{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Coming Soon
                  </span>
                  .
                </p>
              </div>

              <div className="shrink-0">
                <a
                  href="/signup"
                  onClick={(e) => handleNavClick(e, '/signup')}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <span>Open Studio</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Public Footer */}
      <footer className="mx-auto w-full max-w-5xl px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-2.5">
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
                  className="transition-colors hover:text-slate-900 dark:hover:text-white"
                >
                  {link.label}
                </a>
              </React.Fragment>
            ))}
          </nav>

          <a
            href="mailto:support@planadeckstudio.com"
            className="transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            support@planadeckstudio.com
          </a>
        </div>
      </footer>
    </div>
  );
}
