import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Topbar } from "@/components";
import { LOGIN_PATH } from "@/constants/paths";
import { ProfileMenu } from "@/features/auth/components/profile-menu";
import { readOnlyCookies } from "@/lib/session-cookies";
import { findSessionAdmin } from "@/modules/auth/auth.service";

/** Signed-in shell. Checks the admin again here, in addition to the proxy. */
export default async function PanelLayout({ children }: Readonly<{ children: ReactNode }>) {
  const admin = await findSessionAdmin(await readOnlyCookies());
  if (!admin) redirect(LOGIN_PATH);
  return (
    <>
      <Topbar>
        <ProfileMenu admin={admin} />
      </Topbar>
      {children}
    </>
  );
}
