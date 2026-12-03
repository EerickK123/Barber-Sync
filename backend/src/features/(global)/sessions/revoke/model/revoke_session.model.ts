import { RefreshToken } from "../../../../../global/db/model";

interface RefreshTokenForRevocation {
  rt_token: string;
}

export const findRefreshTokenForRevocation = async (
  tokenId: number,
  userUuid: string,
): Promise<RefreshTokenForRevocation | null> =>
  (await RefreshToken.findOne({
    where: { rt_id: tokenId, rt_user: userUuid },
    attributes: ["rt_token"],
    raw: true,
  })) as RefreshTokenForRevocation | null;

export const deleteRefreshTokenForRevocation = async (
  tokenId: number,
  userUuid: string,
  tokenHash: string,
): Promise<number> =>
  RefreshToken.destroy({
    where: {
      rt_id: tokenId,
      rt_user: userUuid,
      rt_token: tokenHash,
    },
  });
