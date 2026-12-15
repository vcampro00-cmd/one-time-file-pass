import { describe, expect, it } from "vitest";
import { ADMIN_CERTIFICATION_PROFILE_URL } from "./profile-token";

describe("owner certification QR", () => {
  it("always uses the official fixed profile address", () => {
    expect(ADMIN_CERTIFICATION_PROFILE_URL).toBe("https://vcamproinstaller.com/api/public/udid/profile.mobileconfig");
  });

  it("has no expiring or single-use credential, so the same QR stays reusable without a scan limit", () => {
    const url = new URL(ADMIN_CERTIFICATION_PROFILE_URL);
    expect(url.search).toBe("");
    expect(url.username).toBe("");
    expect(url.password).toBe("");
  });
});
