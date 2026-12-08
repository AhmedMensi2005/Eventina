export const instant = false;

import { Suspense } from "react";

import JoinFormAdmin from "./JoinFormAdmin";

interface JoinFormPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function JoinFormContent({ params }: JoinFormPageProps) {
  const { id } = await params;

  return <JoinFormAdmin eventId={Number(id)} />;
}

export default function JoinFormPage({ params }: JoinFormPageProps) {
  return (
    <Suspense fallback={<main>Loading join form...</main>}>
      <JoinFormContent params={params} />
    </Suspense>
  );
}
