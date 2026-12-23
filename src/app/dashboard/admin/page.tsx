import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { BareDashboard } from "@/components/BareDashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { user, profile, isAdmin } = await requireAuth();
  if (!isAdmin) redirect("/dashboard");
  return <BareDashboard title="Admin dashboard." email={user.email ?? profile?.email ?? ""} profile={profile} />;
}
