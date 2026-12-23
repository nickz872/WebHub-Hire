import { requireRole } from "@/lib/auth";
import { BareDashboard } from "@/components/BareDashboard";

export const dynamic = "force-dynamic";

export default async function EmployerDashboardPage() {
  const { user, profile, isAdmin } = await requireRole("employer");
  return <BareDashboard title="Employer dashboard." email={user.email ?? profile.email} profile={profile} isAdmin={isAdmin} />;
}
