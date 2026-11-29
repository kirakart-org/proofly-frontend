export class ApiError extends Error {
  status: number;
  details: unknown;
}

export function setAccessToken(token: string | null): void;
export function setSessionExpiredHandler(handler: () => void): void;
export function refreshAccessToken(): Promise<string>;

type RequestOptions = Omit<RequestInit, "body" | "method">;

type ApiClient = {
  get(path: string, options?: RequestOptions): Promise<unknown>;
  post(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  put(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  patch(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  delete(path: string, options?: RequestOptions): Promise<unknown>;
  refreshAccessToken(): Promise<string>;
  setAccessToken(token: string | null): void;
  setSessionExpiredHandler(handler: () => void): void;
};

export const api: ApiClient;
export default api;
