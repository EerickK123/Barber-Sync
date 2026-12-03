import { Transaction } from "sequelize";
import { db_pool } from "../../../../../global/db/config/db-config";
import { throwErrorHelper } from "../../../../../global/helpers";
import { deactivateEmployeeMembership } from "../../../../../global/helpers/employeeMembership/employeeMembership.helper";
import { findEmployeeMembership } from "../model/unlink_from_barbershop.model";

export const unlinkEmployeeFromBarbershop = async (
  employeeUuid: string,
  barbershopId: number,
): Promise<boolean> => {
  const transaction = await db_pool.transaction({
    isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
  });

  try {
    const employee = await findEmployeeMembership(
      employeeUuid,
      barbershopId,
      transaction,
    );
    if (!employee) {
      return throwErrorHelper("ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE", 404);
    }

    const employeeId = employee.getDataValue("employee_id") as number;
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
      "No se pudo revertir la desvinculación propia del empleado:",
      rollbackError,
    );
  }
};
