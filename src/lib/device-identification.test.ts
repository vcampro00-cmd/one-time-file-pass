import { describe, expect, it } from "vitest";
import { identifyDevice } from "./device-identification";

describe("Apple device identification", () => {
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