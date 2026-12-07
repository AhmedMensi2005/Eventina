
export const instant = false;

import { redirect, notFound } from "next/navigation";

interface EventPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EventPage({
  params,
}: EventPageProps) {
  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    notFound();
  }

  redirect(`/admin/events/${eventId}/contexte`);
}
