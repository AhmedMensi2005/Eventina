import { Suspense } from "react";

import InvitationAccept from "@/features/auth/invitation/InvitationAccept";

export default function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<p>Loading your invitation…</p>}>
      <InvitationContent params={params} />
    </Suspense>
  );
}

async function InvitationContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return <InvitationAccept token={token} />;
}
