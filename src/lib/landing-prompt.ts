const LANDING_PROMPT_KEY = "prooflynk:landing-prompt";
const MAX_PROMPT_LENGTH = 1200;

let restoredLandingPrompt: string | null = null;

function canUseSessionStorage() {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

export function saveLandingPrompt(prompt: string) {
  restoredLandingPrompt = null;
  if (!canUseSessionStorage()) return;
  const value = prompt.trim().slice(0, MAX_PROMPT_LENGTH);
  if (!value) {
    window.sessionStorage.removeItem(LANDING_PROMPT_KEY);
    return;
  }
  window.sessionStorage.setItem(LANDING_PROMPT_KEY, value);
}

export function readLandingPrompt() {
  if (!canUseSessionStorage()) return "";
  return window.sessionStorage.getItem(LANDING_PROMPT_KEY)?.trim() ?? "";
}

export function consumeLandingPrompt() {
  if (restoredLandingPrompt !== null) return restoredLandingPrompt;
  const value = readLandingPrompt();
  restoredLandingPrompt = value;
  if (canUseSessionStorage()) window.sessionStorage.removeItem(LANDING_PROMPT_KEY);
  return value;
}
