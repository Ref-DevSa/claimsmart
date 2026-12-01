import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

// A fake ClaimSmart API for screen tests (MSW answers the app's real fetch calls).
// Fictional people only.

export const API = "http://localhost:3001/api";

export const people = {
  Policyholder: {
    id: "u-lerato",
    fullName: "Lerato Mokoena",
    email: "lerato.demo@example.com",
    role: "Policyholder",
  },
  Assessor: {
    id: "u-johan",
    fullName: "Johan van Wyk",
    email: "johan.assessor@example.com",
    role: "Assessor",
  },
} as const;

const TOKENS: Record<string, keyof typeof people> = {
  "ph-token": "Policyholder",
  "as-token": "Assessor",
};

export const handlers = [
  // Empty lists unless a test sets up claims (tests/helpers/fakeClaimsApi.ts).
  http.get(`${API}/policies`, () => HttpResponse.json([])),
  http.get(`${API}/claims`, () => HttpResponse.json([])),
  http.get(`${API}/assessor/claims`, () =>
    HttpResponse.json({ page: 1, pageSize: 20, total: 0, items: [] }),
  ),
  http.get(`${API}/assessor/summary`, () =>
    HttpResponse.json({ submitted: 0, inReview: 0, moreInfoNeeded: 0, decidedThisWeek: 0 }),
  ),
  http.get(`${API}/me`, ({ request }) => {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const role = TOKENS[token];
    if (!role) {
      return HttpResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "Please sign in again." } },
        { status: 401 },
      );
    }
    return HttpResponse.json(people[role]);
  }),
  http.post(`${API}/dev/token`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string };
    const entry = Object.entries(people).find(([, p]) => p.email === email);
    if (!entry)
      return HttpResponse.json({ error: { code: "INTERNAL", message: "x" } }, { status: 500 });
    const [role, person] = entry;
    return HttpResponse.json({
      accessToken: role === "Policyholder" ? "ph-token" : "as-token",
      expiresIn: 3600,
      user: { fullName: person.fullName, email: person.email, role },
    });
  }),
];

export const server = setupServer(...handlers);

/** Call once at the top of a test file that talks to the API. */
export function useFakeApi() {
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => {
    server.resetHandlers();
    sessionStorage.clear();
  });
  afterAll(() => server.close());
}

/** Start a test already signed in as this role (the app reads the token at start-up). */
export function signInAs(role: keyof typeof people | null) {
  sessionStorage.clear();
  if (role)
    sessionStorage.setItem("claimsmart.token", role === "Policyholder" ? "ph-token" : "as-token");
}
