import type { Metadata } from "next";
import { TransitionLink } from "@/components/UniverseTransition";

export const metadata: Metadata = { title: "WebHub Hire — Find work" };

export default function FindWorkPage() {
  return (
    <section id="find-work" className="view placeholder">
      <p className="eyebrow">Coming soon</p>
      <h1>Find work.</h1>
      <p>The job seeker experience is not available yet.</p>
      <TransitionLink className="button back" href="/">← Back to home</TransitionLink>
    </section>
  );
}
