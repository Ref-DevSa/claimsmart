import type { Config } from "../../config";
import { createMockVerifier } from "./mockVerifier";
import type { TokenVerifier } from "./tokenVerifier";

export * from "./tokenVerifier";

/** Picks the sign-in method from AUTH_MODE. */
export function createTokenVerifier(config: Config): TokenVerifier {
  if (config.AUTH_MODE === "mock") return createMockVerifier(config.MOCK_AUTH_SIGNING_KEY!);
  return {
    // B11 adds Microsoft Entra External ID here, after checking the current
    // Microsoft docs (plan Rule 13). Until then, entra mode cannot sign anyone in.
    async verify() {
      throw new Error("AUTH_MODE=entra is added in build milestone B11.");
    },
  };
}
