import { LoginResponse } from './login';
import { UserType } from './user-type';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  password: string;
  type: UserType;
}

export type RegisterResponse = LoginResponse;
