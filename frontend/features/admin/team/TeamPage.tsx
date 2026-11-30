
"use client";

import { useEffect, useMemo, useState } from "react";

import TeamHeader from "./header/TeamHeader";
import TeamItem, { type TeamMember } from "./main/TeamItem";
import TeamFooter from "./footer/TeamFooter";
import TeamFilters from "./filter/TeamFilters";
import TeamContent from "./main/TeamContent";

import {
  getUsers,
  updateUserActive,
  type UserRole,
} from "@/services/user.service";

import { getCurrentUser } from "../../../services/auth.service ";

import styles from "./Team.module.css";

type RoleFilter = "ALL" | "MANAGER" | "ORGANIZER";
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [currentUserRole, setCurrentUserRole] =
    useState<UserRole | null>(null);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load current user and team members
  useEffect(() => {
    const fetchTeam = async () => {
      try {
        setLoading(true);
        setError(null);

        const currentUser = await getCurrentUser();
        setCurrentUserRole(currentUser.role);

        let teamMembers: TeamMember[] = [];

        if (currentUser.role === "MANAGER") {
          // Managers can see organizers
          teamMembers = await getUsers({
            role: "ORGANIZER",
          });

          setRoleFilter("ORGANIZER");
        } else if (currentUser.role === "ADMIN") {
          // Admins can see managers and organizers
          const [managers, organizers] = await Promise.all([
            getUsers({ role: "MANAGER" }),
            getUsers({ role: "ORGANIZER" }),
          ]);

          teamMembers = [...managers, ...organizers];
          setRoleFilter("ALL");
        } else {
          throw new Error(
            "You are not authorized to access team management."
          );
        }

        setMembers(teamMembers);
      } catch (err) {
        console.error("Failed to load team:", err);
        setError("Unable to load team members.");
      } finally {
        setLoading(false);
      }
    };

    fetchTeam();
  }, []);

  // Counts
  const managersCount = members.filter(
    (member) => member.role === "MANAGER"
  ).length;

  const organizersCount = members.filter(
    (member) => member.role === "ORGANIZER"
  ).length;

  // Filters
  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const matchesRole =
        roleFilter === "ALL" || member.role === roleFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && member.active) ||
        (statusFilter === "INACTIVE" && !member.active);

      const searchValue = search.toLowerCase().trim();

      const fullName =
        `${member.firstName} ${member.lastName}`.toLowerCase();

      const matchesSearch =
        !searchValue ||
        fullName.includes(searchValue) ||
        member.email.toLowerCase().includes(searchValue);

      return matchesRole && matchesStatus && matchesSearch;
    });
  }, [members, roleFilter, statusFilter, search]);

  // Edit member
  const handleEdit = (member: TeamMember) => {
    console.log("Edit member:", member);
    // Open your edit modal here
  };

  // Activate / deactivate member
  const handleToggleActive = async (member: TeamMember) => {
    const newActiveStatus = !member.active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newActiveStatus ? "activate" : "deactivate"
      } ${member.firstName} ${member.lastName}?`
    );

    if (!confirmed) return;

    try {
      const updatedUser = await updateUserActive(
        member.id,
        newActiveStatus
      );

      setMembers((currentMembers) =>
        currentMembers.map((currentMember) =>
          currentMember.id === updatedUser.id
            ? updatedUser
            : currentMember
        )
      );
    } catch (err) {
      console.error("Failed to update user status:", err);
      alert("Unable to update this user's status.");
    }
  };

  const handleInvite = () => {
    console.log("Open invitation form");
  };

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <p>Loading team members...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <p>{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <TeamHeader onInvite={handleInvite} />

        <TeamFilters
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          search={search}
          setSearch={setSearch}
          totalMembers={members.length}
          managersCount={managersCount}
          organizersCount={organizersCount}
          isAdmin={currentUserRole === "ADMIN"}
        />

        <TeamContent
          members={filteredMembers}
          onEdit={handleEdit}
          onToggleActive={handleToggleActive}
        />

        <section className={styles.growSection}>
          <div>
            <h2>Grow your team</h2>
            <p>
              Invite a member and define their role and access permissions.
            </p>
          </div>
        </section>

        <TeamFooter
          totalMembers={members.length}
          managersCount={managersCount}
          organizersCount={organizersCount}
        />
      </div>
    </main>
  );
}
