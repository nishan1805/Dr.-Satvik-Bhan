import type { Metadata } from "next";
import { ComingSoon } from "@/features/navigation/coming-soon";
import { NAV_MESSAGES } from "@/messages";

export const metadata: Metadata = { title: NAV_MESSAGES.videos };

export default function VideosPage() {
  return <ComingSoon title={NAV_MESSAGES.videos} />;
}
