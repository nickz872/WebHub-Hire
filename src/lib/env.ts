import "server-only";

export type MissingEnvByFeature = {
  supabase: string[];
  ai: string[];
  stripe: string[];
};

const supabase = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;
const stripe = [
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "STRIPE_SEEKER_PRICE_ID",
] as const;

/** Inspect presence only: return names, never configured values. No clients are initialized. */
export function getMissingEnvByFeature(): MissingEnvByFeature {
  const missing = (names: readonly string[]): string[] =>
    names.filter((name) => !process.env[name]?.trim());
  const provider = process.env.AI_PROVIDER?.trim();
  const ai =
    provider === "openai"
      ? missing(["OPENAI_API_KEY"])
      : provider === "anthropic"
        ? missing(["ANTHROPIC_API_KEY"])
        : ["AI_PROVIDER", ...missing(["OPENAI_API_KEY", "ANTHROPIC_API_KEY"])];
  return { supabase: missing(supabase), ai, stripe: missing(stripe) };
}

/** Optional server-only setting; it is never added to public health output. */
export function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
}
