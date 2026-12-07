
"use client";

import styles from "./TeamFilters.module.css";

type RoleFilter = "ALL" | "MANAGER" | "ORGANIZER";
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

interface TeamFiltersProps {
  roleFilter: RoleFilter;
  setRoleFilter: (value: RoleFilter) => void;

  statusFilter: StatusFilter;
  setStatusFilter: (value: StatusFilter) => void;

  search: string;
  setSearch: (value: string) => void;

  totalMembers: number;
  managersCount: number;
  organizersCount: number;

  isAdmin: boolean;
}

export default function TeamFilters({
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  search,
  setSearch,
  totalMembers,
  managersCount,
  organizersCount,
}: TeamFiltersProps) {
  return (
    <section className={styles.toolbar}>
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${
            roleFilter === "ALL" ? styles.activeTab : ""
          }`}
          onClick={() => setRoleFilter("ALL")}
          type="button"
        >
          All · {totalMembers}
        </button>

        <button
          className={`${styles.tab} ${
            roleFilter === "MANAGER" ? styles.activeTab : ""
          }`}
          onClick={() => setRoleFilter("MANAGER")}
          type="button"
        >
          Managers · {managersCount}
        </button>

        <button
          className={`${styles.tab} ${
            roleFilter === "ORGANIZER" ? styles.activeTab : ""
          }`}
          onClick={() => setRoleFilter("ORGANIZER")}
          type="button"
        >
          Organizers · {organizersCount}
        </button>
      </div>

      <div className={styles.filters}>
        <input
          type="search"
          placeholder="Search for a member..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search team members"
        />

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as StatusFilter)
          }
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
    </section>
  );
}
