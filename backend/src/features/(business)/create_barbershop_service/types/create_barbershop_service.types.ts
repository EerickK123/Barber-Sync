export interface CreateBarbershopServiceDTO {
  service_name: string;
  service_duration: string;
  price: number;
  service_icon: string;
}

export interface CreatedBarbershopService {
  id: number;
  name: string;
  duration: string;
  price: number;
  icon: string;
  isActive: boolean;
}
