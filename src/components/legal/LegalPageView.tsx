import React, { useEffect } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { PRIVACY_VERSION, TERMS_VERSION } from '../../types/auth';
import { BrandMark } from '../BrandMark';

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
                  <span>Last updated: [EFFECTIVE DATE]</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Version: [VERSION, e.g. 1.0] (App v{TERMS_VERSION})
                  </span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Operator Identity, Solo Scope &amp; Order of Precedence
                </h2>
                <p>
                  PlanaDeck Studio (<strong>planadeckstudio.com</strong>) is
                  operated by{' '}
                  <strong>[LEGAL NAME, e.g. Individual Entrepreneur / LLC]</strong>
                  , registration / tax ID{' '}
                  <strong>[REGISTRATION OR TAX ID]</strong>, at{' '}
                  <strong>[FULL POSTAL ADDRESS]</strong>, Tbilisi, Georgia
                  (&ldquo;PlanaDeck Studio&rdquo;, &ldquo;we&rdquo;,
                  &ldquo;us&rdquo;, &ldquo;our&rdquo;). Contact:{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
                <p>
                  By registering an account, checking the agreement box, or
                  accessing or using the Service, you agree to these Terms of
                  Service and our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Privacy Policy
                  </a>{' '}
                  (<strong>[PRIVACY POLICY URL]</strong>). You must be at least
                  18 years old (or the age of legal majority in your
                  jurisdiction) to use the Service. At initial launch, PlanaDeck
                  Studio is offered for <strong>solo accounts</strong> (1 user)
                  with a 7-day free trial and no payment card required to start,
                  while <strong>Company</strong>, <strong>Team</strong>, and{' '}
                  <strong>100+ user tiers</strong> are{' '}
                  <strong>&ldquo;Coming Soon&rdquo;</strong> (additional
                  plan-specific terms and versioned updates will apply when
                  launched). Solo accounts may be used for personal or
                  business/work projects where permitted; anyone acting on
                  behalf of a business or organization confirms they have full
                  authority to bind that entity.
                </p>
                <p>
                  <strong>Order of Precedence:</strong> If there is any conflict
                  between documents, these Terms of Service govern general
                  service and account rules, the{' '}
                  <a
                    href="/refund"
                    onClick={(e) => handleLinkClick(e, '/refund')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Refund Policy
                  </a>{' '}
                  governs refund requests and billing disputes (subject to
                  Paddle&rsquo;s Buyer Terms and mandatory applicable law), and
                  the Privacy Policy (together with any executed Data Processing
                  Addendum) governs personal data processing.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Trial &amp; Post-Trial Behavior
                </h2>
                <p>
                  Every new Solo account includes a{' '}
                  <strong>7-day free trial</strong> beginning at registration
                  with no payment card required to start. When the 7-day free
                  trial ends without an active paid plan, editing is paused
                  while existing boards remain viewable and exportable to CSV
                  for{' '}
                  <strong>
                    [POST-TRIAL VIEW/EXPORT WINDOW — e.g. 30 days or while the
                    account remains active before deletion]
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Billing &amp; Payments (Merchant of Record)
                </h2>
                <p>
                  <strong>Paddle.com</strong> acts as Merchant of Record where
                  paid plans or subscriptions apply, and we never receive,
                  collect, or store payment card details, CVV codes, or bank
                  account numbers. All checkout, invoicing, and payment
                  processing are governed by{' '}
                  <a
                    href="https://www.paddle.com/legal/buyer-terms"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Paddle&rsquo;s Buyer Terms
                  </a>
                  .
                </p>
                <p>
                  Solo pricing is{' '}
                  <strong>
                    49 ([CONFIRM BILLING MODEL — e.g. one-time solo license /
                    monthly / annual]) in [CURRENCY, e.g. USD / EUR]
                  </strong>
                  , with applicable taxes (such as VAT or sales tax where
                  applicable) calculated and handled by Paddle at checkout.
                  Because no payment card is collected at trial start,{' '}
                  <strong>
                    the 7-day free trial does NOT auto-convert into a paid plan
                  </strong>
                  .
                </p>
                <p>
                  <strong>Renewal, Cancellation &amp; Failed Payments:</strong>{' '}
                  <strong>[AUTO-RENEWAL: MONTHLY/ANNUAL, YES/NO]</strong>. Where
                  recurring billing applies, you may cancel future renewals at
                  any time via your Paddle billing link or by contacting{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  ; canceling stops future renewals separately from any refund
                  rules. If a payment fails, Paddle may retry the charge and we
                  may pause paid features until payment succeeds.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Refund Policy &amp; Consumer Withdrawal Rights
                </h2>
                <p>
                  Refunds are governed by our{' '}
                  <a
                    href="/refund"
                    onClick={(e) => handleLinkClick(e, '/refund')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Refund Policy
                  </a>{' '}
                  (<strong>https://planadeckstudio.com/refunds</strong> or{' '}
                  <strong>[REFUND POLICY URL]</strong>). EU and UK consumers
                  generally have a 14-day statutory right of withdrawal for
                  online services, subject to statutory exceptions. Where
                  digital content or service performance begins immediately
                  during the 14-day withdrawal window, you may be asked at
                  checkout for express prior consent and acknowledgment of loss
                  of the withdrawal right once performance begins, as permitted
                  by law.
                </p>
                <p>
                  All refund requests align with Paddle&rsquo;s buyer and refund
                  rules (
                  <strong>
                    [CONFIRM REFUND POLICY WITH PADDLE — e.g. 14-day refund
                    window from purchase]
                  </strong>
                  ). Nothing in these Terms limits non-waivable statutory
                  consumer rights.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Account Security, User Content &amp; Acceptable Use
                </h2>
                <p>
                  You must keep your account credentials confidential and notify{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>{' '}
                  promptly if you suspect unauthorized access to your account.
                  You warrant that you hold all necessary rights and permissions
                  for any content you upload or enter into the Service and a
                  valid lawful basis for any third-party personal data you
                  enter. We reserve the right to remove or disable unlawful,
                  infringing, or violating content.
                </p>
                <p>You must not:</p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Attempt to{' '}
                    <strong>bypass access controls or security measures</strong>
                    , conduct unauthorized vulnerability probing or testing, or
                    interfere with Service availability or other users;
                  </li>
                  <li>
                    Upload malware, viruses, or malicious code, or scrape or
                    overload the Service;
                  </li>
                  <li>
                    Infringe intellectual property, privacy, or other rights, or
                    use the Service for any unlawful acts;
                  </li>
                  <li>
                    Store regulated sensitive, medical, or payment-card data in
                    free-text fields or attachments, or share individual Solo
                    login credentials across multiple people.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Backups &amp; Data Responsibility
                </h2>
                <p>
                  You retain ownership of the content you create in PlanaDeck
                  Studio and grant us only the limited license needed to host,
                  store, process, and display it to operate the Service. You are
                  responsible for exporting and keeping your own copies of
                  workspace data (including via the built-in CSV export tool).
                </p>
                <p>
                  <strong>
                    [BACKUP RETENTION &amp; DELETION LAG — e.g. rolling backups
                    for [X] days with a backup deletion lag of approximately [Y]
                    days, or &ldquo;no guaranteed backup retention beyond your
                    own exports&rdquo;]
                  </strong>
                  . This section operates as a disclaimer of backup guarantees
                  without limiting liability where prohibited by applicable law.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  7. Changes to the Service &amp; Terms
                </h2>
                <p>
                  We may update, modify, or discontinue features or parts of the
                  Service and update these Terms from time to time. For material
                  changes to these Terms or material feature removals, we will
                  provide notice via{' '}
                  <strong>
                    [NOTICE METHOD — e.g. email to registered address and/or an
                    in-app notice]
                  </strong>{' '}
                  before the effective date (except where urgent security, fraud
                  prevention, or legal requirements apply). If a material change
                  causes material detriment to you, you have the right to cancel
                  or terminate your account without penalty prior to the
                  effective date; continued use after the effective date
                  constitutes acceptance.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  8. Suspension, Termination &amp; Effect on Data
                </h2>
                <p>
                  You may cancel or request account deletion at any time via{' '}
                  <strong>
                    Account &amp; Settings → Data &amp; Legal → Delete Account
                  </strong>{' '}
                  (where available) or by contacting{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  . We may suspend or terminate your access for material breach,
                  security or legal risk, or discontinuation of the Service,
                  with advance notice where reasonably practicable.
                </p>
                <p>
                  Where reasonably practicable—unless immediate restriction is
                  required for security, abuse, or legal reasons—we will provide
                  a reasonable post-suspension or pre-deletion window to export
                  your data (such as CSV exports). Provisions relating to
                  intellectual property, disclaimers, limitation of liability,
                  indemnification (for business users), governing law, and
                  dispute resolution survive termination.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  9. Disclaimers &amp; Limitation of Liability
                </h2>
                <p>
                  TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, THE SERVICE
                  IS PROVIDED ON AN <strong>&ldquo;AS IS&rdquo;</strong> AND{' '}
                  <strong>&ldquo;AS AVAILABLE&rdquo;</strong> BASIS WITHOUT
                  WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED.
                </p>
                <p>
                  <strong>Mandatory Carve-Outs:</strong> Nothing in these Terms
                  excludes or limits liability for (a) fraud or fraudulent
                  misrepresentation, (b) intentional misconduct or gross
                  negligence, (c) death or personal injury, or (d) any liability
                  that cannot be excluded or limited under applicable law.
                </p>
                <p>
                  <strong>Business / Commercial Users:</strong> To the maximum
                  extent permitted by law, we are not liable for any indirect,
                  incidental, special, consequential, or punitive damages, or
                  for lost profits, revenues, or data, and our total aggregate
                  liability for all claims is capped at{' '}
                  <strong>
                    [LIABILITY CAP — e.g. greater of [AMOUNT] or amounts paid in
                    the prior [12] months]
                  </strong>
                  .
                </p>
                <p>
                  <strong>Consumers:</strong> If you use the Service as a
                  consumer, we are liable for foreseeable loss and damage caused
                  by our breach of these Terms or our negligence under
                  applicable consumer law, but we are not liable for
                  unforeseeable losses or losses caused by your breach or
                  third-party events outside our reasonable control.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  10. Business Indemnification, IP &amp; Boilerplate
                </h2>
                <p>
                  <strong>Business Indemnification:</strong> If you use the
                  Service on behalf of a business, you agree to indemnify{' '}
                  <strong>[LEGAL NAME, e.g. Individual Entrepreneur / LLC]</strong>{' '}
                  and its personnel against third-party claims, damages, and
                  reasonable legal costs arising from your unlawful use,
                  infringing user content, or breach of these Terms, except to
                  the extent caused by our breach or fault.
                </p>
                <p>
                  <strong>Intellectual Property &amp; Feedback:</strong> We own
                  all rights in the &ldquo;PlanaDeck Studio&rdquo; trademark,
                  branding, software, and interface. If you provide feedback or
                  suggestions, you grant us a worldwide, perpetual, irrevocable,
                  royalty-free license to use and incorporate them. Copyright
                  infringement notices may be sent to{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
                <p>
                  <strong>General Terms:</strong> If any provision is held
                  invalid, the remaining provisions remain enforceable
                  (severability). These Terms, the Privacy Policy, and the
                  Refund Policy constitute the entire agreement. Failure to
                  enforce any provision is not a waiver. You may not assign
                  these Terms without our prior written consent; we may assign
                  them in a merger, reorganization, acquisition, or asset sale.
                  Neither party is liable for delays due to force majeure. You
                  consent to electronic notices at your registered email or
                  in-app. You represent compliance with applicable sanctions and
                  export-control laws. A Data Processing Addendum (DPA) is
                  available on request at{' '}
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
                  11. Governing Law &amp; Dispute Resolution
                </h2>
                <p>
                  These Terms are governed by the laws of{' '}
                  <strong>the country of Georgia</strong>, excluding its
                  conflict-of-laws rules. Before initiating formal proceedings,
                  the parties agree to a 30-day good-faith dispute resolution
                  period after written notice sent to{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  . Nothing in these Terms limits mandatory EU or UK consumer
                  protections, including mandatory home-country court or venue
                  rights where provided by law.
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
                  <span>Last updated: [EFFECTIVE DATE]</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Version: [VERSION, e.g. 1.0] (App v{PRIVACY_VERSION})
                  </span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Legal Identity, Controller/Processor Split &amp; EU/UK Representative
                </h2>
                <p>
                  PlanaDeck Studio (<strong>planadeckstudio.com</strong>) is
                  operated by{' '}
                  <strong>[LEGAL NAME, e.g. Individual Entrepreneur / LLC]</strong>
                  , registration / tax ID{' '}
                  <strong>[REGISTRATION OR TAX ID]</strong>, at{' '}
                  <strong>[FULL POSTAL ADDRESS]</strong>, Tbilisi, Georgia.
                  Contact:{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
                <p>
                  <strong>Controller / Processor Split:</strong> We act as{' '}
                  <strong>data controller</strong> for account and profile data,
                  billing and plan status records, technical and security logs,
                  support communications, and analytics/error telemetry (where
                  used). For workspace content (boards, tasks/tickets, sprints,
                  discovery notes, and attachments), we act as{' '}
                  <strong>
                    controller for your own data; processor where you enter
                    other people&rsquo;s data
                  </strong>{' '}
                  (acting on your instructions as controller). A{' '}
                  <strong>Data Processing Addendum (DPA)</strong> is available
                  on request at{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
                <p>
                  <strong>EU / UK Representative (GDPR Art. 27):</strong>{' '}
                  <strong>
                    [EU/UK REPRESENTATIVE NAME AND POSTAL ADDRESS, or &ldquo;To
                    be appointed — contact support@planadeckstudio.com&rdquo;]
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Data Categories, Lawful Bases &amp; Retention
                </h2>
                <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                        <th className="px-3.5 py-2.5 font-semibold">Category</th>
                        <th className="px-3.5 py-2.5 font-semibold">
                          Data Elements
                        </th>
                        <th className="px-3.5 py-2.5 font-semibold">
                          Lawful Basis
                        </th>
                        <th className="px-3.5 py-2.5 font-semibold">
                          Retention
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          1. Account &amp; Auth Data
                        </td>
                        <td className="px-3.5 py-2.5">
                          Name, email, session/auth credentials, timestamps of
                          your acceptance, and accepted policy version.
                        </td>
                        <td className="px-3.5 py-2.5">
                          Contract performance (Art. 6(1)(b)) &amp; legitimate
                          interests (Art. 6(1)(f)) for security and acceptance
                          records.
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>[ACCOUNT RETENTION]</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          2. Workspace Content
                        </td>
                        <td className="px-3.5 py-2.5">
                          Boards, tasks/tickets, sprints, discovery items,
                          attachments.
                        </td>
                        <td className="px-3.5 py-2.5">
                          Contract performance (Art. 6(1)(b)) for your own
                          data; processor instructions (Art. 28) where acting as
                          processor for others&rsquo; data.
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>[RETENTION WINDOW]</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          3. Billing &amp; Plan Records
                        </td>
                        <td className="px-3.5 py-2.5">
                          Plan selection, trial/subscription status,
                          order/invoice references (card data handled by
                          Paddle).
                        </td>
                        <td className="px-3.5 py-2.5">
                          Contract performance (Art. 6(1)(b)) &amp; legal
                          obligation (Art. 6(1)(c)) where tax/accounting laws
                          require.
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>[BILLING RECORD RETENTION PERIOD]</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          4. Technical &amp; Log Data
                        </td>
                        <td className="px-3.5 py-2.5">
                          IP address, browser/device type, OS, timestamps,
                          request/error logs.
                        </td>
                        <td className="px-3.5 py-2.5">
                          Legitimate interests (Art. 6(1)(f)).
                        </td>
                        <td className="px-3.5 py-2.5">
                          Logs: <strong>[LOG RETENTION, e.g. 30 days]</strong>;
                          Backups:{' '}
                          <strong>
                            [BACKUP RETENTION &amp; DELETION LAG, e.g. 35 days
                            / none]
                          </strong>
                          .
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          5. Support &amp; Transactional Emails
                        </td>
                        <td className="px-3.5 py-2.5">
                          Support emails, password resets, account notices.
                        </td>
                        <td className="px-3.5 py-2.5">
                          Contract performance (Art. 6(1)(b)) &amp; legitimate
                          interests (Art. 6(1)(f)).
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>[SUPPORT EMAIL RETENTION]</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                          6. Analytics, Error Monitoring &amp; Marketing
                        </td>
                        <td className="px-3.5 py-2.5">
                          Telemetry/error reports (where enabled); optional
                          marketing opt-ins.
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>
                            [LEGITIMATE INTERESTS Art. 6(1)(f) OR CONSENT Art.
                            6(1)(a) — MATCH ACTUAL TOOLS]
                          </strong>{' '}
                          for analytics/error monitoring; Consent (Art. 6(1)(a))
                          for optional marketing.
                        </td>
                        <td className="px-3.5 py-2.5">
                          <strong>
                            [ANALYTICS / ERROR / MARKETING RETENTION]
                          </strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  <strong>Expired &amp; Abandoned Trial Accounts:</strong>{' '}
                  <strong>[EXPIRED TRIAL RETENTION POLICY]</strong>.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Sub-Processors, Recipients &amp; International Transfers
                </h2>
                <p>
                  We share personal data only as necessary to operate the
                  Service:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Supabase (EU, Frankfurt):</strong> Authentication and
                    PostgreSQL database hosting —{' '}
                    <strong>
                      [TRANSFER MECHANISM — e.g. EU hosting / SCCs / DPF]
                    </strong>
                    ;
                  </li>
                  <li>
                    <strong>Vercel:</strong> Application hosting and edge
                    delivery —{' '}
                    <strong>
                      [TRANSFER MECHANISM — e.g. SCCs / DPF]
                    </strong>
                    ;
                  </li>
                  <li>
                    <strong>Paddle.com:</strong> Acts as an{' '}
                    <strong>independent data controller</strong> for payment
                    data, VAT/sales tax, and invoicing; see{' '}
                    <a
                      href="https://www.paddle.com/legal/privacy"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                    >
                      https://www.paddle.com/legal/privacy
                    </a>{' '}
                    —{' '}
                    <strong>
                      [TRANSFER MECHANISM — e.g. UK adequacy / SCCs]
                    </strong>
                    ;
                  </li>
                  <li>
                    <strong>
                      [LIST ACTUAL EMAIL PROVIDER, ANALYTICS, SPEED INSIGHTS, OR
                      ERROR MONITORING TOOLS, or &ldquo;We do not currently use
                      third-party analytics, error monitoring, or marketing
                      tools&rdquo;]
                    </strong>{' '}
                    —{' '}
                    <strong>
                      [TRANSFER MECHANISM FOR EACH — e.g. EU hosting / SCCs /
                      DPF]
                    </strong>
                    .
                  </li>
                </ul>
                <p>
                  <strong>Other Recipients:</strong> We may disclose data to
                  legal or regulatory authorities when required by law, to
                  professional advisers under confidentiality, and to acquirers
                  or successors in corporate transactions.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Cookies &amp; Local Storage
                </h2>
                <p>
                  <strong>
                    [DESCRIBE ACTUAL COOKIES/STORAGE — e.g. strictly necessary
                    local storage and session/authentication mechanisms for
                    sign-in, workspace state, and theme preferences, plus any
                    analytics/other storage or &ldquo;no non-essential
                    advertising cookies&rdquo;]
                  </strong>
                  . Where non-essential cookies or analytics are used, we obtain
                  prior consent where required by applicable law.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. AI Training, Security, Export &amp; Your Rights
                </h2>
                <p>
                  <strong>No AI Training:</strong> We do not train{' '}
                  <strong>any AI models</strong> (ours or third parties&rsquo;)
                  on your workspace content or personal data.
                </p>
                <p>
                  <strong>Security &amp; Breach Notice:</strong> We implement
                  appropriate technical and organizational measures, including
                  encryption in transit and encryption at rest (where supported
                  by infrastructure), and commit to notifying affected users and
                  competent authorities of personal data breaches as required by
                  law.
                </p>
                <p>
                  <strong>Export &amp; Self-Service Deletion:</strong> You can
                  export your boards at any time via{' '}
                  <strong>Download My Data (CSV)</strong> or delete your account
                  via{' '}
                  <strong>
                    Account &amp; Settings → Data &amp; Legal → Delete Account
                  </strong>
                  .
                </p>
                <p>
                  <strong>Your Rights:</strong> Subject to applicable law, you
                  have the right to request access, rectification, erasure,
                  portability, restriction, objection, and to withdraw consent
                  at any time (and opt out of any marketing). We respond within
                  1 month (subject to identity verification). Requests regarding
                  personal data inside a user&rsquo;s workspace may be directed
                  to the user as controller, with assistance provided by us as
                  required by law. Contact:{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  .
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong>Children:</strong> The Service requires users to be
                    18+ and is not directed at minors.
                  </li>
                  <li>
                    <strong>Automated Decision-Making:</strong> We engage in{' '}
                    <strong>no automated decision-making</strong> producing
                    legal or similarly significant effects.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Applicable Laws, Regulators &amp; Policy Updates
                </h2>
                <p>
                  Georgia&rsquo;s Law on Personal Data Protection applies
                  alongside the GDPR and UK GDPR where applicable. You have the
                  right to lodge a complaint with{' '}
                  <strong>Georgia&rsquo;s Personal Data Protection Service</strong>{' '}
                  (
                  <a
                    href="https://pdps.ge"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    https://pdps.ge
                  </a>
                  ) or your EU/UK supervisory authority.
                </p>
                <p>
                  We will notify you of material policy updates via{' '}
                  <strong>[CHANGE NOTICE METHOD]</strong> and maintain version
                  history by version number and effective date.{' '}
                  <strong>[ADD US STATE PRIVACY CLAUSE IF APPLICABLE]</strong>.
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
                  Refund Policy
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Last updated: [EFFECTIVE DATE]</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Version: [VERSION, e.g. 1.0] (App v{TERMS_VERSION})
                  </span>
                </div>
              </div>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. 14-Day Refund Window From Purchase
                </h2>
                <p>
                  PlanaDeck Studio (<strong>planadeckstudio.com</strong>) offers
                  a <strong>14-day refund window measured from purchase</strong>{' '}
                  (not from initial signup or the start of your 7-day free
                  trial). Because no payment card is collected during the 7-day
                  free trial, the trial does not auto-convert into a paid
                  charge.
                </p>
                <p>
                  <strong>
                    [CONFIRM REFUND POLICY WITH PADDLE — verify final refund
                    terms with Paddle seller support under Paddle&rsquo;s Buyer
                    Terms]
                  </strong>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. How to Request a Refund &amp; Processing Time
                </h2>
                <p>
                  To request a refund within 14 days of purchase, use your{' '}
                  <strong>Paddle</strong> receipt/billing link or email{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>{' '}
                  with your account email and order reference. Approved refunds
                  are processed back to your original payment method within{' '}
                  <strong>[REFUND PROCESSING TIME]</strong>, subject to
                  Paddle&rsquo;s payment processing timelines under{' '}
                  <a
                    href="https://www.paddle.com/legal/buyer-terms"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Paddle&rsquo;s Buyer Terms
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Canceling Renewals vs. Refunds &amp; Access After Refund
                </h2>
                <p>
                  <strong>Canceling Future Renewals vs. Refunds:</strong>{' '}
                  Canceling a recurring subscription stops future billing cycles
                  at the end of your current paid period and does not
                  automatically issue a refund for a prior charge. Requesting a
                  refund reverses the eligible purchase in accordance with this
                  policy.
                </p>
                <p>
                  <strong>Access After a Refund:</strong> Once a refund is
                  issued, paid plan access ends and editing is paused (or your
                  account reverts to read-only status), while your existing
                  boards remain viewable and exportable to CSV where
                  applicable.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. EU &amp; UK 14-Day Right of Withdrawal
                </h2>
                <p>
                  EU and UK consumers generally have a 14-day statutory right of
                  withdrawal for online services, subject to statutory
                  exceptions (flagged for Paddle seller verification alongside
                  checkout express consent/acknowledgment where immediate
                  digital service performance begins). Nothing in this Refund
                  Policy limits non-waivable statutory consumer rights.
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
