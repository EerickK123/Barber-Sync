import { Op } from "sequelize";
import { RefreshToken, User } from "../../../../../global/db/model";
import { IRefreshTokenData, IUserDataForToken } from "../types/refresh_session.types";

export const findActiveTokenById = async (
  tokenId: number,
  device: string,
  currentDatetime: Date,
): Promise<IRefreshTokenData | null> => {
  return await RefreshToken.findOne({
    where: {
      rt_id: tokenId,
      rt_device: device,
      rt_expires_at: { [Op.gt]: currentDatetime },
    },
    raw: true,
  }) as unknown as IRefreshTokenData | null;
};

export const findUserForToken = async (uuid: string): Promise<IUserDataForToken | null> => {
  return await User.findOne({
    where: { uuid },
    attributes: ["uuid", "user_role", "user_name", "user_lastname"],
    raw: true,
  }) as unknown as IUserDataForToken | null;
};

export const updateTokenById = async (
  tokenId: number,
  previousTokenHash: string,
  newTokenHash: string,
  newExpiresAt: Date,
) => {
  return await RefreshToken.update(
    {
      rt_token: newTokenHash,
      rt_expires_at: newExpiresAt,
    },
    { where: { rt_id: tokenId, rt_token: previousTokenHash } },
  );
};

export const upsertRefreshToken = async (
  userUuid: string,
  device: string,
  tokenHash: string,
  expiresAt: Date,
) => {
  const existing = await RefreshToken.findOne({
    where: { rt_user: userUuid, rt_device: device },
  });

  if (existing) {
    return await existing.update({
      rt_token: tokenHash,
      rt_expires_at: expiresAt,
    });
  }

  return await RefreshToken.create({
    rt_user: userUuid,
    rt_token: tokenHash,
    rt_device: device,
    rt_expires_at: expiresAt,
  });
};