import type { Metadata } from "next";
import { BareLoginForm } from "@/components/BareLoginForm";
import { TransitionLink } from "@/components/UniverseTransition";
import { parseIntent } from "@/lib/auth-routes";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "WebHub Hire — Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ intent?: string; error?: string }> }) {
  const params = await searchParams;
  const intent = parseIntent(params.intent);
  return (
    <section className="view placeholder">
      <p className="eyebrow">WebHub Hire</p>
      <h1>Sign in.</h1>
      <p>{intent === "job_seeker" ? "Sign in to find work." : intent === "employer" ? "Sign in to hire talent." : "Sign in with a magic link."}</p>
      {params.error === "callback" && <p role="alert">This sign-in link is invalid or expired. Request a new link.</p>}
      <BareLoginForm configured={getSupabaseConfig() !== null} intent={intent} />
      <TransitionLink className="button back" href="/">← Back to home</TransitionLink>
    </section>
  );
}
