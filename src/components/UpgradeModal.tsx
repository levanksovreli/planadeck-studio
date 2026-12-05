import React, { useEffect, useState } from 'react';
import { Check, Download, Lock, ShieldCheck, User, Users } from 'lucide-react';
import { PLAN_TIERS, PlanTier } from '../types/models';
import { TrialStatusInfo } from '../utils/trial';
import { Modal } from './Modal';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  trialStatus: TrialStatusInfo;
  initialPlan?: PlanTier;
  onUnlockLifetime: (planTier: PlanTier) => Promise<string | void> | string | void;
  onDownloadMyData?: () => void;
  onNavigateLegal?: (path: '/terms' | '/privacy' | '/refunds') => void;
}

const PLAN_DETAILS: Record<
  PlanTier,
  {
    title: string;
    price: string;
    regularPrice: string;
    subtitle: string;
    ctaLabel: string;
  }
> = {
  solo: {
    title: 'Solo',
    price: `$${PLAN_TIERS.solo.priceUsd}`,
    regularPrice: '$99',
    subtitle: '1 user',
    ctaLabel: `Get Solo — $${PLAN_TIERS.solo.priceUsd}`,
  },
  team: {
    title: 'Team',
    price: `$${PLAN_TIERS.team.priceUsd}`,
    regularPrice: '$249',
    subtitle: 'Up to 10 members',
    ctaLabel: `Get Team — $${PLAN_TIERS.team.priceUsd}`,
  },
};

const INCLUDED_FEATURES = [
  'All Kanban, Scrum & Product boards',
  'Analytics, custom fields & CSV/chart exports',
  'First 50 founding licenses — one-time payment',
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
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(initialPlan);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlan);
    } else {
      setCheckoutNotice(null);
    }
  }, [open, initialPlan]);

  const handleCheckoutClick = async () => {
    const message = await onUnlockLifetime(selectedPlan);
    if (typeof message === 'string' && message) {
      setCheckoutNotice(message);
    }
  };

  const activePlan = PLAN_DETAILS[selectedPlan];

  const handleLegalClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: '/terms' | '/privacy' | '/refunds'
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
      maxWidthClass="max-w-lg"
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

          {/* Two Crisp Plan Cards */}
          <div
            role="radiogroup"
            aria-label="Lifetime plan tier"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {(['solo', 'team'] as const).map((tierKey) => {
              const plan = PLAN_DETAILS[tierKey];
              const isSelected = selectedPlan === tierKey;
              const Icon = tierKey === 'solo' ? User : Users;
              return (
                <button
                  key={tierKey}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setSelectedPlan(tierKey);
                    setCheckoutNotice(null);
                  }}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/25 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50/70 dark:border-slate-200 dark:bg-slate-800/70'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-white/[0.08] dark:bg-slate-900/50 dark:hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>{plan.title}</span>
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {plan.subtitle}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-400 line-through tabular-nums dark:text-slate-500">
                      {plan.regularPrice}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3 Light Checkmark Lines */}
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

          {/* Minimal CTA & Single-Line Footer */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleCheckoutClick}
              className="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:outline-slate-200"
            >
              {activePlan.ctaLabel}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>14-day refund</span>
              <span aria-hidden="true">·</span>
              <a
                href="/terms"
                onClick={(e) => handleLegalClick(e, '/terms')}
                className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
              >
                Terms
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/privacy"
                onClick={(e) => handleLegalClick(e, '/privacy')}
                className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
              >
                Privacy
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/refunds"
                onClick={(e) => handleLegalClick(e, '/refunds')}
                className="hover:text-slate-900 hover:underline dark:hover:text-slate-200"
              >
                Refund Policy
              </a>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
