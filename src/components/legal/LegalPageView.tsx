import React, { useEffect } from 'react';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

export type LegalRoute = 'terms' | 'privacy' | 'refunds';

export function resolveLegalRoute(pathname: string): LegalRoute | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/terms') return 'terms';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/refunds') return 'refunds';
  return null;
}

interface LegalPageViewProps {
  route: LegalRoute;
  onNavigate: (path: '/' | '/terms' | '/privacy' | '/refunds') => void;
}

const EFFECTIVE_DATE = 'December 5, 2026';

export function LegalPageView({ route, onNavigate }: LegalPageViewProps) {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [route]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: '/' | '/terms' | '/privacy' | '/refunds'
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
    <div className="min-h-screen overflow-x-hidden bg-[#FAFAFA] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs dark:border-white/[0.08] dark:bg-slate-950/95">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <BrandMark size={18} />
            <span>Back to PlanaDeck Studio</span>
          </a>

          <div className="flex items-center gap-2">
            <nav
              aria-label="Legal documents"
              className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800"
            >
              <a
                href="/terms"
                onClick={(e) => handleLinkClick(e, '/terms')}
                aria-current={route === 'terms' ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                  route === 'terms'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Terms
              </a>
              <a
                href="/privacy"
                onClick={(e) => handleLinkClick(e, '/privacy')}
                aria-current={route === 'privacy' ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                  route === 'privacy'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Privacy
              </a>
              <a
                href="/refunds"
                onClick={(e) => handleLinkClick(e, '/refunds')}
                aria-current={route === 'refunds' ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                  route === 'refunds'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Refunds
              </a>
            </nav>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      {/* Main Document Content */}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <article className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-10 dark:border-white/[0.08] dark:bg-slate-900 [&_h1]:dark:text-white [&_h2]:dark:text-slate-100 [&_h3]:dark:text-slate-100 [&_li]:dark:text-slate-300 [&_strong]:dark:text-slate-100 [&_a]:dark:text-slate-200 [&_a]:dark:hover:text-white">
          {route === 'terms' && (
            <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="border-b border-slate-200/80 pb-6 dark:border-white/[0.08]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PlanaDeck Studio · Legal
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Terms of Service
                </h1>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Effective Date: {EFFECTIVE_DATE}
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Operator Identity &amp; Agreement
                </h2>
                <p>
                  PlanaDeck Studio (&ldquo;Service&rdquo;) is operated by{' '}
                  <strong>Individual Entrepreneur Levan Ksovreli</strong>,
                  established and operating from <strong>Tbilisi, Georgia</strong>.
                  You can reach us at{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>
                  .
                </p>
                <p>
                  By creating an account or using PlanaDeck Studio, you agree to
                  these Terms of Service, our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Privacy Policy
                  </a>
                  , and our{' '}
                  <a
                    href="/refunds"
                    onClick={(e) => handleLinkClick(e, '/refunds')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Refund Policy
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. 7-Day Free Trial
                </h2>
                <p>
                  Every new account includes a <strong>7-day (168-hour) free trial</strong>{' '}
                  beginning at account registration, with no upfront payment
                  method required. During the 7-day trial, you have full access
                  to create and edit boards, tickets, sprints, discovery items,
                  analytics, and CSV exports.
                </p>
                <p>
                  You will never be automatically billed at the end of your
                  trial. If you choose not to purchase a license after 168
                  hours, creating and editing boards or items is disabled while
                  your existing boards remain viewable and exportable to CSV.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Founding Lifetime License ($49 / $149) &amp; Scope
                </h2>
                <p>
                  Continued creation and editing after the 7-day free trial
                  requires purchasing a{' '}
                  <strong>Founding Lifetime License</strong> (a one-time
                  payment—plus any applicable local taxes collected at checkout
                  by our Merchant of Record—with zero recurring subscription
                  fees):
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Founding Lifetime Access ($49 one-time — first 50 licenses, regularly $99):</strong>{' '}
                    Covers <strong>1 collaborator (your personal workspace)</strong>{' '}
                    across all Project Management (Minimal Kanban, Scrum Board)
                    and Product Management (Discovery, Custom Product Board)
                    workflows, including unlimited tickets, analytics, and
                    visual/CSV exports.
                  </li>
                  <li>
                    <strong>Founding Company Lifetime Access ($149 one-time, regularly $249):</strong>{' '}
                    Covers <strong>up to 10 collaborators in a shared company workspace</strong>{' '}
                    across all Project Management and Product Management
                    workflows.
                  </li>
                  <li>
                    <strong>Non-Transferable Credentials:</strong> Individual
                    personal licenses are tied to a single collaborator account,
                    are non-transferable, and may not be shared across multiple
                    people using shared login credentials.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Definition of &ldquo;Lifetime&rdquo;
                </h2>
                <p>
                  &ldquo;Lifetime&rdquo; and &ldquo;Lifetime Access&rdquo; refer
                  strictly to the{' '}
                  <strong>
                    active service lifetime of PlanaDeck Studio
                  </strong>{' '}
                  as operated and maintained by Individual Entrepreneur Levan
                  Ksovreli—covering both{' '}
                  <strong>Founding Lifetime Access (1 collaborator)</strong> and{' '}
                  <strong>
                    Founding Company Lifetime Access (up to 10 collaborators)
                  </strong>
                  —not the personal lifetime of the purchaser or an
                  unconditional guarantee of perpetual service availability.
                  Should PlanaDeck Studio ever be discontinued, we will provide
                  reasonable advance notice (at least 60 days where practicable)
                  so you can download all of your workspace data via CSV export.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Acceptable Use, User Content &amp; Prohibited Sensitive Data
                </h2>
                <p>
                  You agree to use PlanaDeck Studio lawfully and responsibly.
                  You must not:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Upload or store content that is unlawful, defamatory,
                    infringing on third-party intellectual property, or harmful;
                  </li>
                  <li>
                    Store{' '}
                    <strong>
                      regulated sensitive, medical, or payment-card data
                    </strong>{' '}
                    in free-text fields (including protected health/medical
                    records, raw credit/debit card numbers or CVV codes, bank
                    account credentials, or government-issued identification
                    numbers);
                  </li>
                  <li>
                    Attempt to disrupt, scrape, overload, bypass access
                    controls, or reverse-engineer the Service or its underlying
                    infrastructure.
                  </li>
                </ul>
                <p>
                  <strong>User Content, Attachments &amp; External Links:</strong>{' '}
                  You are solely responsible for all content you create, upload,
                  or reference in your workspace, including uploaded ticket
                  attachments and external links. You represent that you have
                  the necessary rights to store any uploaded attachments and
                  that external links do not direct to unlawful, deceptive, or
                  malicious resources. PlanaDeck Studio does not review,
                  endorse, or assume responsibility for third-party websites or
                  content accessed via external links.
                </p>
                <p>
                  We reserve the right to suspend or terminate accounts that
                  materially violate these acceptable use rules.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Intellectual Property
                </h2>
                <p>
                  <strong>Your Content:</strong> You retain full ownership of all
                  workspace names, board structures, tickets, sprint data,
                  discovery notes, custom fields, and exported CSV files you
                  create in PlanaDeck Studio. You grant us only the limited
                  technical right necessary to host, store, back up, and display
                  your content back to you.
                </p>
                <p>
                  <strong>Our Service:</strong> Individual Entrepreneur Levan
                  Ksovreli retains all rights, title, and interest in and to the
                  PlanaDeck Studio application, source code, interface design,
                  documentation, and branding.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  7. Disclaimer &amp; Limitation of Liability
                </h2>
                <p>
                  PlanaDeck Studio is provided on an &ldquo;as is&rdquo; and
                  &ldquo;as available&rdquo; basis without warranties of
                  uninterrupted uptime or fitness for a specialized regulated
                  purpose. We encourage periodic CSV backups of critical
                  project data.
                </p>
                <p>
                  To the maximum extent permitted by applicable law, neither
                  PlanaDeck Studio nor Individual Entrepreneur Levan Ksovreli
                  shall be liable for any indirect, incidental, special,
                  consequential, or lost-profit damages. Our total aggregate
                  liability for all claims relating to the Service is strictly{' '}
                  <strong>
                    capped at the amount you actually paid for your PlanaDeck
                    Studio license ($49 USD solo / $149 USD company, or $0 if
                    using the free trial)
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  8. Governing Law &amp; Contact
                </h2>
                <p>
                  These Terms are governed by the laws of Georgia, without
                  limiting any mandatory statutory consumer rights that apply in
                  your jurisdiction when purchasing through our Merchant of
                  Record. For questions regarding these Terms, contact{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {route === 'privacy' && (
            <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="border-b border-slate-200/80 pb-6 dark:border-white/[0.08]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PlanaDeck Studio · Legal
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Privacy Policy
                </h1>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Effective Date: {EFFECTIVE_DATE}
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Who We Are
                </h2>
                <p>
                  PlanaDeck Studio is operated by{' '}
                  <strong>Individual Entrepreneur Levan Ksovreli</strong>,
                  based in <strong>Tbilisi, Georgia</strong>. If you have any
                  privacy questions or data requests, email{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Data We Collect
                </h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Account &amp; Profile Data:</strong> Your full name,
                    email address, hashed authentication credentials, account
                    type (Individual or Company), workspace name, optional
                    company size and role/title, trial start timestamp, and
                    license status.
                  </li>
                  <li>
                    <strong>Workspace Boards &amp; Tickets:</strong> The boards,
                    columns/stages, Kanban tickets, Scrum backlog and sprint
                    items, Discovery insights, custom tags/fields, uploaded
                    ticket attachments, external links, and notes you save
                    inside your workspace.
                  </li>
                  <li>
                    <strong>Billing &amp; Payment Information:</strong> Order
                    status, receipt identifiers, and tax country confirmation
                    from our Merchant of Record.{' '}
                    <strong>
                      PlanaDeck Studio never collects, sees, or stores raw
                      credit card numbers or bank account details.
                    </strong>
                  </li>
                  <li>
                    <strong>Essential Technical Data:</strong> Authentication
                    session storage in your browser to keep you logged in and
                    standard hosting/security request logs.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. How We Use Your Data
                </h2>
                <p>We process your data strictly to:</p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Authenticate your login and persist your boards and tickets
                    across devices;
                  </li>
                  <li>
                    Manage your 7-day free trial timer and Founding Lifetime
                    License ($49 / $149) status;
                  </li>
                  <li>
                    Respond to support inquiries, data export help, or refund
                    requests;
                  </li>
                  <li>
                    Protect the security, integrity, and reliability of the
                    Service.
                  </li>
                </ul>
                <p>
                  We do <strong>not</strong> sell your personal data, rent
                  customer lists, or train third-party advertising profiles on
                  your workspace boards.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Subprocessors &amp; Data Hosting Locations
                </h2>
                <p>
                  We rely on trusted infrastructure subprocessors to operate
                  PlanaDeck Studio securely:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Supabase (Database &amp; Authentication — EU / Frankfurt, Germany):</strong>{' '}
                    Stores authentication credentials, user profiles, boards,
                    and tickets in encrypted PostgreSQL storage located in the
                    European Union (Frankfurt).
                  </li>
                  <li>
                    <strong>Vercel (Frontend Hosting &amp; Edge Network):</strong>{' '}
                    Delivers the PlanaDeck Studio web application over HTTPS.
                  </li>
                  <li>
                    <strong>Merchant of Record Billing Processor:</strong>{' '}
                    Processes the $49 / $149 one-time checkout, handles global sales
                    tax/VAT compliance, issues receipts, and processes payment
                    methods without exposing raw card details to PlanaDeck
                    Studio.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. CSV Data Export &amp; Portability
                </h2>
                <p>
                  Your workspace data belongs to you. You can export individual
                  boards or use the{' '}
                  <strong>&ldquo;Download My Data (CSV)&rdquo;</strong> option in
                  your account menu at any time—including after your 7-day free
                  trial has ended—to obtain a clean, structured CSV copy of your
                  workspace items.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Your Rights (Access, Export &amp; Permanent Deletion)
                </h2>
                <p>
                  You have the right to access, update, export, or request
                  permanent deletion of your account and all associated boards
                  and tickets stored in Supabase.
                </p>
                <p>
                  To request permanent account and cloud data deletion, send an
                  email from your registered account address to{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>
                  . Deletion requests are completed within 30 days (and
                  typically within 3–5 business days), except for minimal
                  invoicing records required to be retained by our Merchant of
                  Record for tax compliance.
                </p>
              </section>
            </div>
          )}

          {route === 'refunds' && (
            <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="border-b border-slate-200/80 pb-6 dark:border-white/[0.08]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PlanaDeck Studio · Legal
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Refund Policy
                </h1>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Effective Date: {EFFECTIVE_DATE}
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-950/35 dark:text-emerald-200">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <div className="text-sm">
                  <div className="font-semibold dark:text-emerald-200">
                    7-day free trial + 14-day refund window
                  </div>
                  <p className="mt-0.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-300/85">
                    Try PlanaDeck Studio free for 7 full days before paying
                    anything, backed by a straightforward 14-day refund policy
                    on your Founding Lifetime License ($49 / $149) purchase.
                  </p>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Full 7-Day Free Trial Before Any Charge
                </h2>
                <p>
                  Every PlanaDeck Studio account starts with a{' '}
                  <strong>7-day (168-hour) free trial</strong> with no credit
                  card required upfront. You can test Minimal Kanban, Scrum
                  sprints, Discovery boards, Custom Product Boards, analytics,
                  and visual/CSV exports thoroughly before deciding whether to
                  purchase a Founding Lifetime License—either{' '}
                  <strong>
                    Founding Lifetime Access ($49 one-time, first 50 licenses —
                    regularly $99, 1 collaborator)
                  </strong>{' '}
                  or{' '}
                  <strong>
                    Founding Company Lifetime Access ($149 one-time, regularly
                    $249, up to 10 collaborators)
                  </strong>
                  —valid for the active service lifetime of PlanaDeck Studio.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. 14-Day Refund Window on Founding Lifetime Purchases
                </h2>
                <p>
                  If you purchase a{' '}
                  <strong>Founding Lifetime License ($49 or $149)</strong> and
                  find within <strong>14 calendar days</strong> of your purchase
                  date that PlanaDeck Studio does not fit your workflow, you are
                  eligible for a full refund in accordance with standard
                  Merchant of Record review and consumer protection rules.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. How to Request a Refund
                </h2>
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>
                    Send an email to{' '}
                    <a
                      href="mailto:support@planadeck.studio"
                      className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                    >
                      support@planadeck.studio
                    </a>{' '}
                    within 14 calendar days of your purchase.
                  </li>
                  <li>
                    Include the <strong>email address</strong> used on your
                    PlanaDeck Studio account (and your Merchant of Record
                    receipt or order number, if available).
                  </li>
                  <li>
                    Before your license is deactivated, you may use{' '}
                    <strong>Download My Data (CSV)</strong> to export any boards
                    or tickets you wish to keep.
                  </li>
                </ol>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Refund Processing Timeframes
                </h2>
                <p>
                  We review and initiate eligible refund requests promptly
                  (typically within 1–2 business days) through our Merchant of
                  Record billing processor. Once issued, refunds generally
                  appear on your original payment method within{' '}
                  <strong>5–10 business days</strong>, depending on your bank or
                  card provider&rsquo;s settlement schedule.
                </p>
              </section>
            </div>
          )}

          {/* Document Footer */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-white/[0.08] dark:text-slate-400">
            <div>
              PlanaDeck Studio · Operated by Individual Entrepreneur Levan
              Ksovreli · Tbilisi, Georgia
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="mailto:support@planadeck.studio"
                className="inline-flex items-center gap-2 font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span>support@planadeck.studio</span>
              </a>
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white transition-colors duration-150 hover:bg-slate-800 dark:bg-slate-100 dark:!text-slate-900 dark:hover:bg-white dark:hover:!text-slate-950"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to PlanaDeck Studio</span>
              </a>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
