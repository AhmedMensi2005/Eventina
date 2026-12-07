import { Suspense } from "react";
import { notFound } from "next/navigation";

import JoinForm from "@/features/event_management/joinforum/JoinForm";

interface JoinFormPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function JoinFormContent({ params }: JoinFormPageProps) {
  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    notFound();
  }

  return (
    <section>
      <JoinForm eventId={eventId} />
    </section>
  );
}

export default function JoinFormPage(props: JoinFormPageProps) {
  return (
    <Suspense fallback={<p>Chargement du formulaire...</p>}>
      <JoinFormContent {...props} />
    </Suspense>
  );
}
