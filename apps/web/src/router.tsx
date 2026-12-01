import { Route, Routes } from "react-router";
import { useAuth } from "./auth/AuthProvider";
import { RequireRole } from "./auth/RequireRole";
import { AppLayout } from "./layouts/AppLayout";
import { ComingSoon } from "./screens/ComingSoon";
import { Landing } from "./screens/public/Landing";
import { NotFound } from "./screens/public/NotFound";

// PRD 7.2 routes. Screens not built yet show a development placeholder.

function PolicyholderHome() {
  const { state } = useAuth();
  const firstName = state.status === "signedIn" ? state.user.fullName.split(" ")[0] : "";
  return (
    <ComingSoon title="My policies and claims" milestone="B9" greeting={`Hello, ${firstName}`} />
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Landing />} />
        <Route
          path="policyholder"
          element={
            <RequireRole role="Policyholder">
              <PolicyholderHome />
            </RequireRole>
          }
        />
        <Route
          path="claims/*"
          element={
            <RequireRole role="Policyholder">
              <ComingSoon title="Your claim" milestone="B9" />
            </RequireRole>
          }
        />
        <Route
          path="assessor"
          element={
            <RequireRole role="Assessor">
              <ComingSoon title="Claims queue" milestone="B10" />
            </RequireRole>
          }
        />
        <Route
          path="assessor/claims/:id"
          element={
            <RequireRole role="Assessor">
              <ComingSoon title="Claim review" milestone="B10" />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
