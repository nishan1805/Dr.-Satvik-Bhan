import { unstable_rethrow } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Card, Skeleton } from "@/components";
import { DASHBOARD_MESSAGES } from "@/messages";

async function Loaded<Data>({
  title,
  load,
  children,
}: {
  title: string;
  load: Promise<Data>;
  children: (data: Data) => ReactNode;
}) {
  let data: Data;
  try {
    data = await load;
  } catch (error) {
    unstable_rethrow(error);
    console.error(error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error");
    return (
      <Card title={title}>
        <p role="alert" className="text-sm text-danger">
          {DASHBOARD_MESSAGES.widgetFailed}
        </p>
      </Card>
    );
  }
  return children(data);
}

/** One part of the dashboard: its own skeleton while it loads, its own error if it fails. */
export function Widget<Data>({
  height = "h-64",
  ...props
}: {
  title: string;
  load: Promise<Data>;
  height?: string;
  children: (data: Data) => ReactNode;
}) {
  return (
    <Suspense fallback={<Skeleton className={`w-full rounded-xl ${height}`} />}>
      <Loaded {...props} />
    </Suspense>
  );
}
