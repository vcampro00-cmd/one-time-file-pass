import { certificateClientName } from "./reseller-certificates";

// Only the link label changes: payment, certification and warranty timestamps stay intact.
export async function updateResellerClientName(resellerId: string, shortCode: string, value: string) {
  const label = certificateClientName(value);
  if (!label) return { ok: false as const, error: "Nom du client obligatoire" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("reseller_links")
    .update({ label }).eq("short_code", shortCode).eq("reseller_id", resellerId)
    .select("short_code").maybeSingle();
  if (error) return { ok: false as const, error: "Modification impossible. Réessayez." };
  if (!data) return { ok: false as const, error: "Lien introuvable ou accès refusé" };
  return { ok: true as const };
}