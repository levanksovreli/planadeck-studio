import { LicenseState, PLAN_TIERS, PlanTier } from '../types/models';

export const TRIAL_DURATION_HOURS = 168;
export const TRIAL_DURATION_DAYS = 7;
export const MS_PER_HOUR = 60 * 60 * 1000;
export const MS_PER_DAY = 24 * MS_PER_HOUR;
export const TRIAL_DURATION_MS = TRIAL_DURATION_HOURS * MS_PER_HOUR;

export type TrialPhase = 'lifetime' | 'active_trial' | 'expired';

export interface TrialStatusInfo {
  phase: TrialPhase;
  daysLeft: number;
  hoursLeft: number;
  msRemaining: number;
  canEdit: boolean;
  /** Concise status label displayed in top bar */
  badgeLabel: string;
  /** Detailed 168-hour (7-day) countdown string for the trial top banner */
  remainingTimeLabel: string;
  /** Plan tier ('solo' | 'team'), defaulting to 'solo' */
  planTier: PlanTier;
  /** Total collaborator seats available on the workspace, defaulting to 1 */
  seatLimit: number;
  /** Active collaborator seats currently in use (owner counts as 1), defaulting to 1 */
  usedSeats: number;
}

export function formatRemainingTrialTime(msRemaining: number): string {
  if (msRemaining <= 0) return '0m';
  const totalMinutes = Math.max(1, Math.ceil(msRemaining / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h`;
  }
  if (hours >= 1) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function getTrialStatus(
  license: LicenseState,
  nowMs: number = Date.now()
): TrialStatusInfo {
  const planTier: PlanTier =
    license.planTier === 'advance'
      ? 'advance'
      : license.planTier === 'team'
        ? 'team'
        : 'solo';
  const defaultSeats = PLAN_TIERS[planTier].includedSeats;
  const seatLimit = Math.max(1, license.seatLimit ?? defaultSeats);
  const usedSeats = Math.max(1, license.usedSeats ?? 1);

  if (license.isLifetime) {
    return {
      phase: 'lifetime',
      daysLeft: 0,
      hoursLeft: 0,
      msRemaining: Infinity,
      canEdit: true,
      badgeLabel: 'Lifetime Pro',
      remainingTimeLabel: 'Active',
      planTier,
      seatLimit,
      usedSeats,
    };
  }

  if (license.simulatedExpired) {
    return {
      phase: 'expired',
      daysLeft: 0,
      hoursLeft: 0,
      msRemaining: 0,
      canEdit: false,
      badgeLabel: 'Trial Expired',
      remainingTimeLabel: '0m',
      planTier,
      seatLimit,
      usedSeats,
    };
  }

  const startedMs = Date.parse(license.trialStartedAt);
  if (Number.isNaN(startedMs)) {
    return {
      phase: 'active_trial',
      daysLeft: TRIAL_DURATION_DAYS,
      hoursLeft: TRIAL_DURATION_HOURS,
      msRemaining: TRIAL_DURATION_MS,
      canEdit: true,
      badgeLabel: `Free Trial: ${TRIAL_DURATION_DAYS} days left`,
      remainingTimeLabel: formatRemainingTrialTime(TRIAL_DURATION_MS),
      planTier,
      seatLimit,
      usedSeats,
    };
  }

  const elapsed = Math.max(0, nowMs - startedMs);
  const msRemaining = Math.max(0, TRIAL_DURATION_MS - elapsed);

  if (msRemaining <= 0) {
    return {
      phase: 'expired',
      daysLeft: 0,
      hoursLeft: 0,
      msRemaining: 0,
      canEdit: false,
      badgeLabel: 'Trial Expired',
      remainingTimeLabel: '0m',
      planTier,
      seatLimit,
      usedSeats,
    };
  }

  const daysLeft = Math.min(
    TRIAL_DURATION_DAYS,
    Math.max(1, Math.ceil(msRemaining / MS_PER_DAY))
  );
  const hoursLeft = Math.min(
    TRIAL_DURATION_HOURS,
    Math.max(1, Math.ceil(msRemaining / MS_PER_HOUR))
  );
  const dayWord = daysLeft === 1 ? 'day' : 'days';

  return {
    phase: 'active_trial',
    daysLeft,
    hoursLeft,
    msRemaining,
    canEdit: true,
    badgeLabel: `Free Trial: ${daysLeft} ${dayWord} left`,
    remainingTimeLabel: formatRemainingTrialTime(msRemaining),
    planTier,
    seatLimit,
    usedSeats,
  };
}

export function getProfileTrialStatus(
  profile: {
    trialStartedAt: string;
    isPaid: boolean;
    planTier?: PlanTier;
    seatLimit?: number;
    usedSeats?: number;
  },
  nowMs: number = Date.now(),
  overrides?: { simulatedLifetime?: boolean | null; simulatedExpired?: boolean }
): TrialStatusInfo {
  const isLifetime =
    overrides?.simulatedLifetime != null
      ? overrides.simulatedLifetime
      : profile.isPaid;

  return getTrialStatus(
    {
      trialStartedAt: profile.trialStartedAt,
      isLifetime,
      lifetimeUnlockedAt: isLifetime ? profile.trialStartedAt : null,
      provider: 'local_mvp',
      externalOrderId: null,
      simulatedExpired: Boolean(overrides?.simulatedExpired) && !isLifetime,
      planTier: profile.planTier,
      seatLimit: profile.seatLimit,
      usedSeats: profile.usedSeats,
    },
    nowMs
  );
}

export function canMutateWorkspace(
  license: LicenseState,
  nowMs: number = Date.now()
): boolean {
  return getTrialStatus(license, nowMs).canEdit;
}
