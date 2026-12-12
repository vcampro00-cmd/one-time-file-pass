import { describe, expect, it } from "vitest";
import { newDeviceEmail } from "./device-notification.server";

describe("newDeviceEmail", () => {
  it("names the model, iOS version, origin, client and UDID of the phone to certify", () => {
    const e = newDeviceEmail({ key: "k", product: "iPhone12,1", iosVersion: "22F76", udid: "00008030-001A", source: "Revendeur SB", client: "Paul", panelUrl: "https://vcamproinstaller.com/painel" });
    expect(e.subject).toBe("Nouvel appareil à certifier — IPHONE 11 · CHIP 12.1 · IOS 18.5");
    expect(e.text).toContain("Origine : Revendeur SB");
    expect(e.text).toContain("Client : Paul");
    expect(e.text).toContain("UDID : 00008030-001A");
  });
});
