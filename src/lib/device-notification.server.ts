import { notifyOwner } from "@lovable.dev/email-js";
import { deviceIdentificationLabel } from "./device-identification";

type NewDevice = { key: string; product: string | null; iosVersion: string | null; udid: string; source: string; client?: string | null; panelUrl: string };

export function newDeviceEmail(d: NewDevice) {
  const label = deviceIdentificationLabel(d.product, d.iosVersion);
  return {
    subject: `Nouvel appareil à certifier — ${label}`,
    text: [
      "Un nouvel iPhone attend sa certification.",
      "",
      `Appareil : ${label}`,
      `Origine : ${d.source}`,
      ...(d.client ? [`Client : ${d.client}`] : []),
      `UDID : ${d.udid}`,
      "",
      `Panneau : ${d.panelUrl}`,
    ].join("\n"),
  };
}

// Sent from the site's own domain to the owner's notification inbox; while that is not possible
// (domain still verifying, send refused) it falls back to the project owner's Lovable address.
// Never throws, so certification never fails because of the notice.
export async function notifyNewDevice(d: NewDevice) {
  const idempotencyKey = `device-to-certify-${d.key}`;
  try {
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    const r = await sendTemplateEmail("new-device", "", {
      templateData: { device: deviceIdentificationLabel(d.product, d.iosVersion), source: d.source, client: d.client ?? null, udid: d.udid, panelUrl: d.panelUrl },
      idempotencyKey: `new-device-${d.key}`,
    });
    if (r.sent) return;
    console.error("new-device email not sent:", r.reason);
  } catch (e) {
    console.error("new-device email failed:", e instanceof Error ? e.message : "unknown error");
  }
  await notifyOwner(newDeviceEmail(d), { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey });
}
