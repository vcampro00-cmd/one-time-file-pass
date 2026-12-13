import { describe, expect, it } from "vitest";
import { canReissueLink, reissueErrorMessage, isLinkUsable, isShortCode as isShort, linkExpiry, shortCode as makeShort } from "./resellers";

describe("reseller links", () => {
  const now = Date.parse("2026-11-08T00:00:00Z");
  it("expire 24 hours after creation", () => {
    expect(linkExpiry(now).toISOString()).toBe("2026-11-09T00:00:00.000Z");
  });
  it("can be used only once", () => {
    expect(isLinkUsable({ expires_at: "2026-11-09T00:00:00Z", used_at: null }, now)).toBe(true);
    expect(isLinkUsable({ expires_at: "2026-11-09T00:00:00Z", used_at: "2026-11-08T00:00:00Z" }, now)).toBe(false);
  });
  it("cannot be used after expiry", () => {
    expect(isLinkUsable({ expires_at: "2026-11-07T23:59:59Z", used_at: null }, now)).toBe(false);
  });
});

import { hashPassword, verifyPassword } from "./resellers";
describe("reseller passwords", () => {
  it("accept the right password and reject a wrong one", async () => {
    const h = await hashPassword("segredo1");
    expect(await verifyPassword("segredo1", h)).toBe(true);
    expect(await verifyPassword("segredo2", h)).toBe(false);
  });
});

import { creditsWithBonus as cwb } from "./resellers";
import { describe as d2, it as i2, expect as e2 } from "vitest";
d2("reseller credit promo", () => {
  i2("3 paid gives 4 credits", () => e2(cwb(3)).toBe(4));
  i2("2 paid gives 2 credits", () => e2(cwb(2)).toBe(2));
  i2("6 paid gives 8 credits", () => e2(cwb(6)).toBe(8));
});

describe("certification short links", () => {
  it("creates four-character codes without confusing characters", () => {
    for (let i = 0; i < 50; i++) expect(makeShort()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });
  it("still opens six-character links issued before the change", () => {
    expect(isShort("AB2K")).toBe(true);
    expect(isShort("ZR5DU9")).toBe(true);
    expect(isShort("AB2")).toBe(false);
    expect(isShort("AB2K9")).toBe(false);
    expect(isShort("AB0K")).toBe(false);
  });
});

describe("nouveau QR pour un certificat déjà payé", () => {
  it("only the newest link of a certificate can issue the next QR", () => {
    expect(canReissueLink({ replaced_by: null, used_at: null })).toBe(true);
    expect(canReissueLink({ replaced_by: "AB2K", used_at: null })).toBe(false);
  });
  it("no new QR once the profile is installed", () => {
    expect(canReissueLink({ replaced_by: null, used_at: "2026-12-13T20:18:56Z" })).toBe(false);
    expect(reissueErrorMessage("Link used")).toContain("Profil déjà installé");
  });
  it("explains why a QR cannot be reissued", () => {
    expect(reissueErrorMessage("Link replaced")).toContain("plus récent");
    expect(reissueErrorMessage(undefined)).toBe("Lien introuvable ou accès refusé");
  });
});
