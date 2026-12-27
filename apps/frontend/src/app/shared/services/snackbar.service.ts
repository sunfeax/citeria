import { inject, Service } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SNACKBAR_CONFIG } from '../../core/config/snackbar.config';
import { AppError } from '../models/app-error';

type Snackbar = 'success' | 'error' | 'info' | 'warning';

@Service()
export class SnackbarService {
  /** INJECTORS */
  private readonly snackBarService = inject(MatSnackBar);

  /** ACTIONS */
  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  requestError(err: unknown, fallback: string): void {
    if (!(err instanceof AppError)) {
      this.error(fallback);
    } else if (!err.globalMessage) {
      this.error(Object.values(err.fields)[0] ?? err.detail ?? fallback);
    }
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  private show(message: string, type: Snackbar): void {
    const panelClass = ['app-snack-bar', `app-snack-bar--${type}`];
    const config = { ...SNACKBAR_CONFIG, panelClass };
    this.snackBarService.open(message, 'Dismiss', config);
  }
}
