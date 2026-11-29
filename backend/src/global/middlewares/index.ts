import { authMiddleware } from "./auth/auth.middleware";
import { roleRequiredMiddleware } from "./roleRequired/roleRequired.middleware";
import { appOriginMiddleware } from "./appOrigin/appOrigin.Middleware";
import { globalErrorHandler } from "./errorHandler/errorHandler.middleware";
import {
  resolveAuthenticatedAdminScope,
  resolveEmployeeJoinScope,
  resolveOwnedBarbershopScope,
  subscriptionLimitMiddleware,
} from "./subscriptionLimit/subscriptionLimit.middleware";

export {
  authMiddleware,
  roleRequiredMiddleware,
  appOriginMiddleware,
  globalErrorHandler,
  resolveAuthenticatedAdminScope,
  resolveEmployeeJoinScope,
  resolveOwnedBarbershopScope,
  subscriptionLimitMiddleware,
};
