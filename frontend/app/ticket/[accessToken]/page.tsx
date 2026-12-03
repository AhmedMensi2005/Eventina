import { Suspense } from "react";
import TicketClient from "@/features/ticket/TicketClient";
import { TicketLoading } from "@/features/ticket/TicketState";

type TicketPageProps = { params: Promise<{ accessToken: string }> };

async function TicketContent({ params }: TicketPageProps) {
  const { accessToken } = await params;
  return <TicketClient accessToken={accessToken} />;
}
//suspense twarik 7aja madem l page tloadi
export default function TicketPage(props: TicketPageProps) {
  return (
    <Suspense fallback={<TicketLoading />}>
      <TicketContent {...props} />
    </Suspense>
  );
}
