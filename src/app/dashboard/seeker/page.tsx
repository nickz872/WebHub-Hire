import { requireRole } from "@/lib/auth";
import { BareDashboard } from "@/components/BareDashboard";

export const dynamic = "force-dynamic";

export default async function SeekerDashboardPage() {
  const { user, profile, isAdmin } = await requireRole("job_seeker");
  return <BareDashboard title="Job Seeker dashboard." email={user.email ?? profile.email} profile={profile} isAdmin={isAdmin} />;
}
