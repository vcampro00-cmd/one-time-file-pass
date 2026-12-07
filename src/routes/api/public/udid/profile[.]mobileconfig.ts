import { createFileRoute } from "@tanstack/react-router";
import { buildUdidProfile, httpsOrigin } from "@/lib/udid";
import { isHex32, isLinkUsable } from "@/lib/resellers";
import { verifyPurchaseCertification, verifyUniversalCertification } from "@/lib/profile-token";

// The .mobileconfig suffix makes recent iOS Safari versions open the profile installer
// instead of rendering the XML as text.
export const Route = createFileRoute("/api/public/udid/profile.mobileconfig")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const rl = new URL(request.url).searchParams.get("rl");
        let suffix = "";
        const mc = new URL(request.url).searchParams.get("mc");
        if (mc !== null) {
          const secret = process.env["DNS_PROFILE_SIGNING_SECRET"];
          if (!secret || !await verifyUniversalCertification(secret, mc)) return new Response("Lien expiré", { status: 410 });
          suffix = `?mc=${encodeURIComponent(mc)}`;
        }
        const pc = new URL(request.url).searchParams.get("pc");
        if (pc !== null) {
          const secret = process.env["DNS_PROFILE_SIGNING_SECRET"];
          if (!secret || !await verifyPurchaseCertification(secret, pc)) return new Response("Lien expiré", { status: 410 });
          suffix = `?pc=${encodeURIComponent(pc)}`;
        }
        if (rl !== null) {
          if (!isHex32(rl)) return new Response("Lien invalide", { status: 404 });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: link } = await supabaseAdmin.from("reseller_links").select("expires_at, used_at").eq("token", rl).maybeSingle();
          if (!isLinkUsable(link)) return new Response("Lien expiré ou déjà utilisé", { status: 410 });
          suffix = `?rl=${rl}`;
        }
        return new Response(buildUdidProfile(`${httpsOrigin(request.url)}/api/public/udid/callback${suffix}`, crypto.randomUUID().toUpperCase()), {
          headers: {
            "Content-Type": "application/x-apple-aspen-config",
            "Content-Disposition": 'attachment; filename="VCAMPRO-Certification.mobileconfig"',
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
