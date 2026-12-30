import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Row-level security limits devices and signed apps to the download owner.
export const getDeviceCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: { deviceId: string }) => z.object({ deviceId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: device, error } = await context.supabase.from("devices").select("udid, ipa_path").eq("id", data.deviceId).maybeSingle();
    if (error || !device) throw new Error("Appareil introuvable");
    if (!device.ipa_path) throw new Error("Aucun IPA signé pour cet appareil");
    const { data: signed } = await context.supabase.storage.from("files").createSignedUrl(device.ipa_path, 60);
    if (!signed) throw new Error("IPA signé inaccessible");
    const { inspectSignedApp } = await import("./certificate-status.server");
    try {
      return await inspectSignedApp(signed.signedUrl, device.udid);
    } catch (cause) {
      console.error("Certificate reading failed", cause);
      throw new Error("Impossible de lire le certificat de cet IPA");
    }
  });
