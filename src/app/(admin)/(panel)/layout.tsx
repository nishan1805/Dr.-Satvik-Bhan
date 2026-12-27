import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { LOGIN_PATH } from "@/constants/paths";
import { ProfileMenu } from "@/features/auth/components/profile-menu";
import { AttentionBell } from "@/features/dashboard/components/attention";
import { AdminShell } from "@/features/navigation/admin-shell";
import { readOnlyCookies } from "@/lib/session-cookies";
import { findSessionAdmin } from "@/modules/auth/auth.service";

/** Signed-in shell. Checks the admin again here, in addition to the proxy. */
export default async function PanelLayout({ children }: Readonly<{ children: ReactNode }>) {
  const admin = await findSessionAdmin(await readOnlyCookies());
  if (!admin) redirect(LOGIN_PATH);
  const account = (
    <div className="flex items-center gap-3">
      <AttentionBell />
      <ProfileMenu admin={admin} />
    </div>
  );
  return <AdminShell account={account}>{children}</AdminShell>;
}
