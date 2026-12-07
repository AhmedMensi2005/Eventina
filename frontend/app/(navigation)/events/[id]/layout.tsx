import type { ReactNode } from "react";

import ParticipantEventLayout from "./ParticipantEventLayout";

export default function EventDetailsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ParticipantEventLayout>
      {children}
    </ParticipantEventLayout>
  );
}
