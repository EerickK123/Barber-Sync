import { Op } from "sequelize";
import {
  Admin,
  Barbershop,
  Employee,
  Reservation,
  ServiceByBarbershop,
  Status,
  User,
} from "../../../../global/db/model";
import {
  BusinessReservationDateRange,
  BusinessReservationsQuery,
} from "./get_business_reservations.types";

export const findOwnedBarbershopId = async (
  userUuid: string,
  barbershopId: number,
): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  if (!admin) return null;

  const barbershop = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: admin.getDataValue("admin_id"),
    },
    attributes: ["barbershop_id"],
  });
  return barbershop
    ? (barbershop.getDataValue("barbershop_id") as number)
    : null;
};

export const findBusinessReservations = async (
  barbershopId: number,
  query: BusinessReservationsQuery,
  range: BusinessReservationDateRange,
) => {
  return Reservation.findAndCountAll({
    where: {
      reservation_barbershop: barbershopId,
      reservation_datetime: {
        [Op.between]: [range.startDateTime, range.endDateTime],
      },
      ...(query.status !== undefined
        ? { reservation_status: query.status }
        : {}),
      ...(query.employeeId !== undefined
        ? { reservation_employee: query.employeeId }
        : {}),
    },
    attributes: [
      "reservation_id",
      "reservation_datetime",
      "reservation_start_slot",
      "reservation_occupied_slots",
      "reservation_status",
    ],
    include: [
      {
        model: Status,
        as: "Status",
        attributes: ["status_id", "status"],
      },
      {
        model: User,
        as: "Client",
        attributes: ["uuid", "user_name", "user_lastname", "user_phone", "user_avatar"],
      },
      {
        model: Employee,
        as: "Employee",
        attributes: ["employee_id"],
        include: [
          {
            model: User,
            as: "User",
            attributes: ["uuid", "user_name", "user_lastname", "user_avatar"],
          },
        ],
      },
      {
        model: ServiceByBarbershop,
        as: "ServiceDetails",
        attributes: [
          "sxb_id",
          "sxb_service_name",
          "sxb_service_duration",
          "sxb_price",
        ],
      },
    ],
    order: [["reservation_datetime", "ASC"]],
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    distinct: true,
  });
};

export const findReservationForBarbershop = async (
  barbershopId: number,
  reservationId: number,
) =>
  Reservation.findOne({
    where: {
      reservation_id: reservationId,
      reservation_barbershop: barbershopId,
    },
    attributes: ["reservation_id", "reservation_status"],
  });

export const cancelPendingBusinessReservation = async (
  barbershopId: number,
  reservationId: number,
): Promise<boolean> => {
  const [updatedCount] = await Reservation.update(
    { reservation_status: 4 },
    {
      where: {
        reservation_id: reservationId,
        reservation_barbershop: barbershopId,
        reservation_status: 1,
      },
    },
  );
  return updatedCount === 1;
};
