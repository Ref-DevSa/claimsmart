import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiError } from "./api/client";
import { AuthProvider } from "./auth/AuthProvider";

/** Everything the screens share: server data (React Query) and who is signed in. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Try once more after a network or server error; never after "not found" or "no access".
            retry: (count, error) =>
              count < 1 &&
              !(error instanceof ApiError && error.status >= 400 && error.status < 500),
            // Tests retry straight away; people wait a moment first.
            retryDelay: import.meta.env.MODE === "test" ? 0 : undefined,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
