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
                  1. Operator Identity &amp; Scope
                </h2>
                <p>
                  PlanaDeck Studio (<strong>planadeckstudio.com</strong>) is
                  operated by{' '}
                  <strong>[LEGAL NAME, e.g. Individual Entrepreneur / LLC]</strong>
                  , registration / tax ID{' '}
                  <strong>[REGISTRATION OR TAX ID]</strong>, located at{' '}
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
                  accessing or using the Service, you agree to be bound by these
                  Terms of Service and our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => handleLinkClick(e, '/privacy')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Privacy Policy
                  </a>{' '}
                  (<strong>[PRIVACY POLICY URL]</strong>). You must be at least
                  18 years old (or the age of legal majority in your
                  jurisdiction) to use the Service. If you are accessing or
                  using the Service on behalf of a business or other
                  organization, you represent and warrant that you have full
                  legal authority to bind that entity to these Terms.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Current Launch Scope, Trial &amp; Post-Trial Behavior
                </h2>
                <p>
                  At initial launch, PlanaDeck Studio offers individual{' '}
                  <strong>Solo</strong> accounts only (1 user per account) with
                  a <strong>7-day free trial</strong> and no payment card
                  required to start. Multi-user <strong>Company</strong>,{' '}
                  <strong>Team</strong>, and <strong>100+ user tiers</strong>{' '}
                  are currently marked <strong>&ldquo;Coming Soon&rdquo;</strong>{' '}
                  and are not yet available for registration or purchase; when
                  launched, they will be governed by additional plan-specific
                  terms and versioned updates to these Terms.
                </p>
                <p>
                  When your 7-day free trial ends without an active paid plan,
                  editing is paused while your existing boards remain viewable
                  and exportable to CSV for{' '}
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
                  <strong>Paddle.com</strong> acts as our Merchant of Record for
                  paid plans and subscriptions, and all checkout, invoicing, and
                  payment processing are governed by{' '}
                  <a
                    href="https://www.paddle.com/legal/buyer-terms"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Paddle&rsquo;s Buyer Terms
                  </a>
                  . PlanaDeck Studio never receives, collects, or stores payment
                  card details, CVV codes, or bank account numbers.
                </p>
                <p>
                  Solo pricing is <strong>$49</strong> (
                  <strong>
                    [CONFIRM BILLING MODEL — e.g. one-time solo license /
                    monthly / annual]
                  </strong>
                  ) in <strong>[CURRENCY, e.g. USD]</strong>. Applicable taxes
                  (such as VAT or local sales tax where applicable) are
                  calculated and handled by Paddle at checkout. Because no
                  payment card is collected at trial start,{' '}
                  <strong>
                    the 7-day free trial does NOT auto-convert into a paid plan
                  </strong>
                  .
                </p>
                <p>
                  Where recurring billing applies (
                  <strong>[AUTO-RENEWAL: MONTHLY/ANNUAL, YES/NO]</strong>), you
                  may cancel at any time via your Paddle billing link or by
                  contacting{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  . If a payment fails, Paddle may retry the charge and we may
                  pause paid access until payment succeeds.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Refund Policy &amp; Consumer Withdrawal Rights
                </h2>
                <p>
                  EU and UK consumers generally have a 14-day statutory right of
                  withdrawal for online services, subject to statutory
                  exceptions. Where digital content or service performance
                  begins immediately during the withdrawal window, you may be
                  asked at checkout for express prior consent and acknowledgment
                  of the loss of your statutory withdrawal right once
                  performance begins, where permitted by applicable law.
                </p>
                <p>
                  Refund requests are handled in alignment with Paddle&rsquo;s
                  buyer and refund process and our{' '}
                  <a
                    href="/refund"
                    onClick={(e) => handleLinkClick(e, '/refund')}
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Refund Policy
                  </a>{' '}
                  (<strong>[REFUND POLICY URL]</strong>).{' '}
                  <strong>
                    [CONFIRM REFUND POLICY WITH PADDLE — e.g. 14-day refund
                    window or non-refundable digital service terms after 7-day
                    trial]
                  </strong>
                  . Nothing in these Terms limits mandatory statutory consumer
                  rights that cannot be waived by contract.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Acceptable Use &amp; Security
                </h2>
                <p>
                  You must use PlanaDeck Studio lawfully and responsibly. You
                  must not:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Attempt to <strong>bypass access controls or security measures</strong>,
                    conduct unauthorized vulnerability probing or penetration
                    testing, or interfere with or disrupt the Service or its
                    infrastructure;
                  </li>
                  <li>
                    Upload malware, viruses, phishing links, or other harmful
                    code, or scrape or overload the Service;
                  </li>
                  <li>
                    Infringe third-party intellectual property, privacy, or
                    other legal rights, or use the Service for unlawful acts;
                  </li>
                  <li>
                    Store regulated sensitive, medical, or payment-card data in
                    free-text fields or attachments, or share individual Solo
                    login credentials across multiple users.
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
                  responsible for exporting and keeping your own copies of your
                  workspace data (including via the built-in CSV export tool).
                </p>
                <p>
                  <strong>
                    [BACKUP RETENTION &amp; DELETION LAG — e.g. rolling backups
                    for [X] days with a backup deletion lag of approximately [Y]
                    days, or &ldquo;no guaranteed backups beyond your own
                    exports&rdquo;]
                  </strong>
                  . To the extent permitted by applicable law, we disclaim
                  liability for loss of data resulting from your failure to
                  maintain independent exports or backups.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  7. Changes to the Service &amp; Terms
                </h2>
                <p>
                  We may modify, update, or discontinue features or parts of the
                  Service and update these Terms from time to time. For material
                  changes to these Terms, we will provide notice via{' '}
                  <strong>
                    [NOTICE METHOD — e.g. email to registered address and/or
                    in-app notice]
                  </strong>{' '}
                  before the changes take effect, except where urgent security,
                  legal, or operational reasons require immediate action. Your
                  continued use of the Service after the effective date of
                  updated Terms constitutes your acceptance of those changes.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  8. Suspension, Termination &amp; Effect on Data
                </h2>
                <p>
                  You may request cancellation or account deletion at any time
                  via account controls or by emailing{' '}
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
                  your data (such as CSV). Sections relating to intellectual
                  property, disclaimers, limitation of liability,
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
                  WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING IMPLIED
                  WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
                  PURPOSE, NON-INFRINGEMENT, OR UNINTERRUPTED AVAILABILITY.
                </p>
                <p>
                  <strong>Mandatory Carve-Outs:</strong> Nothing in these Terms
                  excludes or limits liability for (a) fraud or fraudulent
                  misrepresentation, (b) intentional misconduct or gross
                  negligence, (c) death or personal injury, or (d) any other
                  liability that cannot be excluded or limited under applicable
                  law.
                </p>
                <p>
                  <strong>Business / Commercial Users:</strong> To the maximum
                  extent permitted by law, we are not liable for any indirect,
                  incidental, special, consequential, lost-profit, or lost-data
                  damages, and our total aggregate liability for all claims is
                  capped at{' '}
                  <strong>
                    [LIABILITY CAP — e.g. greater of [AMOUNT] or amounts paid in
                    the prior [12] months]
                  </strong>
                  .
                </p>
                <p>
                  <strong>Consumers:</strong> If you use the Service as a
                  consumer, we are responsible for foreseeable loss and damage
                  caused by our breach of these Terms or our negligence under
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
                  Service on behalf of a business, you agree to indemnify and
                  hold harmless{' '}
                  <strong>[LEGAL NAME, e.g. Individual Entrepreneur / LLC]</strong>{' '}
                  and its personnel from third-party claims, damages, and
                  reasonable legal costs arising from your unlawful use,
                  infringing user content, or breach of these Terms, except to
                  the extent caused by our breach or fault.
                </p>
                <p>
                  <strong>Intellectual Property &amp; Feedback:</strong>{' '}
                  &ldquo;PlanaDeck Studio&rdquo; and all associated trademarks,
                  logos, software, and interface designs belong to us. If you
                  submit feedback or suggestions, you grant us a worldwide,
                  perpetual, irrevocable, royalty-free license to use and
                  incorporate them. To send copyright infringement notices,
                  contact{' '}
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
                  invalid, the remaining provisions remain in effect
                  (severability). These Terms, together with the Privacy Policy
                  and Refund Policy, form the entire agreement. Any failure to
                  enforce a right is not a waiver. You may not assign these
                  Terms without our prior written consent; we may assign them in
                  connection with a merger, reorganization, acquisition, or sale
                  of assets. Neither party is liable for delays or failures due
                  to force majeure events. You consent to receive electronic
                  notices at your registered email or in-app. You represent that
                  you comply with applicable sanctions and export-control laws.
                  A Data Processing Addendum (DPA) is available on request at{' '}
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
                  the parties will attempt to resolve any dispute in good faith
                  for at least 30 days after written notice sent to{' '}
                  <a
                    href="mailto:support@planadeckstudio.com"
                    className="font-medium text-slate-900 no-underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    support@planadeckstudio.com
                  </a>
                  . Subject to the foregoing, disputes are subject to the courts
                  of Tbilisi, Georgia; provided that nothing in these Terms
                  limits mandatory EU or UK consumer protections, including any
                  mandatory right to bring claims in your home-country courts or
                  venue.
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
                  <strong>[REGISTRATION OR TAX ID]</strong>, located at{' '}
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
                  <strong>Controller vs. Processor Split:</strong> We act as{' '}
                  <strong>data controller</strong> for account and profile data,
                  billing and subscription status records, technical and
                  security logs, support communications, and analytics/error
                  telemetry (where enabled). We act as{' '}
                  <strong>data processor</strong> for user-created workspace
                  content (boards, tickets/tasks, sprints, discovery notes, and
                  attachments). A <strong>Data Processing Addendum (DPA)</strong>{' '}
                  is available on request at{' '}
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
                          Name, email, session/auth credentials, consent
                          timestamps (
                          <code className="font-mono text-[11px]">
                            terms_accepted_at
                          </code>
                          ,{' '}
                          <code className="font-mono text-[11px]">
                            privacy_accepted_at
                          </code>
                          ).
                        </td>
                        <td className="px-3.5 py-2.5">
                          Contract performance (Art. 6(1)(b)) &amp; legitimate
                          interests (Art. 6(1)(f)) for security and consent
                          proof.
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
                          Contract / Processor instructions (Art. 6(1)(b) /
                          Art. 28).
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
                            6(1)(a) — MATCH ACTUAL TOOLING]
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
                  <strong>Abandoned &amp; Expired Trial Accounts:</strong>{' '}
                  <strong>[EXPIRED TRIAL RETENTION POLICY]</strong>. We do not
                  sell personal data or use your workspace content to train
                  third-party AI or advertising models.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Sub-Processors, Recipients &amp; International Transfers
                </h2>
                <p>
                  We share personal data only as necessary to run the Service:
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
                      [LIST EMAIL PROVIDER, ANALYTICS, OR ERROR MONITORING TOOLS,
                      or &ldquo;None&rdquo;]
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
                  professional advisers bound by confidentiality, and to
                  acquirers or successors in connection with corporate
                  transactions (such as a merger or asset sale).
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
                  5. Your Rights, Children, Security, Breach Notice &amp; Automated Decisions
                </h2>
                <p>
                  Subject to applicable law, you have the right to request
                  access, rectification, erasure, data portability, restriction
                  of processing, objection to processing, and to withdraw
                  consent at any time (and opt out of any marketing
                  communications). We respond within 1 month (subject to
                  identity verification). Contact{' '}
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
                    <strong>Children:</strong> The Service is intended for users
                    aged 18+ and is not directed at minors.
                  </li>
                  <li>
                    <strong>Security &amp; Breach Notice:</strong> We implement
                    appropriate technical and organizational security measures
                    (including encryption in transit and access controls) and
                    will notify affected users and competent authorities of
                    personal data breaches as required by law.
                  </li>
                  <li>
                    <strong>Automated Decision-Making:</strong> We engage in{' '}
                    <strong>no automated decision-making</strong> (including
                    profiling) producing legal or similarly significant effects.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Supervisory Authorities, Updates &amp; Regional Notices
                </h2>
                <p>
                  You have the right to lodge a complaint with a supervisory
                  authority, including{' '}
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
                  ) or your local EU/UK data protection authority.
                </p>
                <p>
                  We may update this Privacy Policy from time to time and will
                  notify you via <strong>[CHANGE NOTICE METHOD]</strong>; prior
                  versions are tracked by version number and effective date.{' '}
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
                  1. 7-Day Free Trial (No Auto-Conversion)
                </h2>
                <p>
                  Every new Solo account on PlanaDeck Studio (
                  <strong>planadeckstudio.com</strong>) includes a{' '}
                  <strong>7-day free trial</strong> with no payment card
                  required. Because no card is collected at trial start, your
                  trial does not auto-convert into a paid plan; if you do not
                  upgrade, editing pauses while your boards remain viewable and
                  exportable to CSV.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. EU / UK 14-Day Consumer Withdrawal Right
                </h2>
                <p>
                  EU and UK consumers generally have a 14-day statutory right of
                  withdrawal for online purchases of digital services, subject
                  to statutory exceptions. Where digital service performance
                  begins immediately during the 14-day withdrawal window, you
                  may be asked at checkout to provide express prior consent and
                  acknowledge the loss of your withdrawal right once performance
                  begins, to the extent permitted by applicable law.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Paddle Refund Alignment &amp; Statutory Rights
                </h2>
                <p>
                  All paid orders are processed by <strong>Paddle.com</strong>{' '}
                  as Merchant of Record under{' '}
                  <a
                    href="https://www.paddle.com/legal/buyer-terms"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-900 underline hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300"
                  >
                    Paddle&rsquo;s Buyer Terms
                  </a>
                  .{' '}
                  <strong>
                    [CONFIRM REFUND POLICY WITH PADDLE — e.g. align with Paddle
                    14-day / digital content rules or non-refundable terms after
                    the 7-day trial]
                  </strong>
                  . Nothing in this Refund Policy limits mandatory statutory
                  consumer rights under applicable law.
                </p>
                <p>
                  For billing or refund inquiries, contact{' '}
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
