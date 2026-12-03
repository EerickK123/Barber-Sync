
import { createUserDTO } from "../../../(global)/users";


export interface createAdminDTO extends createUserDTO {
  admin_phone_alt?: string | null;
}