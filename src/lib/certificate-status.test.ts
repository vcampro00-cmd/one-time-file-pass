import { describe, expect, it } from "vitest";
import { certificateState } from "./certificate-status";

const now = new Date("2026-12-30T12:00:00Z");
const base = { apple: "good" as const, expiresAt: new Date("2027-12-30T12:00:00Z"), deviceIncluded: true };

describe("certificateState", () => {
  it("is active only when Apple confirms it", () => {
    expect(certificateState(base, now)).toBe("active");
    expect(certificateState({ ...base, apple: "unknown" }, now)).toBe("unknown");
  });
  it("reports a certificate revoked by Apple", () => expect(certificateState({ ...base, apple: "revoked" }, now)).toBe("revoked"));
  it("reports an expired certificate", () => expect(certificateState({ ...base, expiresAt: now }, now)).toBe("expired"));
  it("reports an app signed for another phone", () => expect(certificateState({ ...base, deviceIncluded: false }, now)).toBe("not_covered"));
});
