import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { toAppError } from '../../shared/models/app-error';
import { SnackbarService } from '../../shared/services/snackbar.service';
import { SKIP_ERROR_TOAST } from '../config/http-context';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackbarService = inject(SnackbarService);

  return next(req).pipe(
    catchError((response: HttpErrorResponse) => {
      const error = toAppError(response);
      const isAction = req.method !== 'GET' && !req.context.get(SKIP_ERROR_TOAST);

      if (isAction && error.globalMessage) {
        snackbarService.error(error.globalMessage);
      }
      return throwError(() => error);
    }),
  );
};
