import crypto from "crypto";

export interface ParsedRefreshToken {
  tokenId: number;
  secret: string;
}

export const hashRefreshSecret = (secret: string): string =>
  crypto.createHash("sha256").update(secret, "utf8").digest("hex");

export const parseRefreshToken = (
  token: string,
): ParsedRefreshToken | null => {
  const match = /^([1-9]\d*)\.([a-f\d]{64})$/.exec(token);
  if (!match) return null;

  const tokenId = Number(match[1]);
  if (!Number.isSafeInteger(tokenId)) return null;

  return { tokenId, secret: match[2] };
};

export const isRefreshSecretMatch = (
  secret: string,
  storedHash: string,
): boolean => {
  if (!/^[a-f\d]{64}$/.test(storedHash)) return false;
  const incomingHash = Buffer.from(hashRefreshSecret(secret), "hex");
  const expectedHash = Buffer.from(storedHash, "hex");
  return crypto.timingSafeEqual(incomingHash, expectedHash);
};
