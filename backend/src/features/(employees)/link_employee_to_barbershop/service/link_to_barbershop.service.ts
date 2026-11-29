import {
  findBarbershopById,
  updateBarbershopPrivateCode,
  linkEmployeeToBarbershop,
} from "../model/link_to_barbershop.model";
import {
  generateBarbershopPrivateCode,
  throwErrorHelper,
} from "../../../../global/helpers";
import { db_pool } from "../../../../global/db/config/db-config";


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
      throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const created = await linkEmployeeToBarbershop(
      barbershop_id,
      employee_uuid,
      transaction,
    );
    if (!created) {
      await transaction.rollback();
      throwErrorHelper("ERROR.EMPLOYEE.ALREADY_LINKED", 409);
    }

    await rotatePrivateCode(barbershop_id, transaction);
    await transaction.commit();
    return created;
  } catch (error) {
    await transaction.rollback().catch(() => undefined);
    throw error;
  }
};

const rotatePrivateCode = async (id: number, transaction: any) => {
  const newCode = generateBarbershopPrivateCode(id);
  await updateBarbershopPrivateCode(id, newCode, transaction);
};