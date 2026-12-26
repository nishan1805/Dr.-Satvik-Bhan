import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LOGIN_PATH } from "@/constants/paths";
import { AUTH_MESSAGES, BRAND_MESSAGES } from "@/messages";

/** The centred card shared by every signed-out screen. */
export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-[448px] flex-col items-center gap-[18px] rounded-card border border-line bg-white p-5 sm:p-8">
      <div className="flex min-h-[60px] items-center justify-center gap-3">
        <Image src="/assets/brand/logo.svg" alt="" width={36} height={36} />
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-semibold text-ink">{BRAND_MESSAGES.name}</p>
          <p className="text-xs text-muted">{BRAND_MESSAGES.tagline}</p>
        </div>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="text-sm text-muted">{intro}</p>
      </div>
      {children}
      <hr className="w-full border-line" />
      <p className="flex min-h-7 items-center gap-1.5 text-xs text-muted">
        <Image src="/assets/icons/lock.svg" alt="" width={14} height={15} />
        {AUTH_MESSAGES.staffOnly}
      </p>
    </div>
  );
}

/** Text link under the main action of an auth card. */
export function BackToSignIn() {
  return (
    <Link
      href={LOGIN_PATH}
      className="flex min-h-11 items-center text-xs font-medium text-brand-500"
    >
      {AUTH_MESSAGES.backToSignIn}
    </Link>
  );
}
