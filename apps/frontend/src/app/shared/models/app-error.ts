import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ApiErrorCode } from './api-error';

export type AppErrorKind =
  | 'network'
  | 'server'
  | 'forbidden'
  | 'unauthorized'
  | 'request';

const NETWORK_MESSAGE = 'No connection to the server. Check your internet and try again.';
const SERVER_MESSAGE = 'Something went wrong on our side. Please try again later.';
const FORBIDDEN_MESSAGE = "You don't have permission to do this.";

export class AppError extends Error {
  // STATE
  override readonly name = 'AppError';

  constructor(
    readonly kind: AppErrorKind,
    readonly status: number,
    readonly code: ApiErrorCode | null,
    readonly detail: string | null,
    readonly fields: Readonly<Record<string, string>>,
  ) {
    super(detail ?? `Request failed with status ${status}`);
  }

  // COMPUTED
  get globalMessage(): string | null {
    switch (this.kind) {
      case 'network':
        return NETWORK_MESSAGE;
      case 'server':
        return this.code === 'FEATURE_UNAVAILABLE' && this.detail
          ? this.detail
          : SERVER_MESSAGE;
      case 'forbidden':
        return FORBIDDEN_MESSAGE;
      default:
        return null;
    }
  }
}

export function toAppError(response: HttpErrorResponse): AppError {
  const body: Partial<ApiError> = isApiError(response.error) ? response.error : {};
  return new AppError(
    errorKind(response.status),
    response.status,
    body.code ?? null,
    body.detail ?? null,
    body.errors ?? {},
  );
}

function errorKind(status: number): AppErrorKind {
  if (status === 0) return 'network';
  if (status >= 500) return 'server';
  if (status === 403) return 'forbidden';
  if (status === 401) return 'unauthorized';
  return 'request';
}

function isApiError(body: unknown): body is Partial<ApiError> {
  return typeof body === 'object' && body !== null && 'detail' in body;
}
