import { useOnline } from "../hooks/useOnline";
import { WifiOffIcon } from "./icons";

/** PRD 8.1: shown under the header while the connection is down. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 bg-banner px-4 py-2 text-sm text-surface sm:px-8"
    >
      <WifiOffIcon size={16} />
      You're offline. Changes will be saved when you reconnect.
    </div>
  );
}
