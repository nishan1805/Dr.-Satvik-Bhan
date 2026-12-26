/** An icon from `public/assets/icons`, tinted with the current text colour. */
export function Icon({ name, className = "size-4" }: { name: string; className?: string }) {
  const image = `url(/assets/icons/${name}.svg)`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] ${className}`}
      style={{ maskImage: image, WebkitMaskImage: image }}
    />
  );
}
