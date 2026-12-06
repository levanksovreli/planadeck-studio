import React, { useEffect } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import {
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_VERSION,
  TERMS_VERSION,
} from '../../types/auth';
import { BrandMark } from '../BrandMark';
import { ThemeToggle } from '../ThemeToggle';

export type LegalRoute = 'terms' | 'privacy' | 'refund';
export type LegalPath = '/' | '/terms' | '/privacy' | '/refund';

export function resolveLegalRoute(pathname: string): LegalRoute | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/terms') return 'terms';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/refund' || clean === '/refunds' || clean === '/refund-policy') {
    return 'refund';
  }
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
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap sm:px-3 dark:border-white/[0.08] dark:bg-slate-900 dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <BrandMark size={18} />
            <span className="hidden sm:inline">Back to PlanaDeck Studio</span>
            <span className="sm:hidden">Back</span>
          </a>

          <nav
            aria-label="Legal documents"
            className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800"
          >
            <a
              href="/terms"
              onClick={(e) => handleLinkClick(e, '/terms')}
              aria-current={route === 'terms' ? 'page' : undefined}
              className={`min-h-[32px] inline-flex items-center rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                route === 'terms'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
              }`}
            >
              Terms
            </a>
            <a
              href="/privacy"
              onClick={(e) => handleLinkClick(e, '/privacy')}
              aria-current={route === 'privacy' ? 'page' : undefined}
              className={`min-h-[32px] inline-flex items-center rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                route === 'privacy'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
              }`}
            >
              Privacy
            </a>
            <a
              href="/refund"
              onClick={(e) => handleLinkClick(e, '/refund')}
              aria-current={route === 'refund' ? 'page' : undefined}
              className={`min-h-[32px] inline-flex items-center rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                route === 'refund'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
              }`}
            >
              Refunds
            </a>
          </nav>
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
                  1. Scope &amp; Solo MVP Service
                </h2>
                <p>
                  PlanaDeck Studio (&ldquo;Service&rdquo;) operates from{' '}
                  <strong>Tbilisi, Georgia</strong>. Contact:{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  . By registering an account, checking the agreement box, or
                  accessing the Service, you agree to these Terms of Service and
                  our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
                <p>
                  You must be at least 18 years old (or the age of legal
                  majority in your jurisdiction) to use the Service. The current
                  live MVP launch is available exclusively for individual{' '}
                  <strong>Solo</strong> accounts (1 user per account);
                  multi-user <strong>Company / Team</strong> plans are currently{' '}
                  <strong>Coming Soon</strong> and are not yet available for
                  registration or purchase.
                </p>
                <p>
                  Every new Solo account includes a{' '}
                  <strong>7-day free trial</strong> beginning at registration
                  with no upfront payment method required. Continued creation
                  and editing after the trial requires purchasing a one-time{' '}
                  <strong>Solo Lifetime License ($49)</strong> with{' '}
                  <strong>no recurring subscription fees</strong>.
                  &ldquo;Lifetime&rdquo; refers strictly to the{' '}
                  <strong>active commercial service lifetime</strong> of
                  PlanaDeck Studio and not to the personal lifetime of the
                  purchaser or an unconditional guarantee of perpetual
                  availability. If you do not purchase a license after the
                  trial, editing is paused while your existing boards remain
                  viewable and exportable to CSV.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Payments, Merchant of Record &amp; Refunds
                </h2>
                <p>
                  All payments, applicable local sales tax or VAT calculation,
                  invoicing, and receipts are processed by{' '}
                  <strong>Paddle.com</strong>, acting as our Merchant of Record,
                  and are governed by{' '}
                  <strong>Paddle&rsquo;s Buyer Terms</strong>. PlanaDeck Studio
                  never receives or stores your raw payment card numbers, CVV
                  codes, or bank account details.
                </p>
                <p>
                  Because every new Solo account includes a full-featured{' '}
                  <strong>7-day free trial</strong> prior to purchase, all
                  purchases of the $49 Solo Lifetime License are final and{' '}
                  <strong>non-refundable</strong> once completed, except where
                  required by applicable law or Paddle&rsquo;s Buyer Terms. See
                  our{' '}
                  <a
                    href="/refund"
                    onClick={(e) => handleLinkClick(e, '/refund')}
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Refund &amp; Cancellation Policy
                  </a>{' '}
                  for full details.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Acceptable Use &amp; Immediate Suspension
                </h2>
                <p>
                  You agree to use PlanaDeck Studio lawfully and responsibly.
                  You must not:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Use the Service for any illegal purpose or upload unlawful,
                    fraudulent, infringing, or malicious content (including
                    malware or phishing links);
                  </li>
                  <li>
                    Store regulated sensitive, medical, or payment-card data
                    (such as protected health records, raw card numbers/CVVs,
                    or government IDs) in free-text fields or attachments;
                  </li>
                  <li>
                    Scrape, overload, probe, bypass access controls or
                    Row-Level Security, or reverse-engineer the Service or its
                    underlying infrastructure;
                  </li>
                  <li>
                    Share individual login credentials across multiple people on
                    a Solo account, or engage in abusive, harassing, or
                    fraudulent conduct.
                  </li>
                </ul>
                <p>
                  We reserve the right to{' '}
                  <strong>immediately suspend or terminate</strong> accounts
                  that violate these Terms, abuse the Service, or threaten the
                  security or stability of PlanaDeck Studio, with or without
                  prior notice.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. User Data &amp; Backup Responsibility
                </h2>
                <p>
                  You retain full ownership of all studio names, boards,
                  tickets, sprint items, discovery notes, attachments, and
                  exported CSV files you create in PlanaDeck Studio. You grant
                  us only the limited technical license necessary to host,
                  store, process, and display your content back to you.
                </p>
                <p>
                  You are solely responsible for maintaining periodic backups of
                  your studio data using the built-in{' '}
                  <strong>Download My Data (CSV)</strong> export tool. PlanaDeck
                  Studio retains all rights, title, and interest in and to the
                  platform, source code, interface design, and branding.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Disclaimer of Warranties
                </h2>
                <p>
                  TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, PLANADECK
                  STUDIO IS PROVIDED ON AN{' '}
                  <strong>&ldquo;AS-IS&rdquo;</strong> AND{' '}
                  <strong>&ldquo;AS-AVAILABLE&rdquo;</strong> BASIS WITHOUT
                  WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR
                  STATUTORY, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY,
                  FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, OR
                  UNINTERRUPTED, ERROR-FREE UPTIME.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Limitation of Liability
                </h2>
                <p>
                  TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, PLANADECK
                  STUDIO SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL,
                  SPECIAL, CONSEQUENTIAL, DATA-LOSS, OR LOST-PROFIT DAMAGES
                  ARISING OUT OF OR RELATING TO THE SERVICE. OUR TOTAL AGGREGATE
                  LIABILITY FOR ALL CLAIMS IS STRICTLY{' '}
                  <strong>
                    CAPPED AT THE FEES YOU ACTUALLY PAID TO US IN THE PRIOR 12
                    MONTHS (OR $0 DURING THE FREE TRIAL)
                  </strong>
                  , SUBJECT TO MANDATORY APPLICABLE LAW.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  7. Governing Law &amp; Jurisdiction
                </h2>
                <p>
                  These Terms are governed by the laws of{' '}
                  <strong>Georgia</strong>, without regard to conflict-of-law
                  principles. Any dispute arising out of or relating to these
                  Terms shall first be addressed in good faith by contacting{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  ; if unresolved within 30 days, disputes shall be submitted to
                  the competent courts of <strong>Tbilisi, Georgia</strong>,
                  subject to mandatory consumer protections where applicable.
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
                  1. Data Controller &amp; Contact
                </h2>
                <p>
                  PlanaDeck Studio operates from{' '}
                  <strong>Tbilisi, Georgia</strong> and acts as the Data
                  Controller for personal data processed through the Service.
                  For any privacy inquiries or GDPR requests, contact{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Data Collected &amp; GDPR Lawful Bases
                </h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Account &amp; Studio Data:</strong> Full name,
                    email address, hashed authentication credentials, Solo
                    account type (Company / Team plans are Coming Soon),
                    studio name, trial start timestamp, license status,
                    legal consent timestamps (
                    <code className="font-mono text-xs">terms_accepted_at</code>
                    ,{' '}
                    <code className="font-mono text-xs">
                      privacy_accepted_at
                    </code>
                    ), and all boards, tickets, sprints, discovery items,
                    attachments, and notes you create.{' '}
                    <em>
                      Lawful basis: Contract Performance (GDPR Art. 6(1)(b)) and
                      Legal Obligation (Art. 6(1)(c)) for consent records.
                    </em>
                  </li>
                  <li>
                    <strong>Paddle Billing Metadata:</strong> Order status,
                    receipt/transaction identifiers, and tax country confirmation
                    received from Paddle.com. PlanaDeck Studio never receives or
                    stores raw payment card numbers or bank details.{' '}
                    <em>
                      Lawful basis: Contract Performance (Art. 6(1)(b)) and
                      Legal Obligation (Art. 6(1)(c)) for tax/accounting
                      records.
                    </em>
                  </li>
                  <li>
                    <strong>Security &amp; Diagnostic Logs:</strong> Session
                    authentication tokens stored in your browser, HTTP/edge
                    request logs, and error/security diagnostics.{' '}
                    <em>
                      Lawful basis: Legitimate Interests (Art. 6(1)(f)) in
                      maintaining security, preventing abuse, and ensuring
                      service reliability.
                    </em>
                  </li>
                </ul>
                <p>
                  We do <strong>not</strong> sell personal data or use your
                  studio content to train third-party AI or advertising
                  models.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Sub-Processors &amp; International Transfers
                </h2>
                <p>
                  We use the following named sub-processors to operate PlanaDeck
                  Studio:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Supabase</strong> (Authentication &amp; PostgreSQL
                    database hosting in the EU — Frankfurt, Germany, isolated per
                    account via Row-Level Security);
                  </li>
                  <li>
                    <strong>Vercel</strong> (Frontend application hosting and
                    global edge network);
                  </li>
                  <li>
                    <strong>Paddle</strong> (Paddle.com Merchant of Record
                    payment processing, VAT/sales tax handling, and invoicing).
                  </li>
                </ul>
                <p>
                  Where personal data is transferred outside the European
                  Economic Area (EEA) or your country of residence, such
                  transfers are protected by{' '}
                  <strong>Standard Contractual Clauses (SCCs)</strong> and
                  appropriate technical and organizational safeguards (HTTPS/TLS
                  in transit and encryption at rest).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Data Retention, CSV Export &amp; Account Deletion
                </h2>
                <p>
                  We retain your account and studio data only while your
                  account remains active. You can export your boards at any time
                  via <strong>Download My Data (CSV)</strong> in{' '}
                  <strong>Account &amp; Settings</strong> (including after a
                  7-day trial ends), or permanently delete your account and all
                  studio data immediately via{' '}
                  <strong>
                    Account &amp; Settings → Data &amp; Legal → Delete Account
                  </strong>
                  . Self-service deletion removes your studio data from
                  active database storage, except for minimal billing/tax
                  records Paddle is legally required to retain.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Your GDPR Rights
                </h2>
                <p>
                  Under the GDPR (and equivalent data protection laws), you have
                  the right to:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Access:</strong> Request confirmation and a copy of
                    the personal data we hold about you;
                  </li>
                  <li>
                    <strong>Rectification:</strong> Correct inaccurate or
                    incomplete profile or account information;
                  </li>
                  <li>
                    <strong>Erasure (&ldquo;Right to be Forgotten&rdquo;):</strong>{' '}
                    Delete your account and personal data via self-service
                    deletion or by contacting us;
                  </li>
                  <li>
                    <strong>Data Portability:</strong> Export your studio
                    content in a structured, machine-readable CSV format;
                  </li>
                  <li>
                    <strong>Restriction &amp; Objection:</strong> Request
                    restriction of processing or object to processing based on
                    legitimate interests;
                  </li>
                  <li>
                    <strong>Supervisory Authority Complaint:</strong> Lodge a
                    complaint with your local data protection supervisory
                    authority.
                  </li>
                </ul>
                <p>
                  To exercise any of these rights, contact{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {route === 'refund' && (
            <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="border-b border-slate-200/80 pb-6 dark:border-white/[0.08]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  PlanaDeck Studio · Legal
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Refund &amp; Cancellation Policy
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
                  1. 7-Day Free Trial (No Card Required)
                </h2>
                <p>
                  Every new Solo account on PlanaDeck Studio (
                  <strong>planadeckstudio.com</strong>) includes a full-featured{' '}
                  <strong>7-day free trial</strong> beginning at registration.
                  No payment method is required to start your trial, so you can
                  evaluate all Kanban, Scrum, Discovery, and Custom Board
                  features before deciding to purchase.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. No-Refund Policy
                </h2>
                <p>
                  Because a full <strong>7-day free trial</strong> is provided
                  prior to purchase, all sales of the one-time{' '}
                  <strong>Solo Lifetime License ($49)</strong> are final and{' '}
                  <strong>non-refundable</strong> once purchased, except where
                  a refund is required by applicable mandatory consumer law or{' '}
                  <strong>Paddle.com&rsquo;s Buyer Terms</strong> (acting as our
                  Merchant of Record).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Cancellation &amp; Account Deletion
                </h2>
                <p>
                  The Solo Lifetime License is a one-time $49 payment with{' '}
                  <strong>no recurring subscription fees</strong> or automatic
                  renewals to cancel. If you choose not to purchase after your
                  7-day free trial ends, you will not be charged; editing is
                  simply paused while your boards remain viewable and exportable
                  to CSV. You may also permanently delete your account and all
                  studio data at any time in{' '}
                  <strong>
                    Account &amp; Settings → Data &amp; Legal → Delete Account
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Billing Support
                </h2>
                <p>
                  For questions about your order, Paddle invoice, or statutory
                  consumer rights, contact{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}

          {/* Document Footer */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-white/[0.08] dark:text-slate-400">
            <div>PlanaDeck Studio · Tbilisi, Georgia</div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="mailto:support@planadeckstudio.com"
                className="inline-flex items-center gap-2 font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0" />
                <span>support@planadeckstudio.com</span>
              </a>
              <ThemeToggle compact />
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white transition-colors duration-150 hover:bg-slate-800 hover:text-white dark:bg-slate-100 dark:!text-slate-900 dark:hover:bg-white dark:hover:!text-slate-950"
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
