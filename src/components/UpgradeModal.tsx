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
    features: string[];
    ctaLabel: string;
  }
> = {
  solo: {
    title: 'Founding Lifetime Access',
    price: `$${PLAN_TIERS.solo.priceUsd}`,
    regularPrice: '$99',
    subtitle: '1 collaborator',
    features: [
      '1 collaborator (your personal workspace)',
      'First 50 licenses at $49 (regularly $99)',
      'All Kanban, Scrum, Discovery & Custom Product boards',
      'Active service lifetime with zero recurring fees',
    ],
    ctaLabel: `Unlock Founding Lifetime — $${PLAN_TIERS.solo.priceUsd}`,
  },
  team: {
    title: 'Founding Company Lifetime Access',
    price: `$${PLAN_TIERS.team.priceUsd}`,
    regularPrice: '$249',
    subtitle: 'Up to 10 collaborators',
    features: [
      'Up to 10 collaborators in a shared company workspace',
      'Founding rate of $149 (regularly $249)',
      'Shared workspace access when team invites launch',
      'All Kanban, Scrum, Discovery & Custom Product boards',
    ],
    ctaLabel: `Unlock Founding Company — $${PLAN_TIERS.team.priceUsd}`,
  },
};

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
      title="Founding Lifetime License"
      description={
        isLifetime
          ? 'Your Founding Lifetime License is active on this workspace.'
          : 'One-time payment for the active service lifetime of PlanaDeck Studio — first 50 licenses at founding pricing.'
      }
      maxWidthClass="max-w-lg"
    >
      {isLifetime ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/60">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div className="text-sm text-emerald-900 dark:text-emerald-100">
              <p className="font-semibold">
                Founding Lifetime Access unlocked
              </p>
              <p className="mt-1 text-emerald-800 dark:text-emerald-300">
                Your workspace includes full access across Minimal Kanban,
                Scrum Board, Discovery, and Custom Product Boards with unlimited
                tickets, analytics, and visual/CSV exports for the active
                service lifetime of PlanaDeck Studio.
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
          {isExpired && (
            <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <p>
                  Your 7-day free trial has ended. Unlock a Founding Lifetime
                  License to create, edit, or organize tickets and boards.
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

          {/* Two-option Tier Selector */}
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
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/25 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50/80 ring-1 ring-slate-900 dark:border-slate-100 dark:bg-slate-800/70 dark:ring-slate-100'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-900/50 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>{plan.title}</span>
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {plan.subtitle}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                      {plan.price}
                    </span>
                    <span className="text-xs text-slate-400 line-through tabular-nums dark:text-slate-500">
                      {plan.regularPrice}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      one-time
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {activePlan.title} Includes
              </div>
              {trialStatus.phase === 'active_trial' && (
                <div className="text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {trialStatus.remainingTimeLabel} left in trial
                </div>
              )}
            </div>

            <ul className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-700">
              {activePlan.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-900 dark:text-slate-100" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {checkoutNotice && (
            <div
              role="status"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {checkoutNotice}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleCheckoutClick}
              className="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:outline-slate-200"
            >
              {activePlan.ctaLabel}
            </button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              14-day refund policy · Applies to the active service lifetime of
              PlanaDeck Studio · Secure Merchant of Record checkout (no raw card
              data stored by PlanaDeck Studio)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <a
                href="/terms"
                onClick={(e) => handleLegalClick(e, '/terms')}
                className="underline hover:text-slate-900 dark:hover:text-slate-200"
              >
                Terms of Service
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/privacy"
                onClick={(e) => handleLegalClick(e, '/privacy')}
                className="underline hover:text-slate-900 dark:hover:text-slate-200"
              >
                Privacy Policy
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/refunds"
                onClick={(e) => handleLegalClick(e, '/refunds')}
                className="underline hover:text-slate-900 dark:hover:text-slate-200"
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
