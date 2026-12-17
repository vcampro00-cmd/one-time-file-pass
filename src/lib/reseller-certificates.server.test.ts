import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ retrieve: vi.fn(), items: vi.fn(), rpc: vi.fn(), prices: vi.fn() }));
vi.mock("./stripe.server", () => ({ createStripeClient: () => ({ prices: { list: mocks.prices }, checkout: { sessions: { retrieve: mocks.retrieve, listLineItems: mocks.items } } }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc } }));
import { fulfillResellerCertificate } from "./reseller-certificates.server";

describe("certificate payment fulfillment", () => {
  const reseller = "12345678-1234-1234-1234-123456789012";
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.retrieve.mockResolvedValue({ status: "complete", payment_status: "paid", metadata: { kind: "reseller_certificate", reseller_id: reseller, model: "7" } });
    mocks.items.mockResolvedValue({ data: [{ quantity: 1, price: { lookup_key: "reseller_certificate_iphone7_eur", unit_amount: 5000, currency: "eur" } }] });
    mocks.rpc.mockResolvedValue({ data: { token: "token", short_code: "ABC234", model: "7" }, error: null });
  });
  it("never issues a link before payment confirmation", async () => {
    mocks.retrieve.mockResolvedValue({ status: "complete", payment_status: "unpaid" });
    await expect(fulfillResellerCertificate("cs_test", "sandbox", reseller)).rejects.toThrow("Paiement non confirmé");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("does not allow claiming another reseller's purchase", async () => {
    await expect(fulfillResellerCertificate("cs_test", "sandbox", "87654321-1234-1234-1234-123456789012")).rejects.toThrow("Achat introuvable");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("fulfills verified purchases with the stable session and environment", async () => {
    expect(await fulfillResellerCertificate("cs_test", "sandbox", reseller)).toEqual({ token: "token", short_code: "ABC234", model: "7" });
    expect(mocks.rpc).toHaveBeenCalledWith("fulfill_reseller_certificate", expect.objectContaining({ p_session: "cs_test", p_env: "sandbox", p_reseller: reseller, p_amount: 5000, p_model: "7" }));
  });
  it("fulfills a reseller's own price at the amount agreed at checkout", async () => {
    mocks.retrieve.mockResolvedValue({ status: "complete", payment_status: "paid", metadata: { kind: "reseller_certificate", reseller_id: reseller, model: "7", amount: "4000" } });
    mocks.items.mockResolvedValue({ data: [{ quantity: 1, price: { lookup_key: null, unit_amount: 4000, currency: "eur", product: "prod_7" } }] });
    mocks.prices.mockResolvedValue({ data: [{ product: "prod_7" }] });
    await fulfillResellerCertificate("cs_test", "sandbox", reseller);
    expect(mocks.rpc).toHaveBeenCalledWith("fulfill_reseller_certificate", expect.objectContaining({ p_amount: 4000, p_model: "7" }));
  });
  it("refuses a payment whose amount differs from the agreed price", async () => {
    mocks.retrieve.mockResolvedValue({ status: "complete", payment_status: "paid", metadata: { kind: "reseller_certificate", reseller_id: reseller, model: "7", amount: "4000" } });
    mocks.items.mockResolvedValue({ data: [{ quantity: 1, price: { lookup_key: null, unit_amount: 100, currency: "eur", product: "prod_7" } }] });
    mocks.prices.mockResolvedValue({ data: [{ product: "prod_7" }] });
    await expect(fulfillResellerCertificate("cs_test", "sandbox", reseller)).rejects.toThrow("Paiement incompatible");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
