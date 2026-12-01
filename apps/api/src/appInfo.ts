import { APP_NAME } from "@claimsmart/shared";

// Proves the API can import the shared package. Used by the health route in B1.
export function appInfo() {
  return { name: APP_NAME, service: "api" } as const;
}
