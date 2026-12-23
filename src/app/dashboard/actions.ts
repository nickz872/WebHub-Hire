"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { bootstrapProfile } from "@/lib/auth";
import { parseIntent, roleDashboard } from "@/lib/auth-routes";

export async function chooseRole(formData: FormData) {
  const role = parseIntent(formData.get("role"));
  const name = formData.get("full_name");
  const fullName = typeof name === "string" ? name.trim().slice(0, 200) || null : null;
  if (!role) redirect("/dashboard?error=role");
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  let profile;
  try {
    profile = await bootstrapProfile(supabase, user, role, fullName);
  } catch {
    redirect("/dashboard?error=profile");
  }
  redirect(profile.status === "suspended" ? "/dashboard" : roleDashboard(profile.role));
}
