import type { Role } from "@claimsmart/shared";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch, tokenStore } from "../api/client";

// Who is signed in (plan 5, B8). In mock mode, "signing in" asks the API's
// development-only demo sign-in for a token. In Azure (B11) this provider uses
// Microsoft Entra External ID instead; screens don't change.

export interface Me {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

type AuthState = { status: "loading" } | { status: "signedOut" } | { status: "signedIn"; user: Me };

interface AuthContextValue {
  state: AuthState;
  signInAsDemo(email: string): Promise<Me>;
  signOut(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const homeFor = (role: Role) => (role === "Assessor" ? "/assessor" : "/policyholder");

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    tokenStore.get() ? { status: "loading" } : { status: "signedOut" },
  );

  // A token from earlier in this browser session: check it is still good.
  useEffect(() => {
    if (state.status !== "loading") return;
    let cancelled = false;
    apiFetch<Me>("/me")
      .then((user) => !cancelled && setState({ status: "signedIn", user }))
      .catch(() => {
        tokenStore.clear();
        if (!cancelled) setState({ status: "signedOut" });
      });
    return () => {
      cancelled = true;
    };
  }, [state.status]);

  const signInAsDemo = useCallback(async (email: string) => {
    const { accessToken } = await apiFetch<{ accessToken: string }>("/dev/token", {
      method: "POST",
      json: { email },
    });
    tokenStore.set(accessToken);
    const user = await apiFetch<Me>("/me");
    setState({ status: "signedIn", user });
    return user;
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setState({ status: "signedOut" });
  }, []);

  const value = useMemo(() => ({ state, signInAsDemo, signOut }), [state, signInAsDemo, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
