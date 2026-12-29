export class ApiError extends Error {
  status: number;
  details: unknown;
}

export type PlanLimitReachedDetails = {
  code: "PLAN_LIMIT_REACHED" | "BUSINESS_LIMIT_REACHED";
  message: string;
  limit: number | null;
  current: number | null;
  upgrade_plan: string | null;
};

export function setAccessToken(token: string | null): void;
export function setSessionExpiredHandler(handler: () => void): void;
export function setPlanLimitReachedHandler(
  handler: (details: PlanLimitReachedDetails) => void,
): void;
export function refreshAccessToken(): Promise<string>;

type RequestOptions = Omit<RequestInit, "body" | "method">;

type ApiClient = {
  get(path: string, options?: RequestOptions): Promise<unknown>;
  post(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  put(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  patch(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
  delete(path: string, options?: RequestOptions): Promise<unknown>;
  refreshAccessToken(): Promise<string>;
  getAccessToken(): string | null;
  getWebSocketUrl(path: string): string;
  setAccessToken(token: string | null): void;
  setSessionExpiredHandler(handler: () => void): void;
  setPlanLimitReachedHandler(
    handler: (details: PlanLimitReachedDetails) => void,
  ): void;
};

export const api: ApiClient;
export default api;
