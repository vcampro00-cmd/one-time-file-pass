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
export function matchesCertificatePayment(model: ResellerCertificateModel, items: { quantity: number | null; price: { lookup_key: string | null; unit_amount: number | null; currency: string } | null }[]): boolean {
  const item = items[0];
  const spec = RESELLER_CERTIFICATES[model];
  return items.length === 1 && item?.quantity === 1 && item.price?.lookup_key === spec.priceId && item.price.unit_amount === spec.euros * 100 && item.price.currency === "eur";
}
// The client name is mandatory before a certificate can be paid.
export function certificateClientName(value: unknown): string | null {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  return name.length >= 2 ? name : null;
}
