import { Op, Transaction } from "sequelize";
import { Employee, Reservation } from "../../db/model";
import { throwErrorHelper } from "../error/error.helper";

export const deactivateEmployeeMembership = async (
  employeeId: number,
  transaction: Transaction,
): Promise<void> => {
  const employee = await Employee.findByPk(employeeId, {
    attributes: ["employee_id", "employee_is_active"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!employee || !employee.getDataValue("employee_is_active")) {
    throwErrorHelper("ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE", 404);
  }

  // READ COMMITTED keeps this count current without locking reservation rows.
  const pendingReservations = await Reservation.count({
    where: {
      reservation_employee: employeeId,
      reservation_status: 1,
      reservation_datetime: { [Op.gt]: new Date() },
    },
    transaction,
  });

  if (pendingReservations > 0) {
    throwErrorHelper("ERROR.EMPLOYEE.PENDING_RESERVATIONS", 409);
  }

  const [updatedCount] = await Employee.update(
    { employee_is_active: false },
    {
      where: { employee_id: employeeId, employee_is_active: true },
      transaction,
    },
  );

  if (updatedCount === 0) {
    throwErrorHelper("ERROR.EMPLOYEE.NOT_FOUND_OR_INACTIVE", 404);
  }
};
