import { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import { deactivateEmployeeMembership } from "../../../../../global/helpers/employeeMembership/employeeMembership.helper";
import {
  findAdminIdByUserUuid,
  findEmployeeMembership,
  findOwnedBarbershop,
} from "../model/unlink_employee_from_barbershop.model";

export const unlinkEmployeeFromBarbershop = async (
  adminUuid: string,
  barbershopId: number,
  employeeId: number,
): Promise<boolean> => {
  const transaction = await db_pool.transaction({
    isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
  });

  try {
    const adminId = await findAdminIdByUserUuid(adminUuid, transaction);
    if (adminId === null) {
      return throwErrorHelper("ERROR.ADMIN.PROFILE_NOT_FOUND", 404);
    }

    const ownsBarbershop = await findOwnedBarbershop(
      barbershopId,
      adminId,
      transaction,
    );
    if (!ownsBarbershop) {
      return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
    }

    const employee = await findEmployeeMembership(
      barbershopId,
      employeeId,
      transaction,
    );
    if (!employee) {
      return throwErrorHelper("ERROR.EMPLOYEE.NOT_FOUND", 404);
    }

    await deactivateEmployeeMembership(employeeId, transaction);
    await transaction.commit();
    return true;
  } catch (error) {
    await rollbackTransaction(transaction);
    throw error;
  }
};

const rollbackTransaction = async (
  transaction: Transaction,
): Promise<void> => {
  try {
    await transaction.rollback();
  } catch (rollbackError) {
    console.error(
      "No se pudo revertir la desvinculación del empleado por la barbería:",
      rollbackError,
    );
  }
};
