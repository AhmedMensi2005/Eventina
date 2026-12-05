import type { Attendance } from "@/types/check-in";

export function displayCheckInTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : "Unavailable";
}

export function usedTicketMessage(attendance: Attendance | null) {
  return attendance ? `This ticket was already used on ${displayCheckInTime(attendance.checkedInAt)}.` : "This ticket has already been used.";
}

// A ref-backed lock closes the gap before React applies disabled state.
export function createSubmissionGuard() {
  let busy = false;
  return {
    async run(action: () => Promise<void>) {
      if (busy) return;
      busy = true;
      try { await action(); } finally { busy = false; }
    },
  };
}
