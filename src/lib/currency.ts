export const SUPPORTED_CURRENCIES = [
  { code: "INR", label: "Indian Rupee" },
  { code: "USD", label: "US Dollar" },
  { code: "AED", label: "UAE Dirham" },
  { code: "GBP", label: "British Pound" },
  { code: "EUR", label: "Euro" },
  { code: "SGD", label: "Singapore Dollar" },
  { code: "LKR", label: "Sri Lankan Rupee" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export const DEFAULT_CURRENCY: CurrencyCode = "INR";

const currencyLocales: Record<CurrencyCode, string> = {
  INR: "en-IN",
  USD: "en-US",
  AED: "en-AE",
  GBP: "en-GB",
  EUR: "en-IE",
  SGD: "en-SG",
  LKR: "en-LK",
};

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return (
    typeof value === "string" &&
    SUPPORTED_CURRENCIES.some((currency) => currency.code === value)
  );
}

export function normalizeCurrencyCode(value: unknown): CurrencyCode {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_CURRENCY;
  }
  if (!isCurrencyCode(value)) {
    throw new Error("The offering contains an unsupported currency code.");
  }
  return value;
}

export function formatCurrencyPrice(
  value: number | string | null | undefined,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  if (value === null || value === undefined) return "Contact for price";

  let amount: number;
  if (typeof value === "number") {
    amount = value;
  } else {
    const numericValue = value.trim().replace(/[^\d.-]/g, "");
    if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(numericValue)) {
      return value.trim() || "Contact for price";
    }
    amount = Number(numericValue);
  }
  if (!Number.isFinite(amount)) return String(value);

  return new Intl.NumberFormat(currencyLocales[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}
