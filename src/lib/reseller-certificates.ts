export const RESELLER_CERTIFICATE_MODELS = ["7", "8", "se2020", "x", "xs", "xr", "11"] as const;
export type ResellerCertificateModel = typeof RESELLER_CERTIFICATE_MODELS[number];
export const RESELLER_CERTIFICATES: Record<ResellerCertificateModel, { label: string; euros: number; priceId: string }> = {
  "7": { label: "iPhone 7", euros: 50, priceId: "reseller_certificate_iphone7_eur" },
  "8": { label: "iPhone 8", euros: 100, priceId: "reseller_certificate_iphone8_eur" },
  se2020: { label: "iPhone SE 2020", euros: 100, priceId: "reseller_certificate_se2020_eur" },
  x: { label: "iPhone X", euros: 100, priceId: "reseller_certificate_iphonex_eur" },
  xs: { label: "iPhone XS", euros: 100, priceId: "reseller_certificate_iphonexs_eur" },
  xr: { label: "iPhone XR", euros: 100, priceId: "reseller_certificate_iphonexr_eur" },
  "11": { label: "iPhone 11", euros: 100, priceId: "reseller_certificate_iphone11_eur" },
};
export function isResellerCertificateModel(value: unknown): value is ResellerCertificateModel {
  return typeof value === "string" && RESELLER_CERTIFICATE_MODELS.some(m => m === value);
}
type PaidItem = { quantity: number | null; price: { lookup_key: string | null; unit_amount: number | null; currency: string; product?: string | { id: string } | null } | null };
// The paid item must be this model's certificate at the amount agreed at checkout:
// the catalog price, or a per-reseller amount charged on the same Stripe product.
export function matchesCertificatePayment(model: ResellerCertificateModel, items: PaidItem[], amount: number = RESELLER_CERTIFICATES[model].euros * 100, productId?: string): boolean {
  const item = items[0];
  const spec = RESELLER_CERTIFICATES[model];
  if (items.length !== 1 || item?.quantity !== 1 || !item.price || item.price.unit_amount !== amount || item.price.currency !== "eur") return false;
  if (item.price.lookup_key === spec.priceId) return amount === spec.euros * 100;
  const paidProduct = typeof item.price.product === "string" ? item.price.product : item.price.product?.id;
  return productId !== undefined && paidProduct === productId;
}
// Per-reseller prices: the owner sets an amount per model; a model without one keeps the default.
export const RESELLER_PRICE_MIN_CENTS = 100;
export const RESELLER_PRICE_MAX_CENTS = 100000;
export function isResellerPriceCents(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= RESELLER_PRICE_MIN_CENTS && value <= RESELLER_PRICE_MAX_CENTS;
}
// Parses what the owner types ("80", "79,90") into cents; null when it is not a valid price.
export function resellerPriceCents(value: unknown): number | null {
  const text = typeof value === "string" ? value.trim().replace(",", ".") : "";
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return isResellerPriceCents(cents) ? cents : null;
}
export function resellerCertificateCents(model: ResellerCertificateModel, custom: readonly { model: string; amount: number }[]): number {
  const own = custom.find(c => c.model === model)?.amount;
  return isResellerPriceCents(own) ? own : RESELLER_CERTIFICATES[model].euros * 100;
}
export function resellerPriceList(custom: readonly { model: string; amount: number }[]): Record<ResellerCertificateModel, number> {
  const list = {} as Record<ResellerCertificateModel, number>;
  for (const m of RESELLER_CERTIFICATE_MODELS) list[m] = resellerCertificateCents(m, custom);
  return list;
}
export function formatEuros(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace(".", ",");
}
// The client name is mandatory before a certificate can be paid.
export function certificateClientName(value: unknown): string | null {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  return name.length >= 2 ? name : null;
}
