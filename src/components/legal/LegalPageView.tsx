import React, { useEffect } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import {
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_VERSION,
  TERMS_VERSION,
} from '../../types/auth';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

export type LegalRoute = 'terms' | 'privacy' | 'refund-policy';
export type LegalPath = '/' | '/terms' | '/privacy' | '/refund-policy';

export function resolveLegalRoute(pathname: string): LegalRoute | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/terms') return 'terms';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/refund-policy') return 'refund-policy';
  return null;
}

interface LegalPageViewProps {
  route: LegalRoute;
  onNavigate: (path: LegalPath) => void;
}

export function LegalPageView({ route, onNavigate }: LegalPageViewProps) {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [route]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: LegalPath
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
                href="/refund-policy"
                onClick={(e) => handleLinkClick(e, '/refund-policy')}
                aria-current={route === 'refund-policy' ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                  route === 'refund-policy'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Refund Policy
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
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Effective Date: {LEGAL_EFFECTIVE_DATE}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Version {TERMS_VERSION}
                  </span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Operator Identity &amp; Binding Agreement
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
                  By registering an account, checking the agreement box, or
                  accessing PlanaDeck Studio, you enter into a binding agreement
                  governed by these Terms of Service and our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Eligibility &amp; Account Responsibility
                </h2>
                <p>
                  You must be at least 18 years old (or the age of legal
                  majority in your jurisdiction) and legally capable of entering
                  into a binding contract to use the Service. If you register on
                  behalf of a company or team, you represent and warrant that
                  you have full authority to bind that organization to these
                  Terms.
                </p>
                <p>
                  You are responsible for maintaining the confidentiality of your
                  login credentials, providing accurate registration details, and
                  all activity occurring under your account or workspace.
                  Individual credentials may not be shared across multiple
                  people to circumvent seat limits.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. 3-Day Free Trial
                </h2>
                <p>
                  Every new account includes a <strong>3-day free trial</strong>{' '}
                  beginning at account registration, with no upfront payment
                  method required. During the 3-day trial, you have full access
                  to create and edit boards, tickets, sprints, discovery items,
                  analytics, and CSV exports.
                </p>
                <p>
                  You will never be automatically billed at the end of your
                  trial. If you choose not to purchase a license after the
                  trial, creating and editing boards or items is paused while
                  your existing boards remain viewable and exportable to CSV.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. One-Time Lifetime License, Payments &amp; Refunds
                </h2>
                <p>
                  Continued creation and editing after the 3-day free trial
                  requires purchasing a{' '}
                  <strong>$100 One-Time Lifetime License</strong> (plus any
                  applicable local sales tax or VAT calculated and collected at
                  checkout) with <strong>no recurring subscription fees</strong>.
                  The Lifetime License includes up to <strong>5 seats</strong>,
                  unlimited boards across all Project Management (Kanban with
                  customizable columns, analytics &amp; CSV export; Scrum
                  backlog &amp; sprint planning) and Product Management
                  (Discovery &amp; custom workflows), and unlimited CSV exports.
                </p>
                <p>
                  <strong>Merchant of Record Reseller:</strong> All payments,
                  tax calculation, invoicing, and receipts are processed by our{' '}
                  <strong>Merchant of Record reseller</strong>, who acts as the
                  authorized reseller of PlanaDeck Studio licenses. PlanaDeck
                  Studio never receives or stores your raw payment card details.
                </p>
                <p>
                  <strong>Active Service Lifetime &amp; Seat Limits:</strong>{' '}
                  &ldquo;Lifetime&rdquo; refers strictly to the{' '}
                  <strong>active commercial service lifetime</strong> of
                  PlanaDeck Studio as operated by Individual Entrepreneur Levan
                  Ksovreli, tied to your account&rsquo;s 5-seat limit, and not
                  to the personal lifetime of the purchaser or an unconditional
                  guarantee of perpetual availability.
                </p>
                <p>
                  <strong>14-Day Refund Policy:</strong> Purchases are covered by
                  our{' '}
                  <a
                    href="/refund-policy"
                    onClick={(e) => handleLinkClick(e, '/refund-policy')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    14-Day Refund Policy
                  </a>
                  . You may request a full refund within 14 calendar days of
                  your purchase date by emailing{' '}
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
                  5. Acceptable Use, Prohibited Behavior &amp; Termination
                </h2>
                <p>
                  You agree to use PlanaDeck Studio lawfully and responsibly.
                  You must not:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Upload, store, or transmit content that is unlawful,
                    fraudulent, defamatory, infringing on third-party
                    intellectual property, or malicious (including malware or
                    phishing links);
                  </li>
                  <li>
                    Store{' '}
                    <strong>
                      regulated sensitive, medical, or payment-card data
                    </strong>{' '}
                    in free-text fields or attachments (including protected
                    health/medical records, raw credit/debit card numbers or CVV
                    codes, bank account credentials, or government-issued
                    identification numbers);
                  </li>
                  <li>
                    Attempt to disrupt, scrape, overload, probe, bypass access
                    controls or Row-Level Security, share credentials to evade
                    seat limits, or reverse-engineer the Service or its
                    underlying infrastructure.
                  </li>
                </ul>
                <p>
                  <strong>User Content, Attachments &amp; External Links:</strong>{' '}
                  You are solely responsible for all content, uploaded
                  attachments, and external links in your workspace. PlanaDeck
                  Studio does not review, endorse, or assume liability for
                  third-party websites or resources linked from your tickets.
                </p>
                <p>
                  <strong>Suspension &amp; Termination:</strong> We reserve the
                  right to suspend or permanently terminate accounts that
                  materially violate these Terms, engage in abusive or
                  fraudulent activity, or threaten the security or stability of
                  the Service, with or without prior notice depending on
                  severity.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Intellectual Property Ownership
                </h2>
                <p>
                  <strong>Your Content:</strong> You retain full ownership of all
                  workspace names, board structures, tickets, sprint data,
                  discovery notes, custom fields, attachments, and exported CSV
                  files you create in PlanaDeck Studio. You grant us only the
                  limited technical license necessary to host, store, process,
                  back up, and display your content to you and your authorized
                  workspace collaborators.
                </p>
                <p>
                  <strong>Our Platform:</strong> Individual Entrepreneur Levan
                  Ksovreli retains all rights, title, and interest in and to the
                  PlanaDeck Studio platform, source code, algorithms, interface
                  design, documentation, trademarks, and branding.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  7. Service Availability, Warranty Disclaimer &amp; Limitation of Liability
                </h2>
                <p>
                  <strong>No Guarantee of Uninterrupted Uptime:</strong> While
                  we strive for high reliability, PlanaDeck Studio is provided
                  on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis
                  without any SLA or warranty of uninterrupted, error-free, or
                  permanent uptime. Maintenance, third-party infrastructure
                  outages, or force majeure events may temporarily affect
                  access. Should PlanaDeck Studio ever be discontinued, we will
                  provide reasonable advance notice (at least 60 days where
                  practicable) so you can export your data via CSV. We strongly
                  encourage periodic CSV backups of critical project data.
                </p>
                <p>
                  <strong>Disclaimer &amp; Liability Cap:</strong> To the
                  fullest extent permitted by applicable law, we disclaim all
                  implied warranties of merchantability, fitness for a
                  particular purpose, and non-infringement. Neither PlanaDeck
                  Studio nor Individual Entrepreneur Levan Ksovreli shall be
                  liable for any indirect, incidental, special, consequential,
                  data-loss, or lost-profit damages. Our total aggregate
                  liability for all claims arising out of or relating to the
                  Service is strictly{' '}
                  <strong>
                    capped at the amount you actually paid for your PlanaDeck
                    Studio license (or $0 if using the free trial)
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  8. Governing Law, Dispute Resolution &amp; Contact
                </h2>
                <p>
                  These Terms are governed by and construed in accordance with
                  the laws of <strong>Georgia</strong>, without regard to
                  conflict-of-law principles and without limiting any mandatory,
                  non-waivable statutory consumer protections applicable in your
                  jurisdiction. Any dispute arising out of or in connection with
                  these Terms shall first be addressed in good faith by
                  contacting us at{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>
                  ; if unresolved within 30 days, disputes shall be submitted to
                  the competent courts of <strong>Tbilisi, Georgia</strong>,
                  unless mandatory consumer law entitles you to bring claims in
                  your local courts.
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
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Effective Date: {LEGAL_EFFECTIVE_DATE}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Version {PRIVACY_VERSION}
                  </span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Data Controller &amp; Contact Details
                </h2>
                <p>
                  PlanaDeck Studio is operated by{' '}
                  <strong>Individual Entrepreneur Levan Ksovreli</strong>,
                  based in <strong>Tbilisi, Georgia</strong>, serving users
                  globally. For any privacy questions, data access/export
                  inquiries, or deletion requests, contact{' '}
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
                    <strong>Account Credentials &amp; Profile Data:</strong>{' '}
                    Your full name, email address, securely hashed
                    authentication credentials, account type (Individual or
                    Company), workspace name, optional company size and
                    role/title, trial start timestamp, and license/seat tier.
                  </li>
                  <li>
                    <strong>Workspace, Board &amp; Ticket Data:</strong> The
                    boards, columns/stages, Kanban tickets, Scrum backlog and
                    sprint items, Discovery insights, custom tags/fields,
                    uploaded ticket attachments, external links, and notes you
                    save inside your workspace.
                  </li>
                  <li>
                    <strong>Consent Timestamps &amp; Versions:</strong> Proof of
                    your explicit agreement to our Terms of Service and Privacy
                    Policy at registration, including acceptance timestamps (
                    <code className="font-mono text-xs">terms_accepted_at</code>,{' '}
                    <code className="font-mono text-xs">privacy_accepted_at</code>
                    ) and document versions (
                    <code className="font-mono text-xs">terms_version</code>,{' '}
                    <code className="font-mono text-xs">privacy_version</code>).
                  </li>
                  <li>
                    <strong>Basic Technical &amp; Diagnostic Telemetry:</strong>{' '}
                    Authentication session tokens stored in your browser to keep
                    you signed in, standard HTTP request/error logs, and basic
                    diagnostic telemetry needed to prevent abuse and keep the
                    Service reliable.
                  </li>
                  <li>
                    <strong>Billing &amp; Checkout Metadata:</strong> Order
                    status, receipt identifiers, and tax country confirmation
                    from our Merchant of Record when checkout is enabled.{' '}
                    <strong>
                      PlanaDeck Studio never collects, processes, or stores raw
                      payment card numbers, CVV codes, or bank account details
                      on our servers.
                    </strong>
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Why &amp; How We Process Your Data
                </h2>
                <p>We process your data strictly on the basis of contract performance, legal compliance, and legitimate security interests to:</p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Authenticate your account and synchronize your boards and
                    tickets across devices;
                  </li>
                  <li>
                    Enforce your 3-day free trial timer, Lifetime License tier
                    and 5-seat limit, and maintain auditable legal consent logs;
                  </li>
                  <li>
                    Respond to support inquiries, CSV export assistance, or
                    statutory consumer/privacy requests;
                  </li>
                  <li>
                    Monitor application health, diagnose errors, and protect
                    against unauthorized access or abuse.
                  </li>
                </ul>
                <p>
                  We do <strong>not</strong> sell your personal data, rent
                  customer lists, or use your workspace boards to train
                  third-party advertising or AI models.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Third-Party Infrastructure Processors
                </h2>
                <p>
                  We rely on trusted infrastructure processors to operate
                  PlanaDeck Studio securely:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Supabase (Authentication &amp; PostgreSQL Database — EU / Frankfurt, Germany):</strong>{' '}
                    Stores authentication records, user profiles, consent
                    metadata, boards, and tickets in encrypted PostgreSQL
                    storage.
                  </li>
                  <li>
                    <strong>Vercel (Frontend Hosting &amp; Edge Network):</strong>{' '}
                    Delivers the PlanaDeck Studio web application over HTTPS
                    and processes standard edge request logs.
                  </li>
                  <li>
                    <strong>Merchant of Record Checkout Provider (when enabled):</strong>{' '}
                    Processes one-time Lifetime License payments, calculates and
                    remits applicable VAT/sales tax, and issues receipts without
                    exposing raw payment card numbers to PlanaDeck Studio.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Security Measures &amp; International Data Transfers
                </h2>
                <p>
                  <strong>Security Measures:</strong> All data in transit is
                  encrypted via HTTPS/TLS, and cloud data at rest is encrypted
                  within Supabase PostgreSQL. Access to workspace boards and
                  tickets is strictly isolated per authenticated account via
                  PostgreSQL Row-Level Security (RLS) policies. No method of
                  electronic transmission or storage is 100% infallible, so we
                  also encourage periodic CSV exports of critical data.
                </p>
                <p>
                  <strong>International Data Transfers:</strong> PlanaDeck
                  Studio operates from Tbilisi, Georgia, while primary cloud
                  database infrastructure is hosted in the European Union
                  (Frankfurt, Germany) and edge hosting operates globally. By
                  using the Service, you acknowledge that your data may be
                  transferred to and processed in jurisdictions outside your
                  country of residence under appropriate technical and
                  contractual safeguards.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Data Retention, CSV Portability &amp; Instant Self-Service Deletion
                </h2>
                <p>
                  We retain your email/profile authentication record and
                  workspace data for as long as your account remains active so
                  you can view and export your boards at any time—including via{' '}
                  <strong>&ldquo;Download My Data (CSV)&rdquo;</strong> in
                  Account &amp; Settings or after a 3-day trial ends.
                </p>
                <p>
                  <strong>Instant Self-Service Account Deletion:</strong> You
                  can permanently delete your account and all associated
                  workspaces, boards, and tickets at any time directly inside
                  the app via{' '}
                  <strong>Account &amp; Settings → Data &amp; Legal → Delete Account</strong>.
                  Self-service deletion executes immediately and removes your
                  workspace data from active database storage. You may also
                  submit a privacy, export, or deletion request by emailing{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>{' '}
                  from your registered email address, except for minimal
                  billing/tax records that our Merchant of Record reseller is
                  legally required to retain.
                </p>
              </section>
            </div>
          )}

          {route === 'refund-policy' && (
            <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="border-b border-slate-200/80 pb-6 dark:border-white/[0.08]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PlanaDeck Studio · Legal
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Refund Policy
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Effective Date: {LEGAL_EFFECTIVE_DATE}</span>
                  <span aria-hidden="true">·</span>
                  <span>Operated by Individual Entrepreneur Levan Ksovreli</span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. 14-Day Refund Window
                </h2>
                <p>
                  PlanaDeck Studio offers a{' '}
                  <strong>14-day refund window from the purchase date</strong>{' '}
                  on the <strong>$100 One-Time Lifetime License</strong>. If you
                  are not satisfied with PlanaDeck Studio for any reason within
                  14 calendar days of completing your purchase, you are eligible
                  for a full refund.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. How to Request a Refund
                </h2>
                <p>
                  To request a refund, email{' '}
                  <a
                    href="mailto:support@planadeck.studio"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeck.studio
                  </a>{' '}
                  within 14 calendar days of your purchase date and include:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    The email address associated with your PlanaDeck Studio
                    account; and
                  </li>
                  <li>
                    Your order number or Merchant of Record receipt reference
                    (if available).
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Refund Processing &amp; Workspace Access
                </h2>
                <p>
                  All payments and refunds are processed by our{' '}
                  <strong>Merchant of Record reseller</strong> back to your
                  original payment method. Once approved, refunds are typically
                  settled within 5–10 business days depending on your bank or
                  card issuer.
                </p>
                <p>
                  Upon refund completion, your Lifetime License is deactivated.
                  Your existing workspace boards remain viewable and exportable
                  via <strong>Download My Data (CSV)</strong>, or you may
                  permanently delete your account at any time from Account &amp;
                  Settings.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Contact
                </h2>
                <p>
                  Questions about billing, invoices, or refunds? Reach us
                  anytime at{' '}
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
