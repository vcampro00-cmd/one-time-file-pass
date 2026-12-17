import { createServerFn } from "@tanstack/react-start";
import { certificateClientName, isResellerCertificateModel, RESELLER_CERTIFICATES, resellerCertificateCents, resellerPriceList, type ResellerCertificateModel } from "@/lib/reseller-certificates";
import { certifiedResellerDevices } from "@/lib/reseller-devices";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { creditsWithBonus, isHex32, isShortCode, linkExpiry, normalizeUsername, randomHex, reissueErrorMessage, sessionExpiry, sha256Hex, shortCode, verifyPassword } from "@/lib/resellers";

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

async function resellerFromSession(session: string) {
  const db = await admin();
  const { data: s } = await db.from("reseller_sessions").select("reseller_id, expires_at").eq("token_hash", await sha256Hex(session)).maybeSingle();
  if (!s || new Date(s.expires_at).getTime() <= Date.now()) return null;
  const { data: r } = await db.from("resellers").select("id, name, credits, active").eq("id", s.reseller_id).maybeSingle();
  return r && r.active ? r : null;
}

const sessionInput = (input: { session: string }) => {
  if (!isHex32(input?.session)) throw new Error("Session invalide");
  return { session: input.session };
};

// Public: reseller sign-in with the username/password the owner created.
export const resellerLogin = createServerFn({ method: "POST" })
  .validator((input: { username: string; password: string }) => ({
    username: normalizeUsername(String(input?.username ?? "")).slice(0, 32),
    password: String(input?.password ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: r } = await db.from("resellers").select("id, active, password_hash").eq("username", data.username).maybeSingle();
    if (!r || !r.active || !(await verifyPassword(data.password, r.password_hash))) return { ok: false as const, error: "Identifiant ou mot de passe incorrect" };
    const session = randomHex();
    const { error } = await db.from("reseller_sessions").insert({ token_hash: await sha256Hex(session), reseller_id: r.id, expires_at: sessionExpiry().toISOString() });
    if (error) return { ok: false as const, error: "Erreur, réessayez" };
    return { ok: true as const, session };
  });

export const resellerLogout = createServerFn({ method: "POST" })
  .validator(sessionInput)
  .handler(async ({ data }) => {
    await (await admin()).from("reseller_sessions").delete().eq("token_hash", await sha256Hex(data.session));
    return { ok: true };
  });

// Public: the reseller's own panel, scoped by their session.
export const getResellerPanel = createServerFn({ method: "POST" })
  .validator(sessionInput)
  .handler(async ({ data }) => {
    const r = await resellerFromSession(data.session);
    if (!r) return null;
    const { data: links } = await (await admin())
      .from("reseller_links")
      .select("token, short_code, label, expires_at, used_at, created_at, model, reissued, replaced_by")
      .eq("reseller_id", r.id)
      .order("created_at", { ascending: false })
      .limit(30);
    const db = await admin();
    const [{ data: devices }, { data: used }, { data: custom }] = await Promise.all([
      db.from("devices").select("id, product, ios_version, created_at, cancelled_at").eq("reseller_id", r.id).order("created_at", { ascending: false }).limit(300),
      db.from("reseller_links").select("used_at, label, short_code").eq("reseller_id", r.id).not("used_at", "is", null).order("used_at", { ascending: false }).limit(1000),
      db.from("reseller_prices").select("model, amount").eq("reseller_id", r.id),
    ]);
    // UDID, serial and device token stay with the owner.
    return { name: r.name, links: links ?? [], devices: certifiedResellerDevices(devices ?? [], used ?? []), prices: resellerPriceList(custom ?? []) };
  });

export const changeResellerClientName = createServerFn({ method: "POST" })
  .validator((input: { session: string; shortCode: string; label: string }) => {
    if (!isShortCode(input?.shortCode)) throw new Error("Lien invalide");
    const label = certificateClientName(input?.label);
    if (!label) throw new Error("Nom du client obligatoire");
    return { ...sessionInput(input), shortCode: input.shortCode, label };
  })
  .handler(async ({ data }) => {
    const r = await resellerFromSession(data.session);
    if (!r) return { ok: false as const, error: "Session expirée, reconnectez-vous" };
    const { updateResellerClientName } = await import("@/lib/reseller-client-name.server");
    return updateResellerClientName(r.id, data.shortCode, data.label);
  });

// Public: a new QR for a paid certificate whose profile is not installed yet.
// The database retires the unused link it replaces and refuses used links.
export const reissueResellerLink = createServerFn({ method: "POST" })
  .validator((input: { session: string; shortCode: string }) => {
    if (!isShortCode(input?.shortCode)) throw new Error("Lien invalide");
    return { ...sessionInput(input), shortCode: input.shortCode };
  })
  .handler(async ({ data }) => {
    const r = await resellerFromSession(data.session);
    if (!r) return { ok: false as const, error: "Session expirée, reconnectez-vous" };
    const db = await admin();
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data: code, error } = await db.rpc("reissue_reseller_link", {
        p_reseller: r.id, p_short_code: data.shortCode, p_token: randomHex(), p_new_short_code: shortCode(), p_expires: linkExpiry().toISOString(),
      });
      if (code) return { ok: true as const, short_code: code };
      // 23505: the random short code is already taken, draw another.
      if (error?.code !== "23505") return { ok: false as const, error: reissueErrorMessage(error?.message) };
    }
    return { ok: false as const, error: "Erreur, réessayez" };
  });

