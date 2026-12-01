export interface BarbershopScheduleEntry {
  day_of_week: number;
  open_time: string;
  close_time: string;
}

export interface PersistedBarbershopScheduleEntry {
  schedule_day_of_week: number;
  schedule_open_time: string;
  schedule_close_time: string;
}

export interface ManageBarbershopScheduleDTO {
  schedule: BarbershopScheduleEntry[];
}
