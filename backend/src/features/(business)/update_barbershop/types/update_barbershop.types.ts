export interface UpdateBarbershopData {
  barbershop_name?: string;
  barbershop_phone?: string;
  barbershop_address?: string;
  barbershop_description?: string | null;
}

export interface UpdatedBarbershop {
  id: number;
  name: string;
  phone: string;
  address: string;
  description: string | null;
  profileUrl: string | null;
  coverUrl: string | null;
}

export interface UpdateBarbershopResult {
  barbershop: UpdatedBarbershop;
  cleanupPending: Array<"profile" | "cover">;
}