// Legacy credit issuance and new credit purchases are disabled; balances remain for owner settlement.
export const createResellerLink = createServerFn({ method: "POST" })
  .validator(sessionInput)
  .handler(async () => ({ ok: false as const, error: "Payez le certificat du modèle choisi pour recevoir votre lien." }));

export const createResellerCreditCheckout = createServerFn({ method: "POST" })
  .validator(sessionInput)
  .handler(async () => ({ error: "Les crédits ne sont plus en vente. Choisissez un certificat par appareil." }));

const RESELLER_CREDIT_PRICE_IDS = ["reseller_credit_pack_eur", "reseller_credit_eur"];

export const createResellerCertificateCheckout = createServerFn({ method: "POST" })
  .validator((input: { session: string; model: ResellerCertificateModel; label: string; returnUrl: string; environment: "sandbox" | "live" }) => {
    if (!isResellerCertificateModel(input?.model)) throw new Error("Modèle invalide");
    if (input?.environment !== "sandbox" && input?.environment !== "live") throw new Error("Environnement invalide");
    const url = new URL(String(input.returnUrl));
    if (!(["vcamproinstaller.com", "www.vcamproinstaller.com", "one-time-file-pass.lovable.app", "localhost"].includes(url.hostname) || url.hostname.endsWith(".lovable.app")) || url.pathname !== "/revendeur" || (url.protocol !== "https:" && url.hostname !== "localhost")) throw new Error("Adresse invalide");
    const label = certificateClientName(input.label);
    if (!label) throw new Error("Nom du client obligatoire");
    return { ...sessionInput(input), model: input.model, label, returnUrl: url.toString().replace("%7BCHECKOUT_SESSION_ID%7D", "{CHECKOUT_SESSION_ID}"), environment: input.environment };
  })
  .handler(async ({ data }): Promise<{ clientSecret: string } | { error: string }> => {
    const r = await resellerFromSession(data.session);
    if (!r) return { error: "Session expirée, reconnectez-vous" };
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      // The owner's price for this reseller; a failed read never falls back to another amount.
      const { data: custom, error: priceError } = await (await admin()).from("reseller_prices").select("model, amount").eq("reseller_id", r.id);
      if (priceError) return { error: "Prix indisponible, réessayez" };
      const amount = resellerCertificateCents(data.model, custom ?? []);
      const stripe = createStripeClient(data.environment);
      const spec = RESELLER_CERTIFICATES[data.model];
      const price = (await stripe.prices.list({ lookup_keys: [spec.priceId] })).data[0];
      // Tax must be inside the displayed price, never added on top.
      if (!price || price.unit_amount !== spec.euros * 100 || price.currency !== "eur" || price.tax_behavior !== "inclusive") throw new Error("Prix indisponible");
      const product = await stripe.products.retrieve(typeof price.product === "string" ? price.product : price.product.id);
      const found = await stripe.customers.search({ query: `metadata['userId']:'${r.id}'`, limit: 1 });
      const customer = found.data[0]?.id ?? (await stripe.customers.create({ name: r.name, metadata: { userId: r.id } })).id;
      const s = await stripe.checkout.sessions.create({
        line_items: [amount === price.unit_amount ? { price: price.id, quantity: 1 } : { price_data: { currency: "eur", product: product.id, unit_amount: amount, tax_behavior: "inclusive" }, quantity: 1 }], customer, mode: "payment", ui_mode: "embedded_page", locale: "fr", return_url: data.returnUrl,
        payment_intent_data: { description: product.name }, managed_payments: { enabled: true },
        metadata: { managed_payments: "true", kind: "reseller_certificate", reseller_id: r.id, model: data.model, label: data.label, amount: String(amount) },
      } as never);
      return { clientSecret: s.client_secret ?? "" };
    } catch (e) { return { error: getStripeErrorMessage(e) }; }
  });

