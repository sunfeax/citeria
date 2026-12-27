import { authReturnUrl, homePath } from '../../../../shared/util/auth-return-url';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { filter, finalize } from 'rxjs';
import { AppError } from '../../../../shared/models/app-error';
import { SnackbarService } from '../../../../shared/services/snackbar.service';
import { GoogleRegisterDialogData } from '../../models/google-login';
import { User } from '../../models/user';
import { UserType } from '../../models/user-type';
import { AuthService } from '../../services/auth.service';
import { GoogleIdentityService } from '../../services/google-identity.service';
import { GoogleRegisterDialogComponent } from '../google-register-dialog/google-register-dialog.component';

const MAX_BUTTON_WIDTH = 400;

@Component({
  selector: 'app-google-sign-in',
  imports: [MatButton, MatProgressSpinner],
  templateUrl: './google-sign-in.component.html',
  styleUrl: './google-sign-in.component.scss',
})
export class GoogleSignInComponent {
  /** INJECTORS */
  private readonly googleIdentityService = inject(GoogleIdentityService);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly router = inject(Router);
  private readonly matDialog = inject(MatDialog);
  private readonly returnUrl = authReturnUrl(
    inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl'),
  );

  /** INPUTS */
  readonly type = input<UserType | null>(null);
  readonly large = input(false, { transform: booleanAttribute });

  /** STATE */
  readonly isLoading = signal(false);
  readonly loadFailed = signal(false);
  private readonly container = viewChild<ElementRef<HTMLElement>>('container');

  constructor() {
    afterRenderEffect(onCleanup => {
      const element = this.container()?.nativeElement;
      if (!element) {
        return;
      }

      const subscription = this.googleIdentityService.load().subscribe({
        next: accountsId => {
          accountsId.initialize({
            client_id: this.googleIdentityService.clientId,
            callback: response => this.signIn(response.credential),
          });
          element.replaceChildren();
          accountsId.renderButton(element, {
            size: 'large',
            text: 'continue_with',
            width: Math.min(MAX_BUTTON_WIDTH, element.clientWidth || MAX_BUTTON_WIDTH),
          });
        },
        error: () => untracked(() => this.loadFailed.set(true)),
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }

  /** ACTIONS */
  private signIn(credential: string): void {
    this.isLoading.set(true);

    this.authService
      .loginWithGoogle({ credential })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: ({ user }) => this.openStartPage(this.returnUrl ?? homePath(user.type)),
        error: err => {
          if (err instanceof AppError && err.code === 'GOOGLE_REGISTRATION_REQUIRED') {
            this.openRegisterDialog(credential, err.message);
          } else {
            this.snackbarService.requestError(err, 'Unable to sign in with Google.');
          }
        },
      });
  }

  private openRegisterDialog(credential: string, message: string): void {
    this.matDialog
      .open<GoogleRegisterDialogComponent, GoogleRegisterDialogData, User>(
        GoogleRegisterDialogComponent,
        {
          data: { credential, message, type: this.type() },
          width: 'min(36rem, calc(100vw - 2rem))',
        },
      )
      .afterClosed()
      .pipe(filter(user => user !== undefined))
      .subscribe(({ type }) => {
        const home = homePath(type);
        this.openStartPage(
          type === UserType.SPECIALIST ? home : (this.returnUrl ?? home),
        );
      });
  }

  private openStartPage(url: string): void {
    void this.router.navigateByUrl(url);
  }
}
