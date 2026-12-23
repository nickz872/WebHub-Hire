import type { Metadata } from "next";
import Link from "next/link";
import { getAuthContext } from "@/lib/auth";
import { TransitionLink } from "@/components/UniverseTransition";

export const metadata: Metadata = { title: "WebHub Hire — Find work" };

export const dynamic = "force-dynamic";

export default async function FindWorkPage() {
  const { user } = await getAuthContext();
  return (
    <section id="find-work" className="view placeholder">
      <p className="eyebrow">WebHub Hire</p>
      <h1>Find work.</h1>
      <p>Sign in to access the job seeker dashboard.</p>
      <Link className="button back" href={user ? "/dashboard" : "/login?intent=job_seeker"}>{user ? "Go to dashboard" : "Sign in with magic link"}</Link>
      <TransitionLink className="button back" href="/">← Back to home</TransitionLink>
    </section>
  );
}
