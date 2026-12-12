import { describe, expect, it } from "vitest";
import { certificateClientName, isResellerCertificateModel, matchesCertificatePayment, RESELLER_CERTIFICATE_MODELS, RESELLER_CERTIFICATES } from "./reseller-certificates";

describe("reseller per-device certificates", () => {
  it("requires the client name before payment", () => {
    expect(certificateClientName("")).toBeNull();
    expect(certificateClientName("   ")).toBeNull();
    expect(certificateClientName(undefined)).toBeNull();
    expect(certificateClientName("  Paul   Martin ")).toBe("Paul Martin");
  });
  it("charges 50 euros for iPhone 7", () => expect(RESELLER_CERTIFICATES["7"].euros).toBe(50));
  it.each(["8", "se2020", "x", "xs", "xr", "11"] as const)("charges 100 euros for %s", model => expect(RESELLER_CERTIFICATES[model].euros).toBe(100));
  it("does not accept unsupported models", () => { expect(isResellerCertificateModel("xsmax")).toBe(false); expect(isResellerCertificateModel(null)).toBe(false); });
  it.each(RESELLER_CERTIFICATE_MODELS)("verifies the exact paid item for %s", model => {
    const spec = RESELLER_CERTIFICATES[model];
    const item = { quantity: 1, price: { lookup_key: spec.priceId, unit_amount: spec.euros * 100, currency: "eur" } };
    expect(matchesCertificatePayment(model, [item])).toBe(true);
    expect(matchesCertificatePayment(model, [{ ...item, quantity: 2 }])).toBe(false);
    expect(matchesCertificatePayment(model, [{ ...item, price: { ...item.price, unit_amount: 4000 } }])).toBe(false);
    expect(matchesCertificatePayment(model, [{ ...item, price: { ...item.price, lookup_key: "reseller_credit_pack_eur" } }])).toBe(false);
    expect(matchesCertificatePayment(model, [item, item])).toBe(false);
  });
});