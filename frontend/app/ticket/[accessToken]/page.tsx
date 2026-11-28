import { Suspense } from "react";
import { connection } from "next/server";
import QRCode from "qrcode";
import { getTicket } from "@/services/ticket.service";
import TicketView from "@/features/ticket/TicketView";
import TicketState, { TicketLoading } from "@/features/ticket/TicketState";

type TicketPageProps = { params: Promise<{ accessToken: string }> };

async function TicketContent({ params }: TicketPageProps) {
  // Request-time rendering also applies to mocks; never prerender ticket details.
  await connection();
  const { accessToken } = await params;
  const result = await getTicket(accessToken);
  if (result.state !== "approved") return <TicketState state={result.state} />;

  let qrImage: string;
  try {
    qrImage = await QRCode.toDataURL(result.ticket.qrToken, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 640,
      color: { dark: "#000000", light: "#ffffff" },
    });
  } catch {
    return <TicketState state="error" />;
  }

  return (
    <TicketView
      ticket={result.ticket}
      qrImage={qrImage}
      isMock={result.isMock}
    />
  );
}

export default function TicketPage(props: TicketPageProps) {
  return (
    <Suspense fallback={<TicketLoading />}>
      <TicketContent {...props} />
    </Suspense>
  );
}
