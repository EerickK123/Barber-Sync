import type { Model } from "sequelize";
import Dayjs from "../../../../global/lib/dayjs";
import { throwErrorHelper } from "../../../../global/helpers";
import {
  cancelPendingBusinessReservation,
  findBusinessReservations,
  findOwnedBarbershopId,
  findReservationForBarbershop,
} from "./get_business_reservations.model";
import { BusinessReservationsQuery } from "./get_business_reservations.types";

export const getBusinessReservations = async (
  userUuid: string,
  barbershopId: number,
  query: BusinessReservationsQuery,
) => {
  const ownedId = await findOwnedBarbershopId(userUuid, barbershopId);
  if (ownedId === null) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  const startDate =
    query.startDate ??
    query.endDate ??
    Dayjs.tz().format("YYYY-MM-DD");
  const endDate = query.endDate ?? startDate;
  const startDateTime = Dayjs.tz(startDate).startOf("day").toDate();
  const endDateTime = Dayjs.tz(endDate).endOf("day").toDate();
  const result = await findBusinessReservations(
    ownedId,
    query,
    { startDateTime, endDateTime },
  );

  return {
    reservations: result.rows.map((record) => {
      const client = record.get("Client") as Model;
      const employee = record.get("Employee") as Model;
      const service = record.get("ServiceDetails") as Model;
      const status = record.get("Status") as Model;
      const employeeUser = employee.get("User") as Model;

      return {
        id: record.getDataValue("reservation_id") as number,
        datetime: Dayjs.utc(record.getDataValue("reservation_datetime"))
          .tz()
          .format("YYYY-MM-DD HH:mm"),
        startSlot: record.getDataValue("reservation_start_slot") as number,
        occupiedSlots: record.getDataValue(
          "reservation_occupied_slots",
        ) as number,
        status: {
          id: status.getDataValue("status_id") as number,
          name: status.getDataValue("status") as string,
        },
        client: {
          uuid: client.getDataValue("uuid") as string,
          name: client.getDataValue("user_name") as string,
          lastName: client.getDataValue("user_lastname") as string,
          phone: client.getDataValue("user_phone") as string,
          avatar: (client.getDataValue("user_avatar") as string | null) ?? null,
        },
        employee: {
          id: employee.getDataValue("employee_id") as number,
          uuid: employeeUser.getDataValue("uuid") as string,
          name: employeeUser.getDataValue("user_name") as string,
          lastName: employeeUser.getDataValue("user_lastname") as string,
          avatar:
            (employeeUser.getDataValue("user_avatar") as string | null) ?? null,
        },
        service: {
          id: service.getDataValue("sxb_id") as number,
          name: service.getDataValue("sxb_service_name") as string,
          duration: service.getDataValue("sxb_service_duration") as string,
          price: Number(service.getDataValue("sxb_price")),
        },
      };
    }),
    pagination: {
      total_items: result.count,
      total_pages: Math.ceil(result.count / query.limit),
      current_page: query.page,
      limit: query.limit,
    },
  };
};

export const cancelBusinessReservation = async (
  userUuid: string,
  barbershopId: number,
  reservationId: number,
): Promise<void> => {
  const ownedId = await findOwnedBarbershopId(userUuid, barbershopId);
  if (ownedId === null) {
    return throwErrorHelper("ERROR.BARBERSHOP.NOT_FOUND", 404);
  }

  const reservation = await findReservationForBarbershop(
    ownedId,
    reservationId,
  );
  if (!reservation) {
    return throwErrorHelper("ERROR.RESERVATION.NOT_FOUND", 404);
  }
  if (reservation.getDataValue("reservation_status") !== 1) {
    return throwErrorHelper(
      "ERROR.RESERVATION.NOT_FOUND_OR_NOT_PENDING",
      409,
    );
  }

  const cancelled = await cancelPendingBusinessReservation(
    ownedId,
    reservationId,
  );
  if (!cancelled) {
    return throwErrorHelper(
      "ERROR.RESERVATION.NOT_FOUND_OR_NOT_PENDING",
      409,
    );
  }
};

