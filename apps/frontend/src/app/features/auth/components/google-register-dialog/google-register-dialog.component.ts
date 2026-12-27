import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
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
import { firstValueFrom } from 'rxjs';
import { ACCOUNT_LIFETIME_HOURS } from '../../../../core/config/demo.config';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { GoogleRegisterDialogData } from '../../models/google-login';
import { User } from '../../models/user';
import { UserType } from '../../models/user-type';
import { AuthService } from '../../services/auth.service';

const TYPE_DESCRIPTION: Record<UserType, string> = {
  [UserType.CLIENT]: 'Find specialists and book visits. You will start in the catalog.',
  [UserType.SPECIALIST]:
    'Offer services and accept bookings. You will start by adding your services and working hours.',
};

@Component({
  selector: 'app-google-register-dialog',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatButtonToggle,
    MatButtonToggleGroup,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatProgressSpinner,
  ],
  templateUrl: './google-register-dialog.component.html',
  styleUrl: './google-register-dialog.component.scss',
})
export class GoogleRegisterDialogComponent {
  // DEPENDENCIES
  private readonly dialogRef =
    inject<MatDialogRef<GoogleRegisterDialogComponent, User>>(MatDialogRef);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  protected readonly data = inject<GoogleRegisterDialogData>(MAT_DIALOG_DATA);

  // STATE
  protected readonly UserType = UserType;
  protected readonly accountLifetimeHours = ACCOUNT_LIFETIME_HOURS;
  private readonly model = signal<{ type: UserType | null }>({ type: this.data.type });
  protected readonly registerForm = form(this.model, s => required(s.type), {
    submission: {
      action: async () => {
        const { type } = this.model();
        if (!type) {
          return;
        }

        this.dialogRef.disableClose = true;
        try {
          const { user } = await firstValueFrom(
            this.authService.registerWithGoogle({
              credential: this.data.credential,
              type,
            }),
          );
          this.dialogRef.close(user);
        } catch (err) {
          this.dialogRef.disableClose = false;
          this.snackbarService.requestError(err, 'Unable to create the account.');
        }
      },
    },
  });

  // COMPUTED
  protected readonly typeDescription = computed(() => {
    const { type } = this.model();
    return type ? TYPE_DESCRIPTION[type] : 'Select one to continue.';
  });
}
