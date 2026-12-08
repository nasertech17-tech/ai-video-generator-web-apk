import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-[#151922] px-4 py-2.5 text-xs font-medium text-amber-200 shadow-lg"
    >
      <WifiOff className="h-4 w-4 text-amber-400 shrink-0" />
      <span>Offline mode — cached workspace and saved clips remain available.</span>
    </div>
  );
}
