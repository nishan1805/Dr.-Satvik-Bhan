import type { Metadata } from "next";
import { ComingSoon } from "@/features/navigation/coming-soon";
import { NAV_MESSAGES } from "@/messages";

export const metadata: Metadata = { title: NAV_MESSAGES.banners };

export default function BannersPage() {
  return <ComingSoon title={NAV_MESSAGES.banners} />;
}
