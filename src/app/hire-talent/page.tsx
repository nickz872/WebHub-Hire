import type { Metadata } from "next";
import { TransitionLink } from "@/components/UniverseTransition";

export const metadata: Metadata = { title: "WebHub Hire — Hire talent" };

export default function HireTalentPage() {
  return (
    <section id="hire-talent" className="view placeholder">
      <p className="eyebrow">Coming soon</p>
      <h1>Hire talent.</h1>
      <p>The employer experience is not available yet.</p>
      <TransitionLink className="button back" href="/">← Back to home</TransitionLink>
    </section>
  );
}
