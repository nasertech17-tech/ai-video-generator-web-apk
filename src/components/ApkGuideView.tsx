import { useState } from 'react';
import { Check, Copy, Smartphone, Terminal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface CommandBlock {
  title: string;
  description: string;
  code: string;
}

const CAPACITOR_COMMANDS: CommandBlock[] = [
  {
    title: '1. Install Capacitor & Android platform',
    description: 'Run these commands in your project root folder.',
    code: `npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "ReelCraft" "com.reelcraft.studio" --web-dir=dist`,
  },
  {
    title: '2. Build the React frontend & add Android',
    description: 'Bundles your UI into dist/ and generates the native Android Studio project.',
    code: `npm run build
npx cap add android
npx cap sync android`,
  },
  {
    title: '3. Compile your debug APK directly from terminal',
    description: 'Requires Android SDK / JDK 17+ installed (or run Build > Build APK in Android Studio).',
    code: `cd android
./gradlew assembleDebug
# Output APK: android/app/build/outputs/apk/debug/app-debug.apk`,
  },
];

const BUBBLEWRAP_COMMANDS: CommandBlock[] = [
  {
    title: 'Alternative: TWA APK via Bubblewrap / PWABuilder',
    description: 'Wraps your deployed HTTPS PWA (with /manifest.json) into a lightweight Play-ready APK.',
    code: `npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://your-deployed-domain.com/manifest.json
bubblewrap build`,
  },
];

function CopyableCommand({ block }: { block: CommandBlock }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">{block.title}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{block.description}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0D11] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1C212D] whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#0B0D11] p-3.5 font-mono text-xs text-slate-200 leading-relaxed">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

export function ApkGuideView() {
  return (
    <div className="space-y-6">
      {/* PWA Direct Mobile Install Banner */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-white">
            <Smartphone className="h-5 w-5 text-[#3B82F6]" />
            <h1 className="font-display text-xl font-semibold">Mobile PWA & Android APK Guide</h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl">
            ReelCraft includes a production Service Worker and Web App Manifest at{' '}
            <code className="font-mono text-xs text-slate-200">/manifest.json</code> for direct
            phone installation, or you can package it into a native Android APK below.
          </p>
        </div>

        <PWAInstallButton />
      </section>

      {/* Security architecture note for APK builds */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#151922] p-5 space-y-2">
        <h2 className="font-display text-base font-semibold text-white">
          Important for APK Security: Keep your API key on the server
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Never put <code className="font-mono text-xs text-white">GEMINI_API_KEY</code> inside the
          APK or <code className="font-mono text-xs text-white">dist/</code> bundle. Deploy your
          Express server (<code className="font-mono text-xs text-white">server.ts</code>) to Cloud
          Run, Render, or Railway, and point{' '}
          <code className="font-mono text-xs text-white">capacitor.config.ts</code>{' '}
          <code className="font-mono text-xs text-white">server.url</code> (or your client fetch
          base URL) at that HTTPS backend.
        </p>
      </section>

      {/* Capacitor Commands */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-slate-200">
          <Terminal className="h-4 w-4 text-[#3B82F6]" />
          <h2 className="font-display text-lg font-semibold text-white">
            Capacitor WebView APK Commands
          </h2>
        </div>
        <div className="space-y-4">
          {CAPACITOR_COMMANDS.map((block) => (
            <CopyableCommand key={block.title} block={block} />
          ))}
        </div>
      </section>

      {/* Bubblewrap Commands */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          Trusted Web Activity (Bubblewrap)
        </h2>
        <div className="space-y-4">
          {BUBBLEWRAP_COMMANDS.map((block) => (
            <CopyableCommand key={block.title} block={block} />
          ))}
        </div>
      </section>
    </div>
  );
}
