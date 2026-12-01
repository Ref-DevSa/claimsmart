import type { ReactNode } from "react";
import { Route, Routes } from "react-router";
import { RequireRole } from "./auth/RequireRole";
import { AppLayout } from "./layouts/AppLayout";
import { ComingSoon } from "./screens/ComingSoon";
import { ClaimDetails } from "./screens/policyholder/ClaimDetails";
import { DocumentsStep } from "./screens/policyholder/DocumentsStep";
import { IncidentStep } from "./screens/policyholder/IncidentStep";
import { MyClaims } from "./screens/policyholder/MyClaims";
import { ReviewStep } from "./screens/policyholder/ReviewStep";
import { Landing } from "./screens/public/Landing";
import { NotFound } from "./screens/public/NotFound";

// PRD 7.2 routes. Assessor screens show a development placeholder until B10.

const policyholder = (screen: ReactNode) => <RequireRole role="Policyholder">{screen}</RequireRole>;
const assessor = (screen: ReactNode) => <RequireRole role="Assessor">{screen}</RequireRole>;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Landing />} />

        <Route path="policyholder" element={policyholder(<MyClaims />)} />
        <Route path="claims/new" element={policyholder(<IncidentStep />)} />
        <Route path="claims/:id/edit/incident" element={policyholder(<IncidentStep />)} />
        <Route path="claims/:id/edit/documents" element={policyholder(<DocumentsStep />)} />
        <Route path="claims/:id/edit/review" element={policyholder(<ReviewStep />)} />
        <Route path="claims/:id" element={policyholder(<ClaimDetails />)} />

        <Route
          path="assessor"
          element={assessor(<ComingSoon title="Claims queue" milestone="B10" />)}
        />
        <Route
          path="assessor/claims/:id"
          element={assessor(<ComingSoon title="Claim review" milestone="B10" />)}
        />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
