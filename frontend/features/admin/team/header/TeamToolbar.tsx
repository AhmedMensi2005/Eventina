"use client";

import { Search } from "lucide-react";

import type { TeamSort, UserRole } from "@/services/user.service";

import styles from "./TeamToolbar.module.css";

export type RoleFilter = UserRole | "";

export interface RoleOption {
  value: UserRole;
  label: string;
}

interface TeamToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  role: RoleFilter;
  onRoleChange: (value: RoleFilter) => void;
  sort: TeamSort;
  onSortChange: (value: TeamSort) => void;
  roles: RoleOption[];
  refreshing: boolean;
}

export default function TeamToolbar({
  search,
  onSearchChange,
  role,
  onRoleChange,
  sort,
  onSortChange,
  roles,
  refreshing,
}: TeamToolbarProps) {
  return (
    <section className={styles.toolbar}>
      <div className={styles.searchField}>
        <Search
          size={16}
          strokeWidth={1.7}
          className={styles.searchIcon}
          aria-hidden="true"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search team members"
        />
      </div>

      <label className={styles.selectField}>
        <span>Role</span>

        <select
          value={role}
          onChange={(event) =>
            onRoleChange(event.target.value as RoleFilter)
          }
          aria-label="Filter by role"
        >
          <option value="">All roles</option>

          {roles.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.selectField}>
        <span>Sort</span>

        <select
          value={sort}
          onChange={(event) =>
            onSortChange(event.target.value as TeamSort)
          }
          aria-label="Sort team members"
        >
          <option value="name">Name (A–Z)</option>
          <option value="role">Role</option>
          <option value="events">Most events</option>
          <option value="created">Newest</option>
        </select>
      </label>

      <span className={styles.refreshing} aria-live="polite">
        {refreshing ? "Updating…" : ""}
      </span>
    </section>
  );
}
