import { createFileRoute } from "@tanstack/react-router";
import { httpsOrigin, newDeviceToken, parseDeviceAttributes } from "@/lib/udid";
import { isHex32 } from "@/lib/resellers";
import { verifyPurchaseCertification, verifyUniversalCertification } from "@/lib/profile-token";

// iOS posts device attributes here after the visitor accepts the profile; it then follows a 301.
export const Route = createFileRoute("/api/public/udid/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const buf = new Uint8Array(await request.arrayBuffer());
        if (buf.length > 64 * 1024) return new Response("Too large", { status: 413 });
        const attrs = parseDeviceAttributes(buf);
        if (!attrs) return new Response("UDID introuvable", { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const pc = new URL(request.url).searchParams.get("pc");
        let codeId: string | null = null;
        let purchaseReseller = false;
        const mc = new URL(request.url).searchParams.get("mc");
        const secret = process.env["DNS_PROFILE_SIGNING_SECRET"];
        const universalModel = mc && secret ? await verifyUniversalCertification(secret, mc) : null;
        if (mc !== null && !universalModel) return new Response("Lien expiré", { status: 410 });
        if (pc !== null) {
          const secret = process.env["DNS_PROFILE_SIGNING_SECRET"];
          codeId = secret ? await verifyPurchaseCertification(secret, pc) : null;
          if (!codeId) return new Response("Lien expiré", { status: 410 });
          const { data: purchase } = await supabaseAdmin.from("access_codes").select("reseller, used_at").eq("id", codeId).maybeSingle();
          if (!purchase?.used_at) return new Response("Lien invalide", { status: 403 });
          purchaseReseller = purchase.reseller;
        }

        // Claim the link and save the device together, so a failed save never spends the link.
        const rl = new URL(request.url).searchParams.get("rl");
        if (rl !== null) {
          if (!isHex32(rl)) return new Response("Lien invalide", { status: 410 });
          const { data: token, error } = await supabaseAdmin.rpc("certify_reseller_device", {
            p_link: rl, p_udid: attrs["UDID"] ?? "", p_product: attrs["PRODUCT"] ?? "",
            p_ios: attrs["VERSION"] ?? "", p_serial: attrs["SERIAL"] ?? "", p_device_token: newDeviceToken(),
          });
          if (error?.message.includes("Device mismatch")) return new Response("Ce QR code est réservé à l'iPhone déjà enregistré pour ce certificat.", { status: 410 });
          if (error || !token) return new Response(error?.message.includes("Model mismatch") ? "Le modèle de cet iPhone ne correspond pas au certificat acheté. Utilisez le bon appareil." : "Lien expiré ou déjà utilisé", { status: 410 });
          const { data: link } = await supabaseAdmin.from("reseller_links").select("label, resellers(name)").eq("token", rl).maybeSingle();
          const { notifyNewDevice } = await import("@/lib/device-notification.server");
          await notifyNewDevice({
            key: rl, product: attrs["PRODUCT"] ?? null, iosVersion: attrs["VERSION"] ?? null, udid: attrs["UDID"] ?? "",
            source: `Revendeur ${link?.resellers?.name ?? ""}`.trim(), client: link?.label ?? null, panelUrl: `${httpsOrigin(request.url)}/painel`,
          });
          return new Response(null, { status: 301, headers: { Location: `${httpsOrigin(request.url)}/appareil/${token}` } });
        }

        const udid = attrs["UDID"];
        if (!udid) return new Response("UDID introuvable", { status: 400 });
        const { data: existing } = await supabaseAdmin.from("devices").select("id, token").eq("udid", udid).maybeSingle();
        let token = existing?.token;
        if (!token) {
          token = newDeviceToken();
          const { data: created, error } = await supabaseAdmin.from("devices").insert({
            token,
            udid,
            product: attrs["PRODUCT"] ?? null,
            ios_version: attrs["VERSION"] ?? null,
            serial: attrs["SERIAL"] ?? null,
            reseller: purchaseReseller,
            reseller_id: null,
            access_code_id: codeId,
            installer_model: universalModel,
          }).select("id").single();
          if (error || !created) return new Response("Erreur", { status: 500 });
          const { notifyNewDevice } = await import("@/lib/device-notification.server");
          await notifyNewDevice({
            key: created.id, product: attrs["PRODUCT"] ?? null, iosVersion: attrs["VERSION"] ?? null, udid,
            source: codeId ? "Site — code acheté" : universalModel ? "Site — code universel" : "Site", panelUrl: `${httpsOrigin(request.url)}/painel`,
          });
        }
        if (existing && codeId) {
          const { error } = await supabaseAdmin.from("devices").update({ access_code_id: codeId, reseller: purchaseReseller }).eq("id", existing.id);
          if (error) return new Response("Erreur", { status: 500 });
        }
        if (existing && universalModel && !codeId) {
          const { error } = await supabaseAdmin.from("devices").update({ installer_model: universalModel, access_code_id: null }).eq("id", existing.id);
          if (error) return new Response("Erreur", { status: 500 });
        }
        return new Response(null, { status: 301, headers: { Location: `${httpsOrigin(request.url)}/appareil/${token}` } });
      },
    },
  },
});
