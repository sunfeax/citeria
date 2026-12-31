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
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../../shared/models/app-error';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { getFieldError } from '../../../../shared/util/form-errors';
import { routePaths } from '../../../../shared/util/route-paths';
import { DemoTriggerDirective } from '../../components/demo-dialog/demo-trigger.directive';
import { GoogleSignInComponent } from '../../components/google-sign-in/google-sign-in.component';
import { AuthService } from '../../services/auth.service';
import { GoogleIdentityService } from '../../services/google-identity.service';

@Component({
  selector: 'app-login',
  imports: [
    BrandComponent,
    DemoTriggerDirective,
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

  /** HELPERS */
  readonly getFieldError = getFieldError;

  /** STATE */
  isPasswordVisible = signal<boolean>(false);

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
}
