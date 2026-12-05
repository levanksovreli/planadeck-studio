import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Download,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { PLAN_TIERS, PlanTier, calculateAdvancePlan } from '../types/models';
import { TrialStatusInfo } from '../utils/trial';
import { Modal } from './Modal';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  trialStatus: TrialStatusInfo;
  initialPlan?: PlanTier;
  onUnlockLifetime: (
    planTier: PlanTier,
    advanceExtraBlocks?: number
  ) => Promise<string | void> | string | void;
  onDownloadMyData?: () => void;
  onNavigateLegal?: (path: '/terms' | '/privacy') => void;
}

const INCLUDED_FEATURES = [
  'All Kanban, Scrum & Product boards',
  'Analytics, custom fields & CSV/chart exports',
  'One-time payment — no monthly or annual fees',
];

export function UpgradeModal({
  open,
  onClose,
  trialStatus,
  initialPlan = 'solo',
  onUnlockLifetime,
  onDownloadMyData,
  onNavigateLegal,
}: UpgradeModalProps) {
  const isLifetime = trialStatus.phase === 'lifetime';
  const isExpired = trialStatus.phase === 'expired';
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(
    initialPlan === 'advance' ? 'team' : initialPlan
  );
  const [advanceBlocks] = useState<number>(1);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlan === 'advance' ? 'team' : initialPlan);
    } else {
      setCheckoutNotice(null);
    }
  }, [open, initialPlan]);

  const advanceCalc = calculateAdvancePlan(advanceBlocks);

  const planCards: Array<{
    key: PlanTier;
    title: string;
    price: string;
    subtitle: string;
    caption: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'solo',
      title: 'Solo',
      price: `$${PLAN_TIERS.solo.priceUsd}`,
      subtitle: '1 user',
      caption: 'Personal workspace',
      icon: User,
    },
    {
      key: 'team',
      title: 'Team',
      price: `$${PLAN_TIERS.team.priceUsd}`,
      subtitle: 'Up to 100 users',
      caption: 'Growing teams',
      icon: Users,
    },
    {
      key: 'advance',
      title: 'Advance',
      price: 'Coming Soon',
      subtitle: '+50 users',
      caption: 'Seat expansion',
      icon: Building2,
    },
  ];

  const activePrice =
    selectedPlan === 'advance'
      ? advanceCalc.priceUsd
      : PLAN_TIERS[selectedPlan].priceUsd;

  const activeTitle =
    selectedPlan === 'solo'
      ? 'Solo'
      : selectedPlan === 'team'
        ? 'Team'
        : 'Advance';

  const ctaLabel = `Get ${activeTitle} — $${activePrice}`;

  const handleCheckoutClick = async () => {
    const safePlan: PlanTier = selectedPlan === 'advance' ? 'team' : selectedPlan;
    const message = await onUnlockLifetime(safePlan);
    if (typeof message === 'string' && message) {
      setCheckoutNotice(message);
    }
  };

  const handleLegalClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: '/terms' | '/privacy'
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
    onClose();
    onNavigateLegal(path);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lifetime Access"
      description={
        isLifetime
          ? 'Your Lifetime Access license is active on this workspace.'
          : undefined
      }
      maxWidthClass="max-w-xl"
    >
      {isLifetime ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/60">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div className="text-sm text-emerald-900 dark:text-emerald-100">
              <p className="font-semibold">Lifetime Access unlocked</p>
              <p className="mt-1 text-emerald-800 dark:text-emerald-300">
                Full access across all Kanban, Scrum, Discovery, and Custom
                Product boards with unlimited tickets, analytics, and exports.
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              Continue Working
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Subtitle + Subtle Inline Trial Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Pay once. No monthly subscriptions.
            </p>
            {trialStatus.phase === 'active_trial' && (
              <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums dark:border-white/[0.08] dark:bg-slate-800/80 dark:text-slate-300">
                {trialStatus.remainingTimeLabel} left in trial
              </span>
            )}
          </div>

          {isExpired && (
            <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <p>
                  Your 7-day free trial has ended. Unlock Lifetime Access to
                  create, edit, or organize tickets and boards.
                </p>
              </div>
              {onDownloadMyData && (
                <div>
                  <button
                    type="button"
                    onClick={onDownloadMyData}
                    className="inline-flex items-center gap-2 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 transition-colors hover:bg-rose-100/60 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200 dark:hover:bg-rose-950"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>Download My Data (CSV)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Three Crisp Single-Price Plan Cards */}
          <div
            role="radiogroup"
            aria-label="Lifetime plan tier"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {planCards.map((plan) => {
              const isComingSoon = plan.key === 'advance';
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
                    if (isComingSoon) return;
                    setSelectedPlan(plan.key);
                    setCheckoutNotice(null);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/25 ${
                    isComingSoon
                      ? 'cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-75 dark:border-white/[0.06] dark:bg-slate-900/30'
                      : isSelected
                        ? 'cursor-pointer border-slate-900 bg-slate-50/70 dark:border-slate-200 dark:bg-slate-800/70'
                        : 'cursor-pointer border-slate-200/80 bg-white hover:border-slate-300 dark:border-white/[0.08] dark:bg-slate-900/50 dark:hover:border-white/[0.16]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>{plan.title}</span>
                      </span>
                      {isComingSoon && (
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Coming Soon
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {plan.subtitle}
                    </div>
                  </div>

                  <div className="mt-3">
                    {isComingSoon ? (
                      <div className="font-display text-base font-semibold tracking-tight text-slate-500 dark:text-slate-400">
                        Coming Soon
                      </div>
                    ) : (
                      <div className="flex items-baseline gap-1.5">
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

          {/* +50 Users Seat Calculator (Coming Soon) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 opacity-75 dark:border-white/[0.08] dark:bg-slate-800/40">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span>+50 users seat expansion</span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Coming Soon
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Upcoming feature — +50 user seat blocks are coming soon.
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled
                aria-label="Decrease 50-user block (Coming Soon)"
                className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
              >
                <Minus className="h-3.5 w-3.5 shrink-0" />
              </button>
              <span className="min-w-[68px] text-center text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                +{advanceBlocks * 50} users
              </span>
              <button
                type="button"
                disabled
                aria-label="Increase 50-user block (Coming Soon)"
                className="inline-flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>

          {/* 3 Concise Feature Lines */}
          <ul className="space-y-2 px-1">
            {INCLUDED_FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300"
              >
                <Check className="h-4 w-4 shrink-0 text-slate-900 dark:text-slate-100" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          {checkoutNotice && (
            <div
              role="status"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {checkoutNotice}
            </div>
          )}

          {/* Dynamic CTA & Single-Line Footer */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleCheckoutClick}
              className="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:outline-slate-200"
            >
              {ctaLabel}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <a
                href="/terms"
                onClick={(e) => handleLegalClick(e, '/terms')}
                className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
              >
                Terms of Service
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/privacy"
                onClick={(e) => handleLegalClick(e, '/privacy')}
                className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
              >
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
