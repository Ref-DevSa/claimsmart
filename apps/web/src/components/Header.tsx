import { Link, NavLink, useNavigate } from "react-router";
import { homeFor, useAuth } from "../auth/AuthProvider";
import { Logo } from "./Logo";

/**
 * Role-aware header (PRD 8.3). Visitors see the logo; policyholders a white bar
 * with their name; assessors the navy bar with "Claims queue" (S2, S7 designs).
 */
export function Header() {
  const { state, signOut } = useAuth();
  const navigate = useNavigate();
  const user = state.status === "signedIn" ? state.user : null;

  const handleSignOut = () => {
    signOut();
    navigate("/", { replace: true });
  };

  if (user?.role === "Assessor") {
    return (
      <header className="bg-brand text-surface">
        <div className="mx-auto flex min-h-15 max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-2 sm:px-8">
          <div className="flex items-center gap-8">
            <Link to="/assessor" aria-label="ClaimSmart home">
              <Logo light />
            </Link>
            <NavLink
              to="/assessor"
              end
              className={({ isActive }) =>
                `border-b-3 py-3 text-base font-semibold ${isActive ? "border-accent-line" : "border-transparent"}`
              }
            >
              Claims queue
            </NavLink>
          </div>
          <div className="flex items-center gap-5 text-base">
            <span>{user.fullName} · Assessor</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-11 font-semibold underline-offset-4 hover:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-15 max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-8">
        <Link to={user ? homeFor(user.role) : "/"} aria-label="ClaimSmart home">
          <Logo />
        </Link>
        {user && (
          <div className="flex items-center gap-4 text-base">
            <span className="hidden text-muted sm:inline">{user.fullName}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-11 font-semibold text-action underline-offset-4 hover:underline"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
