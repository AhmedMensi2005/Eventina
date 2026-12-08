export const instant = false;

import { Suspense } from "react";
import JoinForm from "@/features/event_management/joinforum/JoinForm";

interface JoinFormPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function JoinFormContent({ params }: JoinFormPageProps) {
  const { id } = await params;

  return <JoinForm eventId={Number(id)} canEdit />;
}

export default function JoinFormPage({ params }: JoinFormPageProps) {
  return (
    <Suspense fallback={<main>Loading join form...</main>}>
      <JoinFormContent params={params} />
    </Suspense>
  );
}