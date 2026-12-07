
"use client";

import Planning, {
  type PlanningItem,
} from "@/features/event_management/planning/Planning";

interface ParticipantPlanningProps {
  items: PlanningItem[];
  eventStartsAt?: string;
  eventEndsAt?: string;
}

export default function ParticipantPlanning({
  items,
  eventStartsAt,
  eventEndsAt,
}: ParticipantPlanningProps) {
  return (
    <Planning
      items={items}
      eventStartsAt={eventStartsAt}
      eventEndsAt={eventEndsAt}
    />
  );
}
