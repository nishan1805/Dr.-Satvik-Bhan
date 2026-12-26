const TONES = {
  error: { box: "bg-danger-soft", title: "text-danger-strong" },
  warning: { box: "bg-warning-soft", title: "text-warning-strong" },
} as const;

/** Inline message above a form. */
export function Alert({
  tone,
  title,
  body,
}: {
  tone: keyof typeof TONES;
  title: string;
  body: string;
}) {
  return (
    <div role="alert" className={`flex w-full flex-col gap-1 rounded-lg p-3 ${TONES[tone].box}`}>
      <p className={`text-sm font-semibold ${TONES[tone].title}`}>{title}</p>
      <p className="text-xs text-text">{body}</p>
    </div>
  );
}
