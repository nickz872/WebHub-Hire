import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { roleDashboard } from "@/lib/auth-routes";
import { SignOutButton } from "@/components/BareDashboard";
import { chooseRole } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { user, profile, isAdmin } = await requireAuth();
  const params = await searchParams;
  if (profile?.status === "suspended") {
    return <section className="view placeholder"><h1>Account suspended.</h1><p>Your account is currently unavailable.</p><SignOutButton /></section>;
  }
  if (profile) redirect(roleDashboard(profile.role));
  return (
    <section className="view placeholder">
      <p className="eyebrow">WebHub Hire</p>
      <h1>Choose your role.</h1>
      <p>Signed in as {user.email}</p>
      {params.error && <p role="alert">Your role could not be saved. Please try again.</p>}
      <form action={chooseRole} className="flex flex-col gap-3 items-start">
        <fieldset className="border border-slate-300 rounded-md p-3">
          <legend>Choose a role</legend>
          <label className="block"><input type="radio" name="role" value="job_seeker" required /> Job Seeker</label>
          <label className="block"><input type="radio" name="role" value="employer" required /> Employer</label>
        </fieldset>
        <label htmlFor="full_name">Full name (optional)</label>
        <input className="border border-slate-300 rounded-md p-3 w-full max-w-sm" id="full_name" name="full_name" maxLength={200} autoComplete="name" />
        <button type="submit" className="button back">Continue</button>
      </form>
      {isAdmin && <Link className="button back" href="/dashboard/admin">Admin dashboard</Link>}
      <SignOutButton />
    </section>
  );
}
