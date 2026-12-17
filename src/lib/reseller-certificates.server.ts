import { createStripeClient, type StripeEnv } from "./stripe.server";
import { isResellerCertificateModel, isResellerPriceCents, matchesCertificatePayment, RESELLER_CERTIFICATES } from "./reseller-certificates";
import { randomHex, shortCode } from "./resellers";

// Both the signed webhook and the authenticated reseller return use this helper.
export async function fulfillResellerCertificate(checkoutId: string, environment: StripeEnv, expectedReseller?: string) {
  const stripe = createStripeClient(environment);
  const s = await stripe.checkout.sessions.retrieve(checkoutId);
  const reseller = s.metadata?.["reseller_id"];
  const model = s.metadata?.["model"];
  if (s.status !== "complete" || s.payment_status !== "paid") throw new Error("Paiement non confirmé. Réessayez après confirmation.");
  if (s.metadata?.["kind"] !== "reseller_certificate" || !reseller || !/^[0-9a-f-]{36}$/.test(reseller) || (expectedReseller && reseller !== expectedReseller) || !isResellerCertificateModel(model)) throw new Error("Achat introuvable.");
  // Sessions opened before per-reseller prices carry no amount and were charged the catalog price.
  const spec = RESELLER_CERTIFICATES[model];
  const agreed = s.metadata?.["amount"];
  const amount = agreed === undefined ? spec.euros * 100 : Number(agreed);
  if (!isResellerPriceCents(amount)) throw new Error("Achat introuvable.");
  const items = await stripe.checkout.sessions.listLineItems(checkoutId, { limit: 2 });
  let productId: string | undefined;
  if (items.data[0]?.price?.lookup_key !== spec.priceId) {
    const base = (await stripe.prices.list({ lookup_keys: [spec.priceId] })).data[0];
    productId = base ? (typeof base.product === "string" ? base.product : base.product.id) : undefined;
  }
  if (!matchesCertificatePayment(model, items.data, amount, productId)) throw new Error("Paiement incompatible avec ce modèle.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("fulfill_reseller_certificate", {
    p_session: checkoutId, p_env: environment, p_reseller: reseller, p_model: model,
    p_amount: amount, p_token: randomHex(), p_short_code: shortCode(), p_label: s.metadata?.["label"] ?? "",
  });
  if (error) throw new Error("Impossible de créer le lien. Réessayez, sans payer à nouveau.");
  return data as { token: string; short_code: string; model: string };
}