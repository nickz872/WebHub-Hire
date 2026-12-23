"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PublicRole } from "@/lib/supabase/types";

export function BareLoginForm({ intent, configured }: { intent: PublicRole | null; configured: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    const supabase = createClient();
    if (!supabase || !email) { setState("error"); return; }
    setState("sending");
    try {
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", "/dashboard");
      if (intent) callback.searchParams.set("intent", intent);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callback.toString(), shouldCreateUser: true },
      });
      setState(error ? "error" : "sent");
    } catch {
      setState("error");
    }
  }
  if (!configured) return <p role="status">Authentication is not configured yet. Please check back later.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 items-start">
      <label htmlFor="email">Email address</label>
      <input className="border border-slate-300 rounded-md p-3 w-full max-w-sm" id="email" name="email" type="email" autoComplete="email" required disabled={state === "sending"} />
      <button className="button back" disabled={state === "sending"} type="submit">{state === "sending" ? "Sending…" : "Send magic link"}</button>
      {state === "sent" && <p role="status">Check your email for your sign-in link. Open it in this browser.</p>}
      {state === "error" && <p role="alert">Unable to send the sign-in link. Please try again later.</p>}
    </form>
  );
}
