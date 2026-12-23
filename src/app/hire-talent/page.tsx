import type { Metadata } from "next";
import Link from "next/link";
import { getAuthContext } from "@/lib/auth";
import { TransitionLink } from "@/components/UniverseTransition";

export const metadata: Metadata = { title: "WebHub Hire — Hire talent" };

export const dynamic = "force-dynamic";

export default async function HireTalentPage() {
  const { user } = await getAuthContext();
  return (
    <section id="hire-talent" className="view placeholder">
      <p className="eyebrow">WebHub Hire</p>
      <h1>Hire talent.</h1>
      <p>Sign in to access the employer dashboard.</p>
      <Link className="button back" href={user ? "/dashboard" : "/login?intent=employer"}>{user ? "Go to dashboard" : "Sign in with magic link"}</Link>
      <TransitionLink className="button back" href="/">← Back to home</TransitionLink>
    </section>
  );
}
