import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_MESSAGES } from "@/messages";
import { fontVariables } from "./fonts/poppins";
import "./globals.css";

/** Default metadata; the admin layout overrides it with noindex. */
export const metadata: Metadata = {
  title: { default: SITE_MESSAGES.name, template: `%s | ${SITE_MESSAGES.name}` },
  description: SITE_MESSAGES.description,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
