import { UserType } from './user-type';

export interface DemoLoginRequest {
  type: UserType;
}

export interface DemoDialogData {
  returnUrl: string | null;
}
