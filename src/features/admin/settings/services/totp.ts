import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET must be configured.");
  return createHash("sha256").update("volunteer-totp:").update(secret).digest();
}

export function createTotpSecret() {
  const bytes = randomBytes(20);
  const binary = Array.from(bytes, (byte) =>
    byte.toString(2).padStart(8, "0"),
  ).join("");
  return binary
    .match(/.{5}/g)!
    .map((chunk) => alphabet[parseInt(chunk, 2)])
    .join("");
}

export function encryptSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((item) => item.toString("base64url"))
    .join(".");
}

export function decryptSecret(ciphertext: string) {
  const [iv, tag, data] = ciphertext
    .split(".")
    .map((part) => Buffer.from(part, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    "utf8",
  );
}

export function totpCode(secret: string, time: number) {
  const bits = Array.from(secret, (char) =>
    alphabet.indexOf(char).toString(2).padStart(5, "0"),
  ).join("");
  const bytes = Buffer.from(
    bits.match(/.{8}/g)!.map((chunk) => parseInt(chunk, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String(
    (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000,
  ).padStart(6, "0");
}

export function verifyTotp(secret: string, code: string, time = Date.now()) {
  if (!/^\d{6}$/.test(code)) return false;
  return [-30_000, 0, 30_000].some(
    (offset) =>
      time + offset >= 0 &&
      timingSafeEqual(
        Buffer.from(totpCode(secret, time + offset)),
        Buffer.from(code),
      ),
  );
}
