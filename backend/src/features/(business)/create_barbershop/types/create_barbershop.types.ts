export interface CreateBarbershopDTO {
  barbershop_name: string;
  barbershop_phone: string;
  barbershop_address: string;
  barbershop_description?: string | null;
}

export interface CreatedBarbershop {
  id: number;
  name: string;
  phone: string;
  code: string;
  privateCode: string;
  address: string;
  description: string | null;
  profileUrl: string | null;
  coverUrl: string | null;
}