import type { PublicRole, Role } from "./supabase/types";

export function parseIntent(value: unknown): PublicRole | null {
  return value === "job_seeker" || value === "employer" ? value : null;
}

export function roleDashboard(role: Role): string {
  return role === "admin" ? "/dashboard/admin" : role === "employer" ? "/dashboard/employer" : "/dashboard/seeker";
}

/** Only known same-origin routes are valid post-login destinations. */
export function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\x00-\x20\x7f]/.test(value)) return "/dashboard";
  try {
    const target = new URL(value, "https://webhub-hire.invalid");
    const allowed = ["/", "/find-work", "/hire-talent", "/dashboard", "/dashboard/seeker", "/dashboard/employer", "/dashboard/admin"];
    if (target.origin !== "https://webhub-hire.invalid" || !allowed.includes(target.pathname) || target.search || target.hash) return "/dashboard";
    return target.pathname;
  } catch {
    return "/dashboard";
  }
}
