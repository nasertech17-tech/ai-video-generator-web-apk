import { useEffect, useState } from 'react';
import { Clapperboard, CreditCard, Film, Smartphone } from 'lucide-react';
import { useAccountStore } from './hooks/useAccountStore';
import { STARTER_CLIPS } from './lib/presets';
import type { GeneratedClip } from './types/studio';
import { VideoStudioView } from './components/VideoStudioView';
import { LibraryView } from './components/LibraryView';
import { PricingAccountView } from './components/PricingAccountView';
import { ApkGuideView } from './components/ApkGuideView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type TabId = 'studio' | 'library' | 'pricing' | 'apk';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [liveKeyConfigured, setLiveKeyConfigured] = useState(false);

  const {
    account,
    currentPlan,
    switchPlan,
    deductCredits,
    addDemoTopUp,
    addClip,
    deleteClip,
  } = useAccountStore();

  const [activeClip, setActiveClip] = useState<GeneratedClip>(
    () => account.clips[0] || STARTER_CLIPS[0]
  );

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.liveKeyConfigured === 'boolean') {
          setLiveKeyConfigured(data.liveKeyConfigured);
        }
      })
      .catch(() => {
        // Offline or server unavailable; Demo Mode stays usable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenClipFromLibrary = (clip: GeneratedClip) => {
    setActiveClip(clip);
    setActiveTab('studio');
  };

  const navItems: { id: TabId; label: string; mobileLabel: string; icon: typeof Film }[] = [
    { id: 'studio', label: 'Studio', mobileLabel: 'Studio', icon: Clapperboard },
    { id: 'library', label: 'Library', mobileLabel: 'Library', icon: Film },
    { id: 'pricing', label: 'Pricing', mobileLabel: 'Plans', icon: CreditCard },
    { id: 'apk', label: 'APK Guide', mobileLabel: 'APK', icon: Smartphone },
  ];

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F1F5F9] flex flex-col">
      {/* Desktop Top Bar (3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0D11]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            ReelCraft
          </a>

          <nav aria-label="Primary navigation" className="flex items-center gap-7">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#3B82F6]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className="min-h-[40px] rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 tabular-nums"
          >
            {currentPlan.name} · {account.creditsRemaining} cr
          </button>
        </div>
      </header>

      {/* Mobile Sticky Top App Bar (compact 56px) */}
      <header className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#0B0D11]/95 backdrop-blur-md px-4 pt-safe">
        <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          ReelCraft
        </span>
        <button
          type="button"
          onClick={() => setActiveTab('pricing')}
          className="min-h-[40px] px-2 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0 tabular-nums"
        >
          {currentPlan.name} · {account.creditsRemaining} credits
        </button>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 pt-5 pb-24 md:py-8">
        {activeTab === 'studio' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  AI Video Studio
                </h1>
                <p className="mt-1 text-sm text-slate-400 tabular-nums">
                  {currentPlan.name} Tier · {account.creditsRemaining} credits available · Max{' '}
                  {currentPlan.maxDuration} · Up to {currentPlan.maxResolution.toUpperCase()}
                </p>
              </div>
              <PWAInstallButton compact />
            </div>

            <VideoStudioView
              planId={account.planId}
              creditsRemaining={account.creditsRemaining}
              liveKeyConfigured={liveKeyConfigured}
              activeClip={activeClip}
              onSelectClip={setActiveClip}
              onClipCreated={addClip}
              onDeductCredits={deductCredits}
              onNavigatePricing={() => setActiveTab('pricing')}
            />
          </div>
        )}

        {activeTab === 'library' && (
          <LibraryView
            clips={account.clips}
            onOpenClip={handleOpenClipFromLibrary}
            onDeleteClip={deleteClip}
            onCreateNew={() => setActiveTab('studio')}
          />
        )}

        {activeTab === 'pricing' && (
          <PricingAccountView
            account={account}
            onSwitchPlan={switchPlan}
            onAddDemoCredits={addDemoTopUp}
          />
        )}

        {activeTab === 'apk' && <ApkGuideView />}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px thumb zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0B0D11]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                  isActive ? 'text-[#3B82F6]' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
