import { describe, expect, it } from "vitest";
import {
  IPHONE_MODEL_PRICE_EUR,
  fileMatchesModel,
  isCertificationOnlyModel,
  modelFromPriceLookupKey,
  resolveAccessModel,
} from "./iphone-model";
import { UDID_PROFILE_PATH, certifyUrl, signUniversalCertification, verifyUniversalCertification } from "./profile-token";
import { canDownloadFollowup } from "./device-followup";

describe("selected iPhone and universal access", () => {
  it("uses a .mobileconfig certification URL for recent Safari versions", () => {
    expect(UDID_PROFILE_PATH).toBe("/api/public/udid/profile.mobileconfig");
    expect(certifyUrl("token")).toBe("/api/public/udid/profile.mobileconfig?ct=token");
  });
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
  it("charges exactly 150 euros for iPhone SE 2020", () => {
    expect(IPHONE_MODEL_PRICE_EUR.se2020).toBe(150);
  });
  it("charges exactly 150 euros for iPhone 11", () => {
    expect(IPHONE_MODEL_PRICE_EUR["11"]).toBe(150);
  });
  it("uses distinct paid lookup keys so SE 2020 and iPhone 11 purchases stay separate", () => {
    expect(modelFromPriceLookupKey("access_code_se2020_eur")).toBe("se2020");
    expect(modelFromPriceLookupKey("access_code_iphone11_eur")).toBe("11");
  });
  it("does not unlock any automatic file for iPhone SE 2020", () => {
    expect(isCertificationOnlyModel("se2020")).toBe(true);
    expect(fileMatchesModel("all", "se2020")).toBe(false);
    expect(fileMatchesModel("se2020", "se2020")).toBe(false);
  });
  it("does not unlock any automatic file for iPhone 11", () => {
    expect(isCertificationOnlyModel("11")).toBe(true);
    expect(fileMatchesModel("all", "11")).toBe(false);
    expect(fileMatchesModel("11", "11")).toBe(false);
  });
  it("keeps the purchased certification-only model when another model is selected", () => {
    expect(resolveAccessModel("se2020", "8")).toBe("se2020");
    expect(resolveAccessModel("11", "7")).toBe("11");
  });
  it("binds universal certification to the selected model and expires after 20 minutes", async () => {
    const token = await signUniversalCertification("test-key", "8", 1000);
    expect(await verifyUniversalCertification("test-key", token, 1001)).toBe("8");
    expect(await verifyUniversalCertification("test-key", token.replace(".8.", ".7."), 1001)).toBe(null);
    expect(await verifyUniversalCertification("test-key", token, 1000 + 20 * 60 * 1000)).toBe(null);
  });
  it("binds universal certification to each new certification-only model", async () => {
    const seToken = await signUniversalCertification("test-key", "se2020", 1000);
    const elevenToken = await signUniversalCertification("test-key", "11", 1000);
    expect(await verifyUniversalCertification("test-key", seToken, 1001)).toBe("se2020");
    expect(await verifyUniversalCertification("test-key", elevenToken, 1001)).toBe("11");
    expect(await verifyUniversalCertification("test-key", seToken.replace(".se2020.", ".11."), 1001)).toBe(null);
  });
  it("allows universal iPhone 8 follow-up only after installation starts", () => {
    const device = { ready_at: "2026-11-25", installed_at: "2026-11-25", cancelled_at: null, ipa_path: "signed.ipa" };
    expect(canDownloadFollowup(device, resolveAccessModel(null, "8"))).toBe(true);
    expect(canDownloadFollowup({ ...device, installed_at: null }, "8")).toBe(false);
    expect(canDownloadFollowup({ ...device, cancelled_at: "2026-11-25" }, "8")).toBe(false);
  });
  it("never enables automatic follow-up downloads for certification-only models", () => {
    const device = { ready_at: "2026-11-25", installed_at: "2026-11-25", cancelled_at: null, ipa_path: "signed.ipa" };
    expect(canDownloadFollowup(device, "se2020")).toBe(false);
    expect(canDownloadFollowup(device, "11")).toBe(false);
  });
});
