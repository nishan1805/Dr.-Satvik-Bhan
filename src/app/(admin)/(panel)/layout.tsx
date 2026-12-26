import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { LOGIN_PATH } from "@/constants/paths";
import { ProfileMenu } from "@/features/auth/components/profile-menu";
import { AdminShell } from "@/features/navigation/admin-shell";
import { readOnlyCookies } from "@/lib/session-cookies";
import { findSessionAdmin } from "@/modules/auth/auth.service";

/** Signed-in shell. Checks the admin again here, in addition to the proxy. */
export default async function PanelLayout({ children }: Readonly<{ children: ReactNode }>) {
  const admin = await findSessionAdmin(await readOnlyCookies());
  if (!admin) redirect(LOGIN_PATH);
  return <AdminShell account={<ProfileMenu admin={admin} />}>{children}</AdminShell>;
}
