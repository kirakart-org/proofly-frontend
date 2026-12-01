export type ReferralStatus = "invited" | "pending" | "qualified";

export type ReferralItem = {
  id: string;
  label: string;
  joinedAt: string | null;
  status: ReferralStatus;
  qualifiedAt: string | null;
};

export type ReferralReward = {
  id: string;
  milestone: string;
  rewardDays: number;
  earnedAt: string | null;
  status: string;
};

export type ReferralSummary = {
  referralCode: string;
  referralLink: string;
  invitedCount: number;
  qualifiedCount: number;
  qualifiedTowardNextReward: number;
  referralsNeeded: number;
  rewardDays: number;
  referrals: ReferralItem[];
  rewards: ReferralReward[] | null;
};

export const REFERRAL_REWARD_TARGET = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : fallback;
}

function readOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function readDateValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

function normalizeReferralStatus(value: unknown): ReferralStatus {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (raw === "qualified" || raw === "complete" || raw === "completed") return "qualified";
  if (raw === "pending" || raw === "in_progress" || raw === "in-progress") return "pending";
  return "invited";
}

function readReferralLabel(record: Record<string, unknown>): string {
  const candidates = [
    record.business_name,
    record.referred_business_name,
    record.business,
    record.name,
    record.user_name,
    record.username,
    record.email,
    record.referred_email,
    record.referred_user_email,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    if (isRecord(candidate)) {
      const nested =
        readOptionalString(candidate.name) ??
        readOptionalString(candidate.business_name) ??
        readOptionalString(candidate.email) ??
        readOptionalString(candidate.username);
      if (nested) return nested;
    }
  }

  return "Referred business";
}

function readReferralItem(value: unknown, index: number): ReferralItem | null {
  if (!isRecord(value)) return null;

  const idValue =
    value.id ??
    value.referral_id ??
    value.referred_user_id ??
    value.user_id ??
    value.business_id;
  const id =
    typeof idValue === "number" || typeof idValue === "string"
      ? String(idValue)
      : `referral-${index}`;

  return {
    id,
    label: readReferralLabel(value),
    joinedAt: readDateValue(
      value.joined_at ??
        value.date_joined ??
        value.created_at ??
        value.registered_at ??
        value.invited_at,
    ),
    status: normalizeReferralStatus(value.status ?? value.referral_status ?? value.state),
    qualifiedAt: readDateValue(
      value.qualified_at ??
        value.qualification_date ??
        value.qualified_on ??
        value.completed_at,
    ),
  };
}

function readRewardItem(value: unknown, index: number): ReferralReward | null {
  if (!isRecord(value)) return null;

  const idValue = value.id ?? value.reward_id ?? value.milestone ?? index;
  const milestone =
    readOptionalString(value.milestone) ??
    readOptionalString(value.title) ??
    readOptionalString(value.label) ??
    `Reward ${index + 1}`;
  const rewardDays = readNonNegativeInt(
    value.reward_days ?? value.days ?? value.pro_days,
    30,
  );
  const status =
    readOptionalString(value.status) ??
    readOptionalString(value.state) ??
    "Earned";

  return {
    id: String(idValue),
    milestone,
    rewardDays,
    earnedAt: readDateValue(value.earned_at ?? value.date_earned ?? value.created_at),
    status,
  };
}

export function readReferralSummary(value: unknown): ReferralSummary {
  if (!isRecord(value)) {
    throw new Error("The referral response was incomplete or invalid.");
  }

  const referralCode = readOptionalString(value.referral_code);
  const referralLink = readOptionalString(value.referral_link);

  if (!referralCode || !referralLink) {
    throw new Error("The referral response did not include a referral code or link.");
  }

  const referralsRaw = Array.isArray(value.referrals) ? value.referrals : [];
  const referrals = referralsRaw
    .map((item, index) => readReferralItem(item, index))
    .filter((item): item is ReferralItem => item !== null);

  const rewardsSource =
    value.rewards ?? value.reward_history ?? value.referral_rewards ?? null;
  const rewards = Array.isArray(rewardsSource)
    ? rewardsSource
        .map((item, index) => readRewardItem(item, index))
        .filter((item): item is ReferralReward => item !== null)
    : null;

  const qualifiedCount = readNonNegativeInt(value.qualified_count);
  const rewardDays = Math.max(1, readNonNegativeInt(value.reward_days, 30) || 30);
  const progressTowardNext = qualifiedCount % REFERRAL_REWARD_TARGET;

  return {
    referralCode,
    referralLink,
    invitedCount: readNonNegativeInt(value.invited_count),
    qualifiedCount,
    // Kept for compatibility; UI progress is derived from qualifiedCount.
    qualifiedTowardNextReward: progressTowardNext,
    referralsNeeded:
      progressTowardNext === 0
        ? REFERRAL_REWARD_TARGET
        : REFERRAL_REWARD_TARGET - progressTowardNext,
    rewardDays,
    referrals,
    rewards,
  };
}

