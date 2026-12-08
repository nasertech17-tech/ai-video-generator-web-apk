import { useState } from 'react';
import { Check, CreditCard, PlusCircle, ShieldCheck, X } from 'lucide-react';
import { PLAN_TIERS, type PlanId, type PlanTier } from '../shared/plans';
import type { AccountState } from '../types/studio';

interface PricingAccountViewProps {
  account: AccountState;
  onSwitchPlan: (planId: PlanId) => void;
  onAddDemoCredits: (amount: number) => void;
}

export function PricingAccountView({
  account,
  onSwitchPlan,
  onAddDemoCredits,
}: PricingAccountViewProps) {
  const [checkoutPlan, setCheckoutPlan] = useState<PlanTier | null>(null);
  const activeTier = PLAN_TIERS[account.planId];
  const usageRatio = Math.min(
    100,
    Math.round(
      (account.creditsRemaining / Math.max(1, activeTier.monthlyCredits)) * 100
    )
  );
  const renewalLabel = new Date(account.cycleRenewsAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleConfirmSwitch = () => {
    if (!checkoutPlan) return;
    onSwitchPlan(checkoutPlan.id);
    setCheckoutPlan(null);
  };

  return (
    <div className="space-y-8">
      {/* Account Dashboard Summary */}
      <section
        aria-label="Account credit dashboard"
        className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">Active Subscription Tier</p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-white">
              {activeTier.name} Plan
              <span className="ml-2 font-mono text-base font-normal text-slate-400 tabular-nums">
                ${activeTier.monthlyPriceUsd}/mo
              </span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {activeTier.commercialRights} · {activeTier.renderQueue} · Renews {renewalLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAddDemoCredits(25)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1C212D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#252B3B] transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4 text-[#60A5FA]" />
            <span>Add 25 Test Credits</span>
          </button>
        </div>

        {/* 4-column KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/[0.06]">
          <div>
            <p className="text-xs text-slate-400">Remaining Credits</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
              {account.creditsRemaining}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Used This Cycle</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-200 tabular-nums">
              {account.creditsUsedThisCycle}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Max Export Quality</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-200 uppercase tabular-nums">
              {activeTier.maxResolution}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Watermark Policy</p>
            <p
              className={`mt-1 text-base font-semibold ${
                activeTier.watermark ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {activeTier.watermark ? 'Visible Overlay' : 'Removed'}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>Monthly credit allowance</span>
            <span>
              {account.creditsRemaining} / {activeTier.monthlyCredits} cr
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B0D11]">
            <div
              className="h-full bg-[#2563EB] transition-all duration-300"
              style={{ width: `${usageRatio}%` }}
            />
          </div>
        </div>
      </section>

      {/* Tiered Pricing Grid */}
      <section aria-label="Subscription plans" className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Creator & Studio Plans
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Simulated billing is enabled so you can switch tiers and test watermark removal or 4K
            locks before connecting Stripe.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {(Object.values(PLAN_TIERS) as PlanTier[]).map((tier) => {
            const isCurrent = tier.id === account.planId;
            return (
              <div
                key={tier.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 space-y-5 ${
                  isCurrent
                    ? 'border-[#3B82F6] bg-[#182032]'
                    : 'border-white/[0.08] bg-[#151922]'
                }`}
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-white">{tier.name}</h3>
                      {isCurrent && (
                        <span className="text-xs font-medium text-[#60A5FA]">Active</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{tier.audience}</p>
                  </div>

                  <div className="flex items-baseline gap-1 pt-1">
                    <span className="font-display text-3xl font-bold text-white tabular-nums">
                      ${tier.monthlyPriceUsd}
                    </span>
                    <span className="text-xs text-slate-400">/month</span>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] space-y-2 text-xs text-slate-300">
                    {tier.highlights.map((item) => (
                      <div key={item} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-[#3B82F6] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{tier.commercialRights}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => setCheckoutPlan(tier)}
                  className={`w-full min-h-[44px] rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'border border-white/10 bg-[#0B0D11] text-slate-400 cursor-default'
                      : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Switch to ${tier.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Simulated Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151922] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Confirm Plan Switch
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                aria-label="Close checkout dialog"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#0B0D11] p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-white">{checkoutPlan.name} Tier</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  ${checkoutPlan.monthlyPriceUsd}/mo
                </span>
              </div>
              <p className="text-xs text-slate-400 tabular-nums">
                Grants {checkoutPlan.monthlyCredits} credits · Max {checkoutPlan.maxDuration} · Up to{' '}
                {checkoutPlan.maxResolution.toUpperCase()} ·{' '}
                {checkoutPlan.watermark ? 'Watermarked' : 'No watermark'}
              </p>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed flex items-start gap-2">
              <CreditCard className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Demo billing mode: no real card is charged. In production, connect this confirmation
                button to a Stripe Checkout Session via your Express backend.
              </span>
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/10 bg-[#0B0D11] text-xs font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSwitch}
                className="flex-1 min-h-[44px] rounded-xl bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Activate {checkoutPlan.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
