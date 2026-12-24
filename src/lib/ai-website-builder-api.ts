import { ApiError, api } from "../api.js";

export const WEBSITE_GENERATION_CREDIT_COST = 10;

export type AICreditWallet = {
  monthly_credits_balance: number;
  purchased_credits_balance: number;
  total_available_credits: number;
  monthly_credit_allowance: number;
};

export type AIWebsiteSession = {
  id: number;
  business_id: number;
};

export type AIWebsiteGeneration = {
  success: true;
  session_id: number;
  business_id: number;
  generation_status: "completed";
  generated_content: Record<string, unknown>;
};

export type AIWebsiteGenerationEvent = {
  id: number;
  event_type: string;
  payload: Record<string, unknown> | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCreditCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function readAICreditWallet(value: unknown): AICreditWallet {
  if (
    !isRecord(value) ||
    !readCreditCount(value.monthly_credits_balance) ||
    !readCreditCount(value.purchased_credits_balance) ||
    !readCreditCount(value.total_available_credits) ||
    !readCreditCount(value.monthly_credit_allowance) ||
    value.total_available_credits !== value.monthly_credits_balance + value.purchased_credits_balance
  ) {
    throw new Error("The AI credit wallet response was incomplete or invalid.");
  }
  return {
    monthly_credits_balance: value.monthly_credits_balance,
    purchased_credits_balance: value.purchased_credits_balance,
    total_available_credits: value.total_available_credits,
    monthly_credit_allowance: value.monthly_credit_allowance,
  };
}

export async function fetchAICreditWallet(): Promise<AICreditWallet> {
  return readAICreditWallet(await api.get("/ai-credits/wallet"));
}

export async function createAIWebsiteSession(businessId: number): Promise<AIWebsiteSession> {
  const value: unknown = await api.post("/ai/website-builder/sessions", { business_id: businessId });
  if (
    !isRecord(value) ||
    !Number.isSafeInteger(value.id) ||
    typeof value.id !== "number" ||
    value.id < 1 ||
    value.business_id !== businessId
  ) {
    throw new Error("The AI website session response was incomplete or invalid.");
  }
  return { id: value.id, business_id: value.business_id };
}

export async function generateAIWebsite(
  session: AIWebsiteSession,
  idempotencyKey: string,
): Promise<AIWebsiteGeneration> {
  const value: unknown = await api.post(
    `/ai/website-builder/sessions/${session.id}/generate`,
    undefined,
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  if (
    !isRecord(value) ||
    value.success !== true ||
    value.business_id !== session.business_id ||
    value.session_id !== session.id ||
    value.generation_status !== "completed" ||
    !isRecord(value.generated_content)
  ) {
    throw new Error("The website generation response was incomplete or invalid.");
  }
  return {
    success: true,
    session_id: session.id,
    business_id: session.business_id,
    generation_status: "completed",
    generated_content: value.generated_content,
  };
}

export function createGenerationIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function getAIWebsiteWebSocketUrl(sessionId: number): string {
  return api.getWebSocketUrl(`/ai/website-builder/sessions/${sessionId}/ws`);
}

export function readAIWebsiteGenerationEvents(value: unknown): AIWebsiteGenerationEvent[] {
  if (!Array.isArray(value)) {
    throw new Error("The AI website event response was incomplete or invalid.");
  }
  return value.map((event) => {
    if (
      !isRecord(event) ||
      !Number.isSafeInteger(event.id) ||
      typeof event.id !== "number" ||
      event.id < 1 ||
      typeof event.event_type !== "string" ||
      (event.payload !== null && event.payload !== undefined && !isRecord(event.payload))
    ) {
      throw new Error("The AI website event response was incomplete or invalid.");
    }
    return {
      id: event.id,
      event_type: event.event_type,
      payload: isRecord(event.payload) ? event.payload : null,
    };
  });
}

export function readAIWebsiteGenerationError(error: unknown): {
  message: string;
  code: string | null;
  creditsRefunded: boolean;
} {
  const details = error instanceof ApiError ? error.details : null;
  const detail = isRecord(details) ? details : null;
  const code = detail && typeof detail.code === "string" ? detail.code : null;
  if (detail && code === "INSUFFICIENT_CREDITS") {
    const required = readCreditCount(detail.required_credits) ? detail.required_credits : WEBSITE_GENERATION_CREDIT_COST;
    const available = readCreditCount(detail.available_credits) ? detail.available_credits : null;
    return {
      message: available === null
        ? `Not enough AI credits. This generation requires ${required} credits.`
        : `Not enough AI credits. This generation requires ${required}; ${available} are available.`,
      code,
      creditsRefunded: false,
    };
  }
  return {
    message:
      detail && typeof detail.message === "string"
        ? detail.message
        : error instanceof Error
          ? error.message
          : "Website generation failed.",
    code,
    creditsRefunded: detail?.credits_refunded === true,
  };
}
