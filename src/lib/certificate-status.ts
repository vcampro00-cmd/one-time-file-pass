export type AppleStatus = "good" | "revoked" | "unknown";
export type CertificateState = "active" | "revoked" | "expired" | "not_covered" | "unknown";

export type CertificateReport = {
  state: CertificateState;
  holder: string;
  team: string;
  serial: string;
  issuedAt: string;
  expiresAt: string;
  deviceIncluded: boolean;
  checkedAt: string;
};

/** Never "active" unless Apple itself confirmed the certificate and the signed app covers this device. */
export function certificateState(input: { apple: AppleStatus; expiresAt: Date; deviceIncluded: boolean }, now = new Date()): CertificateState {
  if (input.apple === "revoked") return "revoked";
  if (input.expiresAt <= now) return "expired";
  if (!input.deviceIncluded) return "not_covered";
  return input.apple === "good" ? "active" : "unknown";
}