export const claimResellerCertificate = createServerFn({ method: "POST" })
  .validator((input: { session: string; checkoutId: string; environment: "sandbox" | "live" }) => {
    if (!/^cs_[A-Za-z0-9_]+$/.test(String(input?.checkoutId))) throw new Error("Session invalide");
    if (input?.environment !== "sandbox" && input?.environment !== "live") throw new Error("Environnement invalide");
    return { ...sessionInput(input), checkoutId: input.checkoutId, environment: input.environment };
  })
  .handler(async ({ data }) => {
    const r = await resellerFromSession(data.session);
    if (!r) return { ok: false as const, error: "Session expirée, reconnectez-vous" };
    const { getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const { fulfillResellerCertificate } = await import("@/lib/reseller-certificates.server");
      return { ok: true as const, ...await fulfillResellerCertificate(data.checkoutId, data.environment, r.id) };
    } catch (e) { return { ok: false as const, error: getStripeErrorMessage(e) }; }
  });

// Public: credits a paid session to its reseller exactly once.
export const claimResellerCredits = createServerFn({ method: "POST" })
  .validator((input: { session: string; checkoutId: string; environment: "sandbox" | "live" }) => {
    if (!/^cs_[A-Za-z0-9_]+$/.test(String(input?.checkoutId))) throw new Error("Session invalide");
    if (input?.environment !== "sandbox" && input?.environment !== "live") throw new Error("Environnement invalide");
    return { ...sessionInput(input), checkoutId: input.checkoutId, environment: input.environment };
  })
  .handler(async ({ data }) => {
    const r = await resellerFromSession(data.session);
    if (!r) return { ok: false as const, error: "Session expirée, reconnectez-vous" };
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const stripe = createStripeClient(data.environment);
      const s = await stripe.checkout.sessions.retrieve(data.checkoutId);
      if (s.metadata?.["kind"] !== "reseller_credits" || s.metadata?.["reseller_id"] !== r.id) return { ok: false as const, error: "Achat introuvable" };
      if (s.payment_status !== "paid") return { ok: false as const, error: "Paiement non confirmé" };
      const items = await stripe.checkout.sessions.listLineItems(data.checkoutId, { limit: 5 });
      const qty = items.data.filter((i) => RESELLER_CREDIT_PRICE_IDS.includes(i.price?.lookup_key ?? "")).reduce((n, i) => n + (i.quantity ?? 0), 0);
      if (qty < 1) return { ok: false as const, error: "Achat introuvable" };
      const { data: added, error } = await (await admin()).rpc("add_reseller_credits", { _session: data.checkoutId, _reseller: r.id, _qty: creditsWithBonus(qty) });
      if (error) return { ok: false as const, error: "Erreur, réessayez" };
      return { ok: true as const, added: added ? creditsWithBonus(qty) : 0 };
    } catch (e) {
      return { ok: false as const, error: getStripeErrorMessage(e) };
    }
  });

// Public: reseller changes their own password (requires the current one).
export const changeResellerPassword = createServerFn({ method: "POST" })
  .validator((input: { session: string; current: string; next: string }) => ({
    ...sessionInput(input),
    current: String(input?.current ?? "").slice(0, 200),
    next: String(input?.next ?? "").slice(0, 200),
  }))
  .handler(async ({ data }) => {
    const { hashPassword, MIN_PASSWORD_LENGTH } = await import("@/lib/resellers");
    const r = await resellerFromSession(data.session);
    if (!r) return { ok: false as const, error: "Session expirée, reconnectez-vous" };
    if (data.next.length < MIN_PASSWORD_LENGTH) return { ok: false as const, error: `${MIN_PASSWORD_LENGTH} caractères minimum` };
    const db = await admin();
    const { data: row } = await db.from("resellers").select("password_hash").eq("id", r.id).maybeSingle();
    if (!(await verifyPassword(data.current, row?.password_hash))) return { ok: false as const, error: "Mot de passe actuel incorrect" };
    const { error } = await db.from("resellers").update({ password_hash: await hashPassword(data.next) }).eq("id", r.id);
    return error ? { ok: false as const, error: "Erreur, réessayez" } : { ok: true as const };
  });

// Owner: opens a short session on a reseller's panel. RLS on resellers (operators only) authorizes the caller.
export const openResellerPanelAsOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { resellerId: string }) => {
    if (!/^[0-9a-f-]{36}$/.test(String(input?.resellerId))) throw new Error("Revendeur invalide");
    return { resellerId: input.resellerId };
  })
  .handler(async ({ data, context }) => {
    const { data: visible } = await context.supabase.from("resellers").select("id").eq("id", data.resellerId).maybeSingle();
    if (!visible) return { ok: false as const, error: "Accès refusé" };
    const session = randomHex();
    const { error } = await (await admin()).from("reseller_sessions").insert({ token_hash: await sha256Hex(session), reseller_id: data.resellerId, expires_at: new Date(Date.now() + 3600_000).toISOString() });
    return error ? { ok: false as const, error: "Erreur" } : { ok: true as const, session };
  });
