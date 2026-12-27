import { StatCard } from "@/components";
import { DASHBOARD_MESSAGES } from "@/messages";
import type { Summary } from "@/modules/dashboard/dashboard.service";

const TEXT = DASHBOARD_MESSAGES.cards;

/** "↑ +4 vs yesterday" in green, "↓ -2" in red. */
function Change({ value, unit = "", than }: { value: number; unit?: string; than: string }) {
  const look = value > 0 ? "text-success" : value < 0 ? "text-danger" : "text-subtle";
  const sign = value > 0 ? "↑ +" : value < 0 ? "↓ " : "";
  return (
    <>
      <span className={`font-medium ${look}`}>
        {sign}
        {value}
        {unit}
      </span>{" "}
      {than}
    </>
  );
}

function weekNote({ week, lastWeek }: Summary) {
  // There is no percentage over a week that had none.
  if (!lastWeek) return week ? "" : TEXT.noneWeek;
  const percent = Math.round(((week - lastWeek) / lastWeek) * 100);
  return <Change value={percent} unit="%" than={TEXT.vsWeek} />;
}

/** The four headline numbers. */
export function SummaryCards({ summary }: { summary: Summary }) {
  const { today, yesterday, week, batches, contact } = summary;
  const todayNote =
    today || yesterday ? (
      <Change value={today - yesterday} than={TEXT.vsYesterday} />
    ) : (
      TEXT.noneToday
    );
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard icon="user-plus" tone="blue" label={TEXT.today} value={today} note={todayNote} />
      <StatCard icon="chart" tone="brand" label={TEXT.week} value={week} note={weekNote(summary)} />
      <StatCard
        icon="nav-batches"
        tone="green"
        label={TEXT.batches}
        value={batches.open + batches.upcoming}
        note={TEXT.batchesNote(batches.open, batches.upcoming)}
      />
      <StatCard
        icon="nav-leads"
        tone="amber"
        label={TEXT.contact}
        value={contact.fresh + contact.followUp}
        note={TEXT.contactNote(contact.fresh, contact.followUp)}
      />
    </div>
  );
}
