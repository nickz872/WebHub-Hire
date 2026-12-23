import "server-only";
import { redirect } from "next/navigation";
import { getAdminEmail } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile, PublicRole } from "@/lib/supabase/types";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { roleDashboard } from "@/lib/auth-routes";

export function isAdminEmail(email?: string | null): boolean {
  const configured = getAdminEmail();
  return !!configured && email?.trim().toLowerCase() === configured;
}

export type AuthContext = {
  configured: boolean;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
};

export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createClient();
  if (!supabase) return { configured: false, user: null, profile: null, isAdmin: false };
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { configured: true, user: null, profile: null, isAdmin: false };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error("Profile unavailable. Check the WebHub Hire database migration.");
  const isAdmin = profile?.status !== "suspended" && (profile?.role === "admin" || (!!user.email_confirmed_at && isAdminEmail(user.email)));
  return { configured: true, user, profile, isAdmin };
}

/** Idempotent create-only bootstrap as the signed-in user, under RLS. */
export async function bootstrapProfile(
  supabase: SupabaseClient<Database>,
  user: User,
  role: PublicRole,
  fullName?: string | null,
): Promise<Profile> {
  const existing = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (existing.error) throw new Error("Profile unavailable.");
  if (existing.data) return existing.data;
  if (!user.email) throw new Error("An email identity is required.");
  const result = await supabase.from("profiles").insert({
    id: user.id,
    email: user.email,
    role,
    full_name: fullName ?? null,
  }).select("*").single();
  if (result.data && !result.error) return result.data;
  if (result.error?.code === "23505") {
    const retry = await supabase.from("profiles").select("*").eq("id", user.id).single();
    if (retry.data && !retry.error) return retry.data;
  }
  throw new Error("Profile could not be created.");
}

export async function requireAuth() {
  const context = await getAuthContext();
  if (!context.user) redirect("/login");
  return { ...context, user: context.user };
}

export async function requireRole(role: PublicRole) {
  const context = await requireAuth();
  if (!context.profile || context.profile.status === "suspended") redirect("/dashboard");
  if (context.profile.role !== role) redirect(roleDashboard(context.profile.role));
  return { ...context, profile: context.profile };
}
