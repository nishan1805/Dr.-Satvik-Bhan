import Image from "next/image";
import { BRAND_MESSAGES, SITE_MESSAGES } from "@/messages";

/** Full-screen loader: the logo inside a turning ring. */
export default function Loading() {
  return (
    <main
      aria-busy="true"
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-canvas p-6"
    >
      <div className="relative flex size-28 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-brand-soft border-t-brand-500 motion-reduce:animate-none" />
        <span className="absolute inset-3 animate-ping rounded-full bg-brand-soft [animation-duration:1.6s] motion-reduce:hidden" />
        <Image
          src="/assets/brand/logo.svg"
          alt=""
          width={52}
          height={52}
          priority
          className="relative animate-breathe motion-reduce:animate-none"
        />
      </div>
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-lg font-semibold text-ink">{BRAND_MESSAGES.name}</p>
        <p className="text-xs text-subtle">{BRAND_MESSAGES.tagline}</p>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {["[animation-delay:-0.3s]", "[animation-delay:-0.15s]", ""].map((delay) => (
          <span
            key={delay}
            className={`size-2 animate-bounce rounded-full bg-brand-500 motion-reduce:animate-none ${delay}`}
          />
        ))}
      </div>
      <p role="status" className="sr-only">
        {SITE_MESSAGES.loading}
      </p>
    </main>
  );
}
