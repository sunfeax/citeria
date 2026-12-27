import {
  EmailValidationError,
  FieldTree,
  MaxLengthValidationError,
  MaxValidationError,
  MinLengthValidationError,
  MinValidationError,
  PatternValidationError,
  RequiredValidationError,
  ValidationError,
} from '@angular/forms/signals';

import { AppError } from '../models/app-error';
import { SnackbarService } from '../services/snackbar.service';

const SERVER_ERROR_KIND = 'server';

export function getFieldError(field: { errors(): readonly ValidationError[] }): string {
  const error = field.errors()[0];

  if (error instanceof RequiredValidationError) return 'Field is required';
  if (error instanceof MinLengthValidationError)
    return `Must be at least ${error.minLength} characters`;
  if (error instanceof MaxLengthValidationError)
    return `Must be at most ${error.maxLength} characters`;
  if (error instanceof MinValidationError) return `Must be at least ${error.min}`;
  if (error instanceof MaxValidationError) return `Must be at most ${error.max}`;
  if (error instanceof EmailValidationError) return 'Invalid email address';
  if (error instanceof PatternValidationError) return 'Invalid format';
  return error?.message ?? '';
}

export function handleSubmitError<T>(
  form: FieldTree<T>,
  err: unknown,
  fallback: string,
  snackbarService: SnackbarService,
): ValidationError.WithOptionalFieldTree[] | undefined {
  const errors = err instanceof AppError ? err.fields : {};
  const fields = form as unknown as Record<string, FieldTree<unknown> | undefined>;

  const fieldErrors = Object.entries(errors).flatMap(([name, message]) => {
    const fieldTree = fields[name];
    return fieldTree ? [{ kind: SERVER_ERROR_KIND, message, fieldTree }] : [];
  });
  if (fieldErrors.length) {
    return fieldErrors;
  }

  snackbarService.requestError(err, fallback);
  return undefined;
}
