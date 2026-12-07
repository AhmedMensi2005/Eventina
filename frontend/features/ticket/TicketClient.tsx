"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { getTicket } from "@/services/ticket.service";
import type { TicketResult } from "@/types/ticket";
import TicketState, { TicketLoading } from "./TicketState";
import TicketView from "./TicketView";

export default function TicketClient({ accessToken }: { accessToken: string }) {
  const [loaded, setLoaded] = useState<{
    accessToken: string;
    result: TicketResult;
    qrImage: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await getTicket(accessToken, localStorage.getItem("access_token"));
        const qrImage = result.state === "approved"
          ? await QRCode.toDataURL(result.ticket.qrToken, {
              errorCorrectionLevel: "M", margin: 4, width: 640,
              color: { dark: "#000000", light: "#ffffff" },
            })
          : "";
        if (active) setLoaded({ accessToken, result, qrImage });
      } catch {
        if (active) setLoaded({ accessToken, result: { state: "error" }, qrImage: "" });
      }
    }
    void load();
    return () => { active = false; };
  }, [accessToken]);

  if (!loaded || loaded.accessToken !== accessToken) return <TicketLoading />;
  if (loaded.result.state !== "approved")
    return <TicketState state={loaded.result.state} accessToken={accessToken} />;
  return <TicketView ticket={loaded.result.ticket} qrImage={loaded.qrImage} isMock={loaded.result.isMock} />;
}
