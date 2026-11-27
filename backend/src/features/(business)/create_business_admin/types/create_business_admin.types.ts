
import { createUserDTO } from "../../../(global)/create_user";


export interface createAdminDTO extends createUserDTO {
  admin_phone_alt?: string | null;
}