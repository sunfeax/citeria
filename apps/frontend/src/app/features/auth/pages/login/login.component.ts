import { authReturnUrl, homePath } from '../../../../shared/util/auth-return-url';
import { BrandComponent } from '../../../../shared/components/brand/brand.component';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { MatButton, MatIconButton } from '@angular/material/button';
import {
  MatError,
  MatFormField,
  MatLabel,
  MatSuffix,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, firstValueFrom } from 'rxjs';
import { ACCOUNT_LIFETIME_HOURS } from '../../../../core/config/demo.config';
import { AppError } from '../../../../shared/models/app-error';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { getFieldError } from '../../../../shared/util/form-errors';
import { routePaths } from '../../../../shared/util/route-paths';
import { GoogleSignInComponent } from '../../components/google-sign-in/google-sign-in.component';
import { UserType } from '../../models/user-type';
import { AuthService } from '../../services/auth.service';
import { GoogleIdentityService } from '../../services/google-identity.service';

@Component({
  selector: 'app-login',
  imports: [
    BrandComponent,
    FormField,
    FormRoot,
    GoogleSignInComponent,
    RouterLink,
    MatButton,
    MatIconButton,
    MatFormField,
    MatLabel,
    MatError,
    MatSuffix,
    MatInput,
    MatIcon,
    MatProgressSpinner,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  /** INJECTORS */
  private authService = inject(AuthService);
  private router = inject(Router);
  private snackbarService = inject(SnackbarService);

  /** GOOGLE */
  readonly isGoogleEnabled = inject(GoogleIdentityService).isEnabled;

  /** ROUTES */
  readonly routePaths = routePaths;
  readonly returnUrl = authReturnUrl(
    inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl'),
  );

  /** DEMO */
  readonly UserType = UserType;
  readonly accountLifetimeHours = ACCOUNT_LIFETIME_HOURS;

  /** HELPERS */
  readonly getFieldError = getFieldError;

  /** STATE */
  isPasswordVisible = signal<boolean>(false);
  startingDemo = signal<UserType | null>(null);

  /** FORM */
  loginModel = signal({ email: '', password: '' });
  loginForm = form(
    this.loginModel,
    s => {
      required(s.email);
      email(s.email);
      required(s.password);
    },
    {
      submission: {
        action: async () => {
          this.isPasswordVisible.set(false);

          try {
            const { user } = await firstValueFrom(
              this.authService.login(this.loginModel()),
            );
            void this.router.navigateByUrl(this.returnUrl ?? homePath(user.type));
          } catch (err) {
            if (err instanceof AppError && err.kind === 'unauthorized') {
              this.snackbarService.error('Invalid email or password.');
            } else {
              this.snackbarService.requestError(err, 'Unable to sign in right now.');
            }
          }
        },
      },
    },
  );

  /** ACTIONS */
  startDemo(type: UserType): void {
    this.startingDemo.set(type);
    this.authService
      .loginAsDemo({ type })
      .pipe(finalize(() => this.startingDemo.set(null)))
      .subscribe({
        next: () => {
          const home = homePath(type);
          void this.router.navigateByUrl(
            type === UserType.SPECIALIST ? home : (this.returnUrl ?? home),
          );
        },
        error: err =>
          this.snackbarService.requestError(err, 'Unable to start the demo right now.'),
      });
  }
}
