function normalizeApiBase(raw?: string): string {
  const cleaned = (raw || 'http://localhost:8000/api/v1').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
}

export const API_BASE_URL = normalizeApiBase(process.env.NEXT_PUBLIC_API_URL);

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const { timeoutMs = 45000, ...fetchOpts } = options;

  const headers = {
    'Content-Type': 'application/json',
    ...(fetchOpts.headers || {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOpts,
      headers,
      signal: fetchOpts.signal ?? controller.signal,
    });

    if (!response.ok) {
      let errorData: { detail?: string; message?: string };
      try {
        errorData = await response.json();
      } catch {
        errorData = { message: response.statusText };
      }
      throw new ApiError(
        response.status,
        errorData.detail || errorData.message || `API Error (${response.status})`,
        errorData
      );
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s contacting ${API_BASE_URL}. Ensure the backend server is running and reachable.`
      );
    }
    throw new Error(
      error instanceof Error
        ? `${error.message} (${API_BASE_URL})`
        : `Unknown network error contacting ${API_BASE_URL}`
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
