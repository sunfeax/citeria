import { UserType } from './user-type';

export interface GoogleLoginRequest {
  credential: string;
}

export interface GoogleRegisterRequest {
  credential: string;
  type: UserType;
}

export interface GoogleRegisterDialogData {
  credential: string;
  message: string;
  type: UserType | null;
}
