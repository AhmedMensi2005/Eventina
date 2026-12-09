import type { PlanningItem } from "@/features/event_management/planning/Planning";

// Groups activities under their starting day, in time order. No React and no styling here.
// Backend times are already Tunisian local time: format them without converting.
export type ScheduleDay = { day: string; label: string; items: PlanningItem[] };

const LABEL = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

export function groupByDay(items: PlanningItem[]): ScheduleDay[] {
  const sorted = [...items].sort((first, second) => first.startsAt.localeCompare(second.startsAt));
  const days: ScheduleDay[] = [];

  for (const item of sorted) {
    const day = item.startsAt.slice(0, 10);
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(item);
    else days.push({ day, label: LABEL.format(new Date(`${day}T12:00:00`)), items: [item] });
  }
  return days;
}
