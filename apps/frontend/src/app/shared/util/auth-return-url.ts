import { UserType } from '../../features/auth/models/user-type';
import { routePaths } from './route-paths';

const returnPaths: readonly string[] = [
  routePaths.offerings,
  routePaths.profile,
  routePaths.bookings,
  routePaths.myServices,
];

export function authReturnUrl(value: string | null): string | null {
  if (
    !value ||
    value.includes('\\') ||
    [...value].some(char => char.charCodeAt(0) < 32)
  ) {
    return null;
  }

  const path = value.split(/[?#]/, 1)[0];
  return returnPaths.includes(path) || path.startsWith(`${routePaths.specialists}/`)
    ? value
    : null;
}

export function homePath(type: UserType): string {
  return type === UserType.SPECIALIST ? routePaths.myServices : routePaths.offerings;
}