export type ReferralRewardProgress = {
  qualifiedCount: number;
  progressTowardNext: number;
  displayProgress: number;
  remainingForNext: number;
  isMilestoneComplete: boolean;
  calculatedRewardDays: number;
  rewardDaysPerMilestone: number;
  progressPercent: number;
  primaryLabel: string;
  secondaryLabel: string;
};

export function getReferralRewardProgress(
  summary: ReferralSummary,
): ReferralRewardProgress {
  const qualifiedCount = summary.qualifiedCount;
  const rewardDaysPerMilestone = summary.rewardDays;
  const progressTowardNext = qualifiedCount % REFERRAL_REWARD_TARGET;
  const isMilestoneComplete = qualifiedCount > 0 && progressTowardNext === 0;
  const calculatedRewardDays =
    Math.floor(qualifiedCount / REFERRAL_REWARD_TARGET) * rewardDaysPerMilestone;
  const remainingForNext =
    progressTowardNext === 0
      ? REFERRAL_REWARD_TARGET
      : REFERRAL_REWARD_TARGET - progressTowardNext;
  const displayProgress = isMilestoneComplete
    ? REFERRAL_REWARD_TARGET
    : progressTowardNext;
  const progressPercent = Math.min(
    100,
    Math.round((displayProgress / REFERRAL_REWARD_TARGET) * 100),
  );

  const remainingLabel = `${remainingForNext} more qualified referral${
    remainingForNext === 1 ? "" : "s"
  }`;

  let primaryLabel: string;
  let secondaryLabel: string;

  if (isMilestoneComplete) {
    primaryLabel = `Reward earned: ${rewardDaysPerMilestone} days`;
    secondaryLabel = `${remainingLabel} to earn your next reward.`;
  } else if (qualifiedCount === 0) {
    primaryLabel = `0 of ${REFERRAL_REWARD_TARGET} qualified referrals`;
    secondaryLabel = `${remainingLabel} to earn your reward.`;
  } else {
    primaryLabel = `${progressTowardNext} of ${REFERRAL_REWARD_TARGET} toward your next reward.`;
    secondaryLabel = `${remainingLabel} to earn your next reward.`;
  }

  return {
    qualifiedCount,
    progressTowardNext,
    displayProgress,
    remainingForNext,
    isMilestoneComplete,
    calculatedRewardDays,
    rewardDaysPerMilestone,
    progressPercent,
    primaryLabel,
    secondaryLabel,
  };
}

export function getReferralProgressPercent(summary: ReferralSummary): number {
  return getReferralRewardProgress(summary).progressPercent;
}

export function formatReferralDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatReferralStatus(status: ReferralStatus): string {
  return `${status[0].toUpperCase()}${status.slice(1)}`;
}

export const REFERRAL_CODE_STORAGE_KEY = "prooflynk_referral_code";

export function normalizeReferralCode(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function captureReferralCodeFromSearch(search: string): string | null {
  const referralCode = normalizeReferralCode(
    new URLSearchParams(search.startsWith("?") ? search : `?${search}`).get("ref"),
  );
  if (!referralCode || typeof window === "undefined") return referralCode;

  try {
    window.localStorage.setItem(REFERRAL_CODE_STORAGE_KEY, referralCode);
  } catch {
    // Ignore storage failures and still return the captured code for this session.
  }

  return referralCode;
}

export function getStoredReferralCode(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return normalizeReferralCode(window.localStorage.getItem(REFERRAL_CODE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearStoredReferralCode(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(REFERRAL_CODE_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
