import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserType } from '../../features/auth/models/user-type';
import { SessionStore } from '../../features/auth/session.store';
import { routePaths } from '../../shared/util/route-paths';

export const specialistGuard: CanActivateFn = () => {
  const sessionStore = inject(SessionStore);
  const router = inject(Router);

  return (
    sessionStore.user()?.type === UserType.SPECIALIST ||
    router.createUrlTree([routePaths.offerings])
  );
};
