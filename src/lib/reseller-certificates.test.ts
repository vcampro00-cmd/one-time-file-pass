import { describe, expect, it } from "vitest";
import { certificateClientName, formatEuros, isResellerCertificateModel, matchesCertificatePayment, RESELLER_CERTIFICATE_MODELS, RESELLER_CERTIFICATES, resellerCertificateCents, resellerPriceCents, resellerPriceList } from "./reseller-certificates";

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
  it("charges a reseller the price the owner set for that model, and the default for the others", () => {
    const mohamed = [{ model: "11", amount: 8000 }];
    expect(resellerCertificateCents("11", mohamed)).toBe(8000);
    expect(resellerCertificateCents("11", [])).toBe(10000);
    expect(resellerCertificateCents("7", mohamed)).toBe(5000);
    expect(resellerPriceList(mohamed)).toMatchObject({ "7": 5000, "8": 10000, "11": 8000 });
  });
  it("ignores a stored price outside the allowed range", () => expect(resellerCertificateCents("8", [{ model: "8", amount: 0 }])).toBe(10000));
  it("reads the owner's typed price and refuses invalid ones", () => {
    expect(resellerPriceCents("80")).toBe(8000);
    expect(resellerPriceCents(" 79,90 ")).toBe(7990);
    expect(resellerPriceCents("0")).toBeNull();
    expect(resellerPriceCents("-5")).toBeNull();
    expect(resellerPriceCents("abc")).toBeNull();
    expect(resellerPriceCents("1001")).toBeNull();
    expect(formatEuros(8000)).toBe("80");
    expect(formatEuros(7990)).toBe("79,90");
  });
  it("accepts a custom amount only on the model's own product and at the agreed amount", () => {
    const item = { quantity: 1, price: { lookup_key: null, unit_amount: 8000, currency: "eur", product: "prod_11" } };
    expect(matchesCertificatePayment("11", [item], 8000, "prod_11")).toBe(true);
    expect(matchesCertificatePayment("11", [item], 10000, "prod_11")).toBe(false);
    expect(matchesCertificatePayment("11", [item], 8000, "prod_7")).toBe(false);
    expect(matchesCertificatePayment("11", [item], 8000)).toBe(false);
  });
});
