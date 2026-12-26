"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { DropdownMenu } from "@/components";
import { ADMIN_ROLE_LABELS } from "@/constants/enum";
import { WHITESPACE_RUN } from "@/constants/regex";
import { AUTH_MESSAGES } from "@/messages";
import type { SessionAdmin } from "@/schemas";
import { ChangePasswordDialog } from "./change-password-dialog";
import { LogoutDialog } from "./logout-dialog";

const ITEM =
  "flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left text-[13px] outline-none hover:bg-hover focus-visible:bg-hover sm:min-h-9";

const initials = (name: string) =>
  name
    .split(WHITESPACE_RUN)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

function Identity({ admin }: { admin: SessionAdmin }) {
  return (
    <div className="flex flex-col items-start gap-0.5 border-b border-line-soft px-2.5 pb-2.5 pt-2">
      <p className="text-[13px] font-semibold text-text">{admin.fullName}</p>
      <p className="max-w-full truncate text-[11px] text-subtle">{admin.email}</p>
      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-500">
        {ADMIN_ROLE_LABELS[admin.role]}
      </span>
    </div>
  );
}

function Trigger({ admin }: { admin: SessionAdmin }) {
  return (
    <>
      <span className="flex size-9 items-center justify-center rounded-full border border-line-soft bg-brand-50 text-xs font-semibold text-brand-700">
        {initials(admin.fullName)}
      </span>
      <span className="hidden flex-col text-left sm:flex">
        <span className="text-[13px] font-semibold text-text">{admin.fullName}</span>
        <span className="text-[11px] text-subtle">{ADMIN_ROLE_LABELS[admin.role]}</span>
      </span>
      <Image src="/assets/icons/chevron-down.svg" alt="" width={11} height={6} />
    </>
  );
}

/** Top bar account menu: change password, view website, log out. */
export function ProfileMenu({ admin }: { admin: SessionAdmin }) {
  const [isChanging, setIsChanging] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  return (
    <>
      <DropdownMenu
        label={AUTH_MESSAGES.accountMenu}
        trigger={<Trigger admin={admin} />}
        header={<Identity admin={admin} />}
      >
        {(close) => (
          <div className="flex flex-col pt-1.5">
            <button
              type="button"
              role="menuitem"
              className={ITEM}
              onClick={() => {
                close();
                setIsChanging(true);
              }}
            >
              <Image src="/assets/icons/menu-lock.svg" alt="" width={15} height={15} />
              {AUTH_MESSAGES.changeTitle}
            </button>
            <Link href="/" target="_blank" role="menuitem" className={ITEM} onClick={close}>
              <Image src="/assets/icons/external-link.svg" alt="" width={15} height={15} />
              {AUTH_MESSAGES.viewWebsite}
              <Image src="/assets/icons/arrow-up-right.svg" alt="" width={13} height={13} />
            </Link>
            <hr className="my-1 border-line-soft" />
            <button
              type="button"
              role="menuitem"
              className={`${ITEM} text-danger`}
              onClick={() => {
                close();
                setIsLoggingOut(true);
              }}
            >
              <Image src="/assets/icons/log-out.svg" alt="" width={15} height={15} />
              {AUTH_MESSAGES.logOut}
            </button>
          </div>
        )}
      </DropdownMenu>
      {isLoggingOut && <LogoutDialog onClose={() => setIsLoggingOut(false)} />}
      {isChanging && (
        <ChangePasswordDialog
          roleLabel={ADMIN_ROLE_LABELS[admin.role]}
          onClose={() => setIsChanging(false)}
        />
      )}
    </>
  );
}
