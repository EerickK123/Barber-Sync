export interface BusinessReservationsQuery {
  startDate?: string;
  endDate?: string;
  status?: number;
  employeeId?: number;
  page: number;
  limit: number;
}

export interface BusinessReservationDateRange {
  startDateTime: Date;
  endDateTime: Date;
}
