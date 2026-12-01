import { ShieldIcon } from "./icons";

/** Shield-and-tick mark plus the word "ClaimSmart" (S10). `light` for navy backgrounds. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-bold text-lg ${light ? "text-surface" : "text-brand"}`}
    >
      <ShieldIcon size={26} />
      <span>ClaimSmart</span>
    </span>
  );
}
