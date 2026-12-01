import type { Role } from "@claimsmart/shared";
import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { Skeleton } from "../components/Skeleton";
import { NotFound } from "../screens/public/NotFound";
import { useAuth } from "./AuthProvider";

/**
 * Plan 11: signed out → S1 (T-NAV-1); wrong role → "You don't have access to
 * this page." (T-NAV-3). This only shapes the screens: the API enforces every
 * rule itself (BR13), so hiding a page is never the protection.
 */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { state } = useAuth();
  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Skeleton lines={4} label="Loading" />
      </div>
    );
  }
  if (state.status === "signedOut") return <Navigate to="/" replace />;
  if (state.user.role !== role) return <NotFound variant="noAccess" />;
  return <>{children}</>;
}
