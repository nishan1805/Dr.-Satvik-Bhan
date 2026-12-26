/** Heading of an admin page. */
export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold text-ink">{title}</h1>
      {intro && <p className="text-sm text-muted">{intro}</p>}
    </header>
  );
}
