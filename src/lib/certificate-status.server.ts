import { inflateSync } from "fflate";
import { BasicOCSPResponse, Certificate, CryptoEngine, OCSPRequest, OCSPResponse, setEngine } from "pkijs";
import { certificateState, type AppleStatus, type CertificateReport } from "./certificate-status";

const PROFILE_RE = /^Payload\/[^/]+\.app\/embedded\.mobileprovision$/;
const TIMEOUT_MS = 10_000;

/** Signed apps weigh ~40 MB: only the needed byte ranges are ever loaded. */
async function readRange(url: string, range: string) {
  const res = await fetch(url, { headers: { Range: `bytes=${range}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status !== 206) {
    await res.body?.cancel();
    throw new Error(`Range read failed (${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

export async function readProvisioningProfile(url: string): Promise<string> {
  const tail = await readRange(url, "-65557");
  const t = view(tail);
  let end = tail.length - 22;
  while (end >= 0 && t.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Invalid IPA");
  const size = t.getUint32(end + 12, true), start = t.getUint32(end + 16, true);
  const dir = await readRange(url, `${start}-${start + size - 1}`);
  const d = view(dir);
  for (let p = 0; p + 46 <= dir.length && d.getUint32(p, true) === 0x02014b50; ) {
    const nameLen = d.getUint16(p + 28, true);
    const name = new TextDecoder().decode(dir.subarray(p + 46, p + 46 + nameLen));
    if (PROFILE_RE.test(name)) {
      const method = d.getUint16(p + 10, true), packed = d.getUint32(p + 20, true), at = d.getUint32(p + 42, true);
      const head = view(await readRange(url, `${at}-${at + 29}`));
      const from = at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
      const raw = await readRange(url, `${from}-${from + packed - 1}`);
      const text = new TextDecoder().decode(method === 0 ? raw : inflateSync(raw));
      return text.slice(text.indexOf("<?xml"), text.indexOf("</plist>"));
    }
    p += 46 + nameLen + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  throw new Error("Provisioning profile missing");
}

const block = (xml: string, key: string) => xml.match(new RegExp(`<key>${key}</key>\\s*<array>([\\s\\S]*?)</array>`))?.[1] ?? "";

export function parseProfile(xml: string) {
  const expires = xml.match(/<key>ExpirationDate<\/key>\s*<date>([^<]+)<\/date>/)?.[1];
  const cert = block(xml, "DeveloperCertificates").match(/<data>([^<]+)<\/data>/)?.[1];
  if (!expires || !cert) throw new Error("Invalid provisioning profile");
  return {
    team: xml.match(/<key>TeamName<\/key>\s*<string>([^<]*)<\/string>/)?.[1] ?? "",
    expiresAt: new Date(expires),
    devices: [...block(xml, "ProvisionedDevices").matchAll(/<string>([^<]+)<\/string>/g)].map((m) => m[1]!.toLowerCase()),
    allDevices: /<key>ProvisionsAllDevices<\/key>\s*<true\/>/.test(xml),
    certificate: Uint8Array.from(Buffer.from(cert, "base64")),
  };
}

const attribute = (name: Certificate["subject"], oid: string) =>
  String(name.typesAndValues.find((v) => String(v.type) === oid)?.value.valueBlock.value ?? "");

/** Asks Apple's revocation service and accepts only a fresh answer signed under Apple's issuing authority. */
async function askApple(cert: Certificate): Promise<AppleStatus> {
  const generation = attribute(cert.issuer, "2.5.4.11");
  if (!/^G\d$/.test(generation)) return "unknown";
  const engine = new CryptoEngine({ name: "webcrypto", crypto: globalThis.crypto });
  setEngine("webcrypto", engine);
  const issuerRes = await fetch(`https://www.apple.com/certificateauthority/AppleWWDRCA${generation}.cer`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!issuerRes.ok) throw new Error(`Apple issuer ${issuerRes.status}`);
  const issuer = Certificate.fromBER(await issuerRes.arrayBuffer());
  if (!(await cert.verify(issuer, engine))) return "unknown";
  const request = new OCSPRequest();
  await request.createForCertificate(cert, { hashAlgorithm: "SHA-1", issuerCertificate: issuer }, engine);
  const res = await fetch(`http://ocsp.apple.com/ocsp03-wwdr${generation.toLowerCase()}03`, {
    method: "POST",
    headers: { "Content-Type": "application/ocsp-request" },
    body: request.toSchema(true).toBER(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Apple OCSP ${res.status}`);
  const answer = OCSPResponse.fromBER(await res.arrayBuffer());
  if (!answer.responseBytes) return "unknown";
  const basic = BasicOCSPResponse.fromBER(answer.responseBytes.response.valueBlock.valueHexView.slice().buffer);
  if (!(await basic.verify({ trustedCerts: [issuer] }, engine))) return "unknown";
  const next = basic.tbsResponseData.responses[0]?.nextUpdate;
  if (!next || next <= new Date()) return "unknown";
  const { isForCertificate, status } = await basic.getCertificateStatus(cert, issuer, engine);
  if (!isForCertificate) return "unknown";
  return status === 0 ? "good" : status === 1 ? "revoked" : "unknown";
}

export async function inspectSignedApp(url: string, udid: string): Promise<CertificateReport> {
  const profile = parseProfile(await readProvisioningProfile(url));
  const cert = Certificate.fromBER(profile.certificate);
  const apple = await askApple(cert).catch((error: unknown): AppleStatus => {
    console.error("Apple certificate check failed", error);
    return "unknown";
  });
  const deviceIncluded = profile.allDevices || profile.devices.includes(udid.toLowerCase());
  const certEnd = cert.notAfter.value;
  const expiresAt = profile.expiresAt < certEnd ? profile.expiresAt : certEnd;
  return {
    state: certificateState({ apple, expiresAt, deviceIncluded }),
    holder: attribute(cert.subject, "2.5.4.3"),
    team: attribute(cert.subject, "2.5.4.10") || profile.team,
    serial: Buffer.from(cert.serialNumber.valueBlock.valueHexView).toString("hex").toUpperCase(),
    issuedAt: cert.notBefore.value.toISOString(),
    expiresAt: expiresAt.toISOString(),
    deviceIncluded,
    checkedAt: new Date().toISOString(),
  };
}
