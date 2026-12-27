import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ACCOUNT_LIFETIME_HOURS } from '../../../core/config/demo.config';
import { UserType } from '../../../features/auth/models/user-type';
import { AuthService } from '../../../features/auth/services/auth.service';
import { SessionStore } from '../../../features/auth/session.store';
import { SnackbarService } from '../../services/snackbar.service';
import { homePath } from '../../util/auth-return-url';

@Component({
  selector: 'app-demo-banner',
  imports: [MatButton, MatIcon, MatProgressSpinner],
  templateUrl: './demo-banner.component.html',
  styleUrl: './demo-banner.component.scss',
})
export class DemoBannerComponent {
  // DEPENDENCIES
  private readonly authService = inject(AuthService);
  private readonly sessionStore = inject(SessionStore);
  private readonly snackbarService = inject(SnackbarService);
  private readonly router = inject(Router);

  // STATE
  protected readonly lifetimeHours = ACCOUNT_LIFETIME_HOURS;
  protected readonly isSwitching = signal(false);

  // COMPUTED
  protected readonly isSpecialist = computed(
    () => this.sessionStore.user()?.type === UserType.SPECIALIST,
  );

  // ACTIONS
  protected switchRole(): void {
    this.isSwitching.set(true);
    this.authService
      .switchDemoRole()
      .pipe(finalize(() => this.isSwitching.set(false)))
      .subscribe({
        next: ({ user }) => void this.router.navigateByUrl(homePath(user.type)),
        error: err =>
          this.snackbarService.requestError(err, 'Unable to switch the role right now.'),
      });
  }
}
