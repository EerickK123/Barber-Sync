import crypto from "crypto";
import jwt from "jsonwebtoken";
import Dayjs from "../../../../global/lib/dayjs";
import { throwErrorHelper } from "../../../../global/helpers";
import { RefreshSessionResponse } from "../types/refresh_session.types";
import {
  findActiveTokenById,
  findUserForToken,
  updateTokenById,
  upsertRefreshToken,
} from "../model/refresh_session.model";

export const saveRefreshToken = async (
  userUuid: string,
  device: string,
): Promise<string> => {
  const secret = generateRefreshSecret();
  const tokenRecord = await upsertRefreshToken(
    userUuid,
    device,
    hashRefreshSecret(secret),
    Dayjs.utc().add(30, "day").toDate(),
  );
  return `${tokenRecord.getDataValue("rt_id")}.${secret}`;
};

export const refreshSessionService = async (
  incomingRefreshToken: string,
  device: string,
): Promise<RefreshSessionResponse> => {
  const parsedToken = parseRefreshToken(incomingRefreshToken);
  if (!parsedToken) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  const matchedToken = await findActiveTokenById(
    parsedToken.tokenId,
    device,
    Dayjs.utc().toDate(),
  );

  if (
    !matchedToken ||
    !isSecretMatch(parsedToken.secret, matchedToken.rt_token)
  ) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  const userUuid = matchedToken.rt_user;
  const user = await findUserForToken(userUuid);

  if (!user) {
    return throwErrorHelper("ERROR.REFRESH.USER_NOT_FOUND", 404);
  }


  const newSecret = generateRefreshSecret();
  const newTokenHash = hashRefreshSecret(newSecret);
  const newExpiresAt = Dayjs.utc().add(30, "day").toDate();

  const [updatedCount] = await updateTokenById(
    matchedToken.rt_id,
    matchedToken.rt_token,
    newTokenHash,
    newExpiresAt,
  );

  if (updatedCount < 1) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  const secretKey = process.env.JWT_SECRET;
  if (!secretKey) {
    throwErrorHelper("ERROR.SERVER.ENV_MISSING", 500);
  }

  const newAccessToken = jwt.sign(
    {
      uuid: user.uuid,
      user_role: user.user_role,
      user_name: user.user_name,
      user_lastname: user.user_lastname,
    },
    secretKey!,
    { expiresIn: "1h" },
  );

  return {
    access_token: newAccessToken,
    refresh_token: `${matchedToken.rt_id}.${newSecret}`,
  };
};

const generateRefreshSecret = (): string =>
  crypto.randomBytes(32).toString("hex");

const hashRefreshSecret = (secret: string): string =>
  crypto.createHash("sha256").update(secret, "utf8").digest("hex");

const parseRefreshToken = (
  token: string,
): { tokenId: number; secret: string } | null => {
  const match = /^([1-9]\d*)\.([a-f\d]{64})$/.exec(token);
  if (!match) return null;

  const tokenId = Number(match[1]);
  if (!Number.isSafeInteger(tokenId)) return null;

  return { tokenId, secret: match[2] };
};

const isSecretMatch = (secret: string, storedHash: string): boolean => {
  if (!/^[a-f\d]{64}$/.test(storedHash)) return false;
  const incomingHash = Buffer.from(hashRefreshSecret(secret), "hex");
  const expectedHash = Buffer.from(storedHash, "hex");
  return crypto.timingSafeEqual(incomingHash, expectedHash);
};
