import type { UserRole } from "@/services/auth.service ";

// Logic of the navbar name chip: no React and no styling here.

export function profileHref(role: UserRole) {
  return role === "PARTICIPANT" ? "/profile" : "/admin/profile";
}

export function chipInitials({ firstName, lastName }: { firstName: string; lastName: string }) {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase() || "?";
}

export function chipName({ firstName, lastName }: { firstName: string; lastName: string }) {
  return `${firstName} ${lastName}`.trim();
}
