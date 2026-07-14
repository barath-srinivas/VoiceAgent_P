import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { SecureLinkService } from "../secure-link.service.js";

describe("SecureLinkService", () => {
  it("creates a signed URL with booking code query param", () => {
    const service = new SecureLinkService(
      "https://portal.example.com/complete",
      "test-secret",
      72,
    );

    const { token, url } = service.create("NL-A742");

    expect(token).toHaveLength(32);
    expect(url).toMatch(
      /^https:\/\/portal\.example\.com\/complete\/[a-f0-9]{32}\?code=NL-A742$/,
    );
  });

  it("uses the configured secret for token generation", () => {
    const service = new SecureLinkService(
      "https://portal.example.com/complete",
      "test-secret",
      72,
    );

    const before = Date.now();
    const { token } = service.create("NL-A742");
    const after = Date.now();

    const expectedPrefixes = new Set<string>();
    for (let ts = before; ts <= after; ts += 1) {
      expectedPrefixes.add(
        createHmac("sha256", "test-secret")
          .update(`NL-A742:${ts}`)
          .digest("hex")
          .slice(0, 32),
      );
    }

    expect(expectedPrefixes.has(token)).toBe(true);
  });
});
