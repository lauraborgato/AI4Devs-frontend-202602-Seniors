const DEFAULT_API_BASE_URL = 'http://localhost:3010';
const NO_CONTENT_STATUS = 204;
const NOT_FOUND_STATUS = 404;

export const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ?? DEFAULT_API_BASE_URL;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`API request failed with status ${status}`);
    this.name = 'ApiError';
  }
}

export function isNotFoundError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === NOT_FOUND_STATUS;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await readBodySafely(response));
  }

  if (response.status === NO_CONTENT_STATUS) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function readBodySafely(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}
