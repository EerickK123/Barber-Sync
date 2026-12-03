import { Transaction } from "sequelize";
import {
  findEmployeeLink,
  findBarbershopById,
  updateBarbershopPrivateCode,
  linkEmployeeToBarbershop,
  reactivateEmployeeLink,
} from "../model/link_to_barbershop.model";
import {
  generateBarbershopPrivateCode,
  throwErrorHelper,
} from "../../../../../global/helpers";
import { assertSubscriptionFeature } from "../../../../../global/helpers/subscription/subscription.helper";
import { db_pool } from "../../../../../global/db/config/db-config";


export const joinEmployeeByPrivateCodeService = async (
  employee_uuid: string,
  private_code: string,
) => {
  const barbershop_id = parseInt(private_code.split("-C")[1], 10);
  const transaction = await db_pool.transaction();

  try {
    const barbershop = await findBarbershopById(
      barbershop_id,
      transaction,
    );
    if (
      !barbershop ||
      barbershop.getDataValue("barbershop_private_code") !== private_code
    ) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const alreadyLinked = await findEmployeeLink(
      barbershop_id,
      employee_uuid,
      transaction,
    );
    if (alreadyLinked?.getDataValue("employee_is_active")) {
      return throwErrorHelper("ERROR.EMPLOYEE.ALREADY_LINKED", 409);
    }

    await assertSubscriptionFeature(
      {
        adminId: barbershop.getDataValue("barbershop_admin") as number,
        barbershopId: barbershop_id,
      },
      "employees",
      { transaction },
    );

    const currentBarbershop = await findBarbershopById(
      barbershop_id,
      transaction,
      true,
    );
    if (
      !currentBarbershop ||
      currentBarbershop.getDataValue("barbershop_private_code") !== private_code
    ) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const currentEmployeeLink = await findEmployeeLink(
      barbershop_id,
      employee_uuid,
      transaction,
      true,
    );
    if (currentEmployeeLink?.getDataValue("employee_is_active")) {
      return throwErrorHelper("ERROR.EMPLOYEE.ALREADY_LINKED", 409);
    }

    const created = currentEmployeeLink
      ? await reactivateEmployeeLink(
          currentEmployeeLink.getDataValue("employee_id") as number,
          transaction,
        )
      : await linkEmployeeToBarbershop(
          barbershop_id,
          employee_uuid,
          transaction,
        );
    if (!created) {
      return throwErrorHelper("ERROR.EMPLOYEE.ALREADY_LINKED", 409);
    }

    await rotatePrivateCode(barbershop_id, transaction);
    await transaction.commit();
    return created;
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error(
        "No se pudo revertir el vínculo del empleado:",
        rollbackError,
      );
    }
    throw error;
  }
};

const rotatePrivateCode = async (id: number, transaction: Transaction) => {
  const newCode = generateBarbershopPrivateCode(id);
  await updateBarbershopPrivateCode(id, newCode, transaction);
};