import type { ApiEnvelope } from '../types/store';

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  const headers = new Headers(options.headers);
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
  });

  let parsed: ApiEnvelope<T>;
  try {
    parsed = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsed = {
      success: false,
      message: `Request failed with HTTP ${response.status}`,
      errors: [],
    };
  }

  if (!response.ok && parsed.success !== false) {
    return {
      success: false,
      message: parsed.message || `Request failed with HTTP ${response.status}`,
      errors: parsed.errors ?? [],
    };
  }

  return parsed;
}
