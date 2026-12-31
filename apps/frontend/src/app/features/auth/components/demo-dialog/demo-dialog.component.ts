import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { ACCOUNT_LIFETIME_HOURS } from '../../../../core/config/demo.config';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { homePath } from '../../../../shared/util/auth-return-url';
import { DemoDialogData } from '../../models/demo-login';
import { UserType } from '../../models/user-type';
import { AuthService } from '../../services/auth.service';

const TYPE_DESCRIPTION: Record<UserType, string> = {
  [UserType.CLIENT]: 'Find specialists, request visits and manage your bookings.',
  [UserType.SPECIALIST]:
    'Manage services and working hours, and answer booking requests.',
};

@Component({
  selector: 'app-demo-dialog',
  imports: [
    MatButton,
    MatButtonToggle,
    MatButtonToggleGroup,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatProgressSpinner,
  ],
  templateUrl: './demo-dialog.component.html',
  styleUrl: './demo-dialog.component.scss',
})
export class DemoDialogComponent {
  // DEPENDENCIES
  private readonly dialogRef = inject<MatDialogRef<DemoDialogComponent>>(MatDialogRef);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly router = inject(Router);
  private readonly data = inject<DemoDialogData>(MAT_DIALOG_DATA);

  // STATE
  protected readonly UserType = UserType;
  protected readonly accountLifetimeHours = ACCOUNT_LIFETIME_HOURS;
  protected readonly type = signal(UserType.CLIENT);
  protected readonly isStarting = signal(false);

  // COMPUTED
  protected readonly typeDescription = computed(() => TYPE_DESCRIPTION[this.type()]);

  // ACTIONS
  protected start(): void {
    this.isStarting.set(true);
    this.dialogRef.disableClose = true;
    this.authService.loginAsDemo({ type: this.type() }).subscribe({
      next: ({ user }) => {
        this.dialogRef.close();
        const home = homePath(user.type);
        void this.router.navigateByUrl(
          user.type === UserType.SPECIALIST ? home : (this.data.returnUrl ?? home),
        );
      },
      error: err => {
        this.isStarting.set(false);
        this.dialogRef.disableClose = false;
        this.snackbarService.requestError(err, 'Unable to start the demo right now.');
      },
    });
  }
}
