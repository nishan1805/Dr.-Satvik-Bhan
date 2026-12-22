import { ADMIN_MESSAGES } from "@/messages";

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold">{ADMIN_MESSAGES.dashboardTitle}</h1>
    </main>
  );
}
