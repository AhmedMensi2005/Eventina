"use client";

import { useParams } from "next/navigation";
import CheckIns from "@/features/event_management/check-ins/CheckIns";

export default function CheckInsPage() {
  const { id } = useParams<{ id: string }>();
  return <CheckIns key={id} eventId={Number(id)} />;
}
