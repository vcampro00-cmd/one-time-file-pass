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

// Emails the project's owner only; never throws, so certification never fails because of the notice.
export async function notifyNewDevice(d: NewDevice) {
  await notifyOwner(newDeviceEmail(d), { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `device-to-certify-${d.key}` });
}
