import Link from "next/link";
import type { Profile } from "@/lib/supabase/types";

export function SignOutButton() {
  return <form method="post" action="/auth/signout"><button type="submit" className="button back">Sign Out</button></form>;
}

export function BareDashboard({ title, email, profile, isAdmin = false }: { title: string; email: string; profile: Profile | null; isAdmin?: boolean }) {
  return (
    <section className="view placeholder">
      <p className="eyebrow">WebHub Hire</p>
      <h1>{title}</h1>
      <dl>
        <dt>Email</dt><dd>{email}</dd>
        <dt>Role</dt><dd>{profile?.role ?? "admin (email gate)"}</dd>
        <dt>Onboarding completed</dt><dd>{String(profile?.onboarding_completed ?? false)}</dd>
      </dl>
      {isAdmin && <Link className="button back" href="/dashboard/admin">Admin dashboard</Link>}
      <SignOutButton />
    </section>
  );
}
