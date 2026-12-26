/** Grey placeholder shown while something loads. Give it its size with `className`. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`block animate-pulse rounded-md bg-line-soft/70 motion-reduce:animate-none ${className}`}
    />
  );
}
