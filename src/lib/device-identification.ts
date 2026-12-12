import { IOS_BUILD_VERSIONS } from "./ios-build-versions";

// Apple PRODUCT identifiers, verified against https://api.ipsw.me/v4/devices.
// Presentation only: never use this mapping for purchased access or file eligibility.
const names: Record<string, string> = {
  "iPhone8,1": "IPHONE 6S", "iPhone8,2": "IPHONE 6S PLUS", "iPhone8,4": "IPHONE SE",
  "iPhone9,1": "IPHONE 7", "iPhone9,3": "IPHONE 7",
  "iPhone9,2": "IPHONE 7 PLUS", "iPhone9,4": "IPHONE 7 PLUS",
  "iPhone10,1": "IPHONE 8", "iPhone10,4": "IPHONE 8",
  "iPhone10,2": "IPHONE 8 PLUS", "iPhone10,5": "IPHONE 8 PLUS",
  "iPhone10,3": "IPHONE X", "iPhone10,6": "IPHONE X",
  "iPhone11,2": "IPHONE XS", "iPhone11,4": "IPHONE XS MAX", "iPhone11,6": "IPHONE XS MAX",
  "iPhone11,8": "IPHONE XR", "iPhone12,1": "IPHONE 11",
  "iPhone12,3": "IPHONE 11 PRO", "iPhone12,5": "IPHONE 11 PRO MAX", "iPhone12,8": "IPHONE SE 2020",
  "iPhone14,6": "IPHONE SE 2022",
};

export function identifyDevice(product: string | null) {
  const value = product?.trim() ?? "";
  const identifier = /^iPhone(\d+),(\d+)$/i.exec(value);
  const key = identifier ? `iPhone${identifier[1]},${identifier[2]}` : value;
  return {
    name: names[key] ?? (value ? value.toUpperCase() : "IPHONE"),
    // The owner's CHIP label refers to the model identifier, not the SoC.
    chip: identifier ? `${identifier[1]}.${identifier[2]}` : null,
  };
}

export function deviceIdentificationLabel(product: string | null, iosVersion: string | null) {
  const { name, chip } = identifyDevice(product);
  return [name, chip ? `CHIP ${chip}` : null, iosVersionLabel(iosVersion)].filter(Boolean).join(" · ");
}

// Profile Service VERSION can be the build number rather than the public version.
export function iosVersionLabel(value: string | null): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^\d+\.\d+(?:\.\d+)?$/.test(raw)) return `IOS ${raw}`;
  const version = IOS_BUILD_VERSIONS[raw];
  return version ? `IOS ${version}` : `IOS · BUILD ${raw}`;
}