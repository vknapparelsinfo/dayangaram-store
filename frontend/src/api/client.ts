import type { ApiError } from '../types/domain';

export class ApiRequestError extends Error implements ApiError {
  code: string;
  fieldErrors?: Record<string, string>;
  requestId?: string;
  retryAfterSeconds?: number;
  status?: number;

  constructor(err: ApiError) {
    super(err.message);
    this.name = 'ApiRequestError';
    this.code = err.code;
    this.fieldErrors = err.fieldErrors;
    this.requestId = err.requestId;
    this.retryAfterSeconds = err.retryAfterSeconds;
    this.status = err.status;
  }
}

export function normalizeHttpError(status: number, body: Partial<ApiError> | null, retryHeader?: string | null): ApiRequestError {
  const retryAfterSeconds =
    body?.retryAfterSeconds ??
    (retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : undefined);

  if (status === 400 || status === 422) {
    return new ApiRequestError({
      code: body?.code ?? 'VALIDATION_ERROR',
      message: body?.message ?? 'Please check the highlighted fields.',
      fieldErrors: body?.fieldErrors,
      requestId: body?.requestId,
      status,
    });
  }
  if (status === 401) {
    return new ApiRequestError({
      code: body?.code ?? 'UNAUTHORIZED',
      message: body?.message ?? 'Your session expired. Please sign in again.',
      requestId: body?.requestId,
      status,
    });
  }
  if (status === 403) {
    return new ApiRequestError({
      code: body?.code ?? 'FORBIDDEN',
      message: body?.message ?? 'You do not have permission for this action.',
      requestId: body?.requestId,
      status,
    });
  }
  if (status === 404) {
    return new ApiRequestError({
      code: body?.code ?? 'NOT_FOUND',
      message: body?.message ?? 'We could not find a matching record.',
      requestId: body?.requestId,
      status,
    });
  }
  if (status === 409) {
    return new ApiRequestError({
      code: body?.code ?? 'CONFLICT',
      message: body?.message ?? 'Stock or quote changed. Please review your bag and try again.',
      requestId: body?.requestId,
      status,
    });
  }
  if (status === 429) {
    return new ApiRequestError({
      code: body?.code ?? 'RATE_LIMITED',
      message: body?.message ?? 'Too many requests. Please wait a moment before retrying.',
      retryAfterSeconds: retryAfterSeconds ?? 10,
      requestId: body?.requestId,
      status,
    });
  }
  return new ApiRequestError({
    code: body?.code ?? 'SERVER_ERROR',
    message: body?.message ?? 'Something went wrong on our end. Please try again.',
    requestId: body?.requestId,
    status,
  });
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

export async function httpJson<T>(
  origin: string,
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = init;
  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Content-Type') && rest.body && !(rest.body instanceof FormData)) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }
  const isCatalogRead =
    (rest.method ?? 'GET').toUpperCase() === 'GET' &&
    (path === '/public/settings' || path === '/public/stock') &&
    !mergedHeaders.has('Authorization') && !mergedHeaders.has('X-Order-Proof');
  const response = await fetch(`${origin}${path}`, {
    ...rest,
    headers: mergedHeaders,
    credentials: 'include',
    referrerPolicy: 'no-referrer',
    // Do not cache private responses or forward credentials across redirects.
    ...(!isCatalogRead && { cache: 'no-store' as const, redirect: 'error' as const }),
  });
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json().catch(() => null) : null;
  if (!response.ok) {
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }
    throw normalizeHttpError(response.status, payload, response.headers.get('Retry-After'));
  }
  return payload as T;
}
