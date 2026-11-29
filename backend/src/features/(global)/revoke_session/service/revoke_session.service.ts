import { throwErrorHelper } from "../../../../global/helpers";
import {
  findRefreshTokenForRevocation,
  deleteRefreshTokenForRevocation,
} from "../model/revoke_session.model";
import {
  isRefreshSecretMatch,
  parseRefreshToken,
} from "../../refresh_session/service/refresh_token.utils";
import { RevokeSessionResult } from "../types/revoke_session.types";

export const revokeSessionService = async (
  userUuid: string,
  refreshToken: string,
): Promise<RevokeSessionResult> => {
  const parsedToken = parseRefreshToken(refreshToken);
  if (!parsedToken) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  const tokenRecord = await findRefreshTokenForRevocation(
    parsedToken.tokenId,
    userUuid,
  );
  if (
    !tokenRecord ||
    !isRefreshSecretMatch(parsedToken.secret, tokenRecord.rt_token)
  ) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  const deletedCount = await deleteRefreshTokenForRevocation(
    parsedToken.tokenId,
    userUuid,
    tokenRecord.rt_token,
  );
  if (deletedCount !== 1) {
    return throwErrorHelper("ERROR.REFRESH.INVALID_OR_EXPIRED_TOKEN", 401);
  }

  return { revoked: true };
};
