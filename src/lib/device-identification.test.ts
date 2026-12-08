import { describe, expect, it } from "vitest";
import { identifyDevice, iosVersionLabel } from "./device-identification";

describe("Apple device identification", () => {
  it.each([
    ["22D63", "IOS 18.3"],
    ["19H422", "IOS 15.8.8"],
    ["19H411", "IOS 15.8.7"],
    ["22F76", "IOS 18.5"],
    ["22G90", "IOS 18.6.1"],
    ["22B82", "IOS 18.1 RC"],
    ["22C152", "IOS 18.2"],
  ])("resolves reported build %s to its verified public version", (build, label) => {
    expect(iosVersionLabel(build)).toBe(label);
  });

  it("keeps a public iOS version unchanged", () => {
    expect(iosVersionLabel("15.8.7")).toBe("IOS 15.8.7");
  });

  it("labels unknown builds explicitly without guessing a version", () => {
    expect(iosVersionLabel("99Z123")).toBe("IOS · BUILD 99Z123");
    expect(iosVersionLabel(null)).toBeNull();
  });
  it.each([
    ["iPhone9,1", "IPHONE 7", "9.1"],
    ["iPhone9,3", "IPHONE 7", "9.3"],
    ["iPhone9,4", "IPHONE 7 PLUS", "9.4"],
    ["iPhone10,1", "IPHONE 8", "10.1"],
    ["iPhone10,4", "IPHONE 8", "10.4"],
    ["iPhone12,1", "IPHONE 11", "12.1"],
    ["iPhone12,8", "IPHONE SE 2020", "12.8"],
  ])("identifies %s without using the purchased model", (product, name, chip) => {
    expect(identifyDevice(product)).toEqual({ name, chip });
  });

  it("preserves an unknown identifier instead of inventing a model", () => {
    expect(identifyDevice("iPhone99,1")).toEqual({ name: "IPHONE99,1", chip: "99.1" });
  });

  it("does not invent hardware data for a missing or legacy product", () => {
    expect(identifyDevice(null)).toEqual({ name: "IPHONE", chip: null });
    expect(identifyDevice("iPhone 11")).toEqual({ name: "IPHONE 11", chip: null });
  });
});