import { describe, expect, it } from "vitest";
import { fileMatchesModel, resolveAccessModel } from "./iphone-model";
import { signUniversalCertification, verifyUniversalCertification } from "./profile-token";
import { canDownloadFollowup } from "./device-followup";

describe("selected iPhone and universal access", () => {
  it("universal iPhone 8 selection includes camera apps for 8 and shared files, not 7", () => {
    const model = resolveAccessModel(null, "8");
    expect(model).toBe("8");
    expect(fileMatchesModel("8", model)).toBe(true);
    expect(fileMatchesModel("all", model)).toBe(true);
    expect(fileMatchesModel("7", model)).toBe(false);
  });
  it("universal iPhone 7 selection excludes iPhone 8 apps", () => {
    const model = resolveAccessModel(null, "7");
    expect(fileMatchesModel("7", model)).toBe(true);
    expect(fileMatchesModel("8", model)).toBe(false);
  });
  it("cannot upgrade a purchased iPhone 7 code by selecting iPhone 8", () => {
    expect(resolveAccessModel("7", "8")).toBe("7");
  });
  it("binds universal certification to the selected model and expires after 20 minutes", async () => {
    const token = await signUniversalCertification("test-key", "8", 1000);
    expect(await verifyUniversalCertification("test-key", token, 1001)).toBe("8");
    expect(await verifyUniversalCertification("test-key", token.replace(".8.", ".7."), 1001)).toBe(null);
    expect(await verifyUniversalCertification("test-key", token, 1000 + 20 * 60 * 1000)).toBe(null);
  });
  it("allows universal iPhone 8 follow-up only after installation starts", () => {
    const device = { ready_at: "2026-11-25", installed_at: "2026-11-25", cancelled_at: null, ipa_path: "signed.ipa" };
    expect(canDownloadFollowup(device, resolveAccessModel(null, "8"))).toBe(true);
    expect(canDownloadFollowup({ ...device, installed_at: null }, "8")).toBe(false);
    expect(canDownloadFollowup({ ...device, cancelled_at: "2026-11-25" }, "8")).toBe(false);
  });
});