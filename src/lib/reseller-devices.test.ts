import { describe, expect, it } from "vitest";
import { certifiedResellerDevices } from "./reseller-devices";

const device = (id: string, created_at: string, cancelled_at: string | null = null) => ({ id, product: "iPhone12,1", ios_version: "22F76", created_at, cancelled_at });

describe("certifiedResellerDevices", () => {
  it("keeps the same link identity and certification date when the client is renamed", () => {
    const row = device("a", "2026-11-08T14:38:34.885Z");
    const used_at = "2026-11-08T14:38:34.639Z";
    const [before] = certifiedResellerDevices([row], [{ used_at, label: "Paul", short_code: "AB2K" }]);
    const [after] = certifiedResellerDevices([row], [{ used_at, label: "Paul Martin", short_code: "AB2K" }]);
    expect(after).toEqual({ ...before, label: "Paul Martin" });
    expect(after?.short_code).toBe("AB2K");
  });
  it("takes the certification date and client name from the link used at the same moment", () => {
    const [d] = certifiedResellerDevices([device("a", "2026-11-08T14:38:34.885Z")], [{ used_at: "2026-11-08T14:38:34.639Z", label: "Paul" }]);
    expect(d).toMatchObject({ product: "iPhone12,1", ios_version: "22F76", certified_at: "2026-11-08T14:38:34.639Z", label: "Paul", cancelled: false });
  });
  it("invents no certification date when no link matches the device", () => {
    const [d] = certifiedResellerDevices([device("a", "2026-11-07T21:17:54.004Z")], [{ used_at: "2026-11-08T20:02:06.000Z", label: "Paul" }, { used_at: null, label: "x" }]);
    expect(d?.certified_at).toBeNull();
    expect(d?.label).toBeNull();
  });
  it("uses each link for one device only and keeps cancelled devices flagged", () => {
    const out = certifiedResellerDevices([device("a", "2026-11-08T10:00:00.000Z"), device("b", "2026-11-08T10:00:01.000Z", "2026-11-09T00:00:00.000Z")], [{ used_at: "2026-11-08T10:00:00.500Z", label: "Paul" }]);
    expect(out.filter((d) => d.certified_at !== null)).toHaveLength(1);
    expect(out[1]?.cancelled).toBe(true);
  });
});
