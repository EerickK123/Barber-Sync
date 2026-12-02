import { NextFunction, Request, Response } from "express";
import { Admin } from "../../db/model/tables/admin/admin.model";
import { Barbershop } from "../../db/model/tables/barbershop/barbershop.model";
import { Employee } from "../../db/model/tables/employees/employees.model";
import { throwErrorHelper } from "../../helpers/error/error.helper";
import {
  assertSubscriptionFeature,
  SubscriptionFeature,
  SubscriptionScope,
} from "../../helpers/subscription/subscription.helper";

export type SubscriptionScopeResolver = (
  req: Request,
) => Promise<SubscriptionScope | null>;

export interface SubscriptionLimitOptions {
  getRequestedCount?: (req: Request) => number;
  getVerifiedDurationSeconds?: (req: Request) => number | undefined;
  skipVideoDurationValidation?: boolean;
  replacingExistingResource?: boolean;
}

export const subscriptionLimitMiddleware = (
  feature: SubscriptionFeature,
  resolveScope: SubscriptionScopeResolver,
  options: SubscriptionLimitOptions = {},
) =>
  async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const scope = await resolveScope(req);
      if (!scope) {
        next();
        return;
      }

      await assertSubscriptionFeature(
        scope,
        feature,
        {
          requestedCount: options.getRequestedCount?.(req) ?? 1,
          verifiedDurationSeconds:
            options.getVerifiedDurationSeconds?.(req),
          skipVideoDurationValidation:
            options.skipVideoDurationValidation,
          replacingExistingResource:
            options.replacingExistingResource,
        },
      );
      next();
    } catch (error) {
      next(error);
    }
  };

export const resolveAuthenticatedAdminScope: SubscriptionScopeResolver =
  async (req) => {
    return { adminId: await getAuthenticatedAdminId(req) };
  };

export const resolveOwnedBarbershopScope: SubscriptionScopeResolver =
  async (req) => {
    const adminId = await getAuthenticatedAdminId(req);
    const rawBarbershopId =
      req.params.barbershop_id ?? req.body?.barbershop_id;
    const barbershopId = Number(rawBarbershopId);

    if (!Number.isSafeInteger(barbershopId) || barbershopId < 1) {
      return throwErrorHelper("ERROR.BARBERSHOP.INVALID_ID", 400);
    }

    const barbershop = await Barbershop.findOne({
      where: {
        barbershop_id: barbershopId,
        barbershop_admin: adminId,
      },
      attributes: ["barbershop_id"],
    });
    if (!barbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    return { adminId, barbershopId };
  };

export const resolveEmployeeJoinScope: SubscriptionScopeResolver =
  async (req) => {
    const privateCode = req.body?.barbershop_private_code;
    const userUuid = req.userPayload?.uuid;
    if (!userUuid) {
      return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
    }
    if (!privateCode) return null;

    const barbershop = await Barbershop.findOne({
      where: { barbershop_private_code: privateCode },
      attributes: ["barbershop_id", "barbershop_admin"],
    });
    if (!barbershop) return null;

    const alreadyLinked = await Employee.findOne({
      where: {
        employee_barbershop: barbershop.getDataValue("barbershop_id"),
        employee_user: userUuid,
      },
      attributes: ["employee_id"],
    });
    if (alreadyLinked) return null;

    return {
      adminId: barbershop.getDataValue("barbershop_admin") as number,
      barbershopId: barbershop.getDataValue("barbershop_id") as number,
    };
  };

const getAuthenticatedAdminId = async (req: Request): Promise<number> => {
  const userUuid = req.userPayload?.uuid;
  if (!userUuid) {
    return throwErrorHelper("ERROR.AUTH.MISSING_USER", 401);
  }

  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  if (!admin) {
    return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
  }

  return admin.getDataValue("admin_id") as number;
};
