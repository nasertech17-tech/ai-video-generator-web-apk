import { useEffect, useState } from 'react';
import { PLAN_TIERS, type PlanId } from '../shared/plans';
import { STARTER_CLIPS } from '../lib/presets';
import type { AccountState, GeneratedClip } from '../types/studio';

const STORAGE_KEY = 'reelcraft_account_v1';

function getNextMonthDateIso(): string {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

function getDefaultAccountState(): AccountState {
  return {
    planId: 'free',
    creditsRemaining: PLAN_TIERS.free.monthlyCredits,
    creditsUsedThisCycle: 0,
    cycleRenewsAt: getNextMonthDateIso(),
    clips: STARTER_CLIPS,
  };
}

export function useAccountStore() {
  const [account, setAccount] = useState<AccountState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultAccountState();
      const parsed = JSON.parse(raw) as Partial<AccountState>;
      const validPlan: PlanId =
        parsed.planId && parsed.planId in PLAN_TIERS ? parsed.planId : 'free';
      return {
        planId: validPlan,
        creditsRemaining:
          typeof parsed.creditsRemaining === 'number'
            ? parsed.creditsRemaining
            : PLAN_TIERS[validPlan].monthlyCredits,
        creditsUsedThisCycle:
          typeof parsed.creditsUsedThisCycle === 'number' ? parsed.creditsUsedThisCycle : 0,
        cycleRenewsAt: parsed.cycleRenewsAt || getNextMonthDateIso(),
        clips: Array.isArray(parsed.clips) ? parsed.clips : STARTER_CLIPS,
      };
    } catch {
      return getDefaultAccountState();
    }
  });

  useEffect(() => {
    try {
      // Persist metadata & non-ephemeral URLs cleanly without overflowing localStorage quota
      const storableClips = account.clips.slice(0, 12).map((clip) => ({
        ...clip,
        videoUrl: clip.videoUrl.startsWith('blob:') ? '' : clip.videoUrl,
      }));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...account,
          clips: storableClips,
        })
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [account]);

  const currentPlan = PLAN_TIERS[account.planId];

  const switchPlan = (nextPlanId: PlanId) => {
    const nextTier = PLAN_TIERS[nextPlanId];
    setAccount((prev) => ({
      ...prev,
      planId: nextPlanId,
      creditsRemaining: nextTier.monthlyCredits,
      creditsUsedThisCycle: 0,
      cycleRenewsAt: getNextMonthDateIso(),
    }));
  };

  const deductCredits = (amount: number) => {
    setAccount((prev) => ({
      ...prev,
      creditsRemaining: Math.max(0, prev.creditsRemaining - amount),
      creditsUsedThisCycle: prev.creditsUsedThisCycle + amount,
    }));
  };

  const addDemoTopUp = (amount = 25) => {
    setAccount((prev) => ({
      ...prev,
      creditsRemaining: prev.creditsRemaining + amount,
    }));
  };

  const addClip = (clip: GeneratedClip) => {
    setAccount((prev) => ({
      ...prev,
      clips: [clip, ...prev.clips],
    }));
  };

  const deleteClip = (clipId: string) => {
    setAccount((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c.id !== clipId),
    }));
  };

  return {
    account,
    currentPlan,
    switchPlan,
    deductCredits,
    addDemoTopUp,
    addClip,
    deleteClip,
  };
}
