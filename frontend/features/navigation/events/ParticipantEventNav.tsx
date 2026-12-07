"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

const tabs = [
  { label: "Contexte", path: "contexte" },
  { label: "Join", path: "join-form" },
  { label: "Planning", path: "planning" },
];

export default function ParticipantEventNav() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation de l'événement">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "24px",
          borderBottom: "1px solid var(--color-border, #E4D6C6)",
          marginBottom: "28px",
        }}
      >
        {tabs.map((tab) => {
          const href = `/events/${params.id}/${tab.path}`;
          const active = pathname === href;

          return (
            <Link
              key={tab.path}
              href={href}
              aria-current={active ? "page" : undefined}
              style={{
                padding: "14px 4px",
                color: active
                  ? "var(--color-primary, #542536)"
                  : "var(--color-muted, #6B5560)",
                fontWeight: active ? 700 : 500,
                textDecoration: "none",
                borderBottom: active
                  ? "3px solid var(--color-accent, #D5AF86)"
                  : "3px solid transparent",
              }}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}