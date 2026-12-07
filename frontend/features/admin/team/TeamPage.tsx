"use client";

import { useEffect, useState } from "react";

import TeamHeader from "./header/TeamHeader";
import TeamToolbar, { type RoleFilter } from "./header/TeamToolbar";
import TeamContent from "./main/TeamContent";
import TeamFooter from "./footer/TeamFooter";

import AddEventModal from "./modals/AddEventModal";
import EditUserModal from "./modals/EditUserModal";
import DeleteUserModal from "./modals/DeleteUserModal";
import InviteUserModal, {
  type InviteUserData,
} from "./modals/InviteUserModal";

import {
  addEventToUser,
  getUsers,
  removeEventFromUser,
  updateUser,
  updateUserActive,
  deleteUser,
  type User,
  type UserRole,
  type TeamSort,
  type UpdateUserRequest,
} from "@/services/user.service";
import {
  invitationErrorMessage,
  inviteUser,
} from "@/services/invitation.service";

import styles from "./Team.module.css";

type ModalType = "edit" | "delete" | "addEvent" | null;

interface TeamPageProps {
  currentUserRole: UserRole;
}

export default function TeamPage({
  currentUserRole,
}: TeamPageProps) {

  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("");
  const [sort, setSort] = useState<TeamSort>("name");

  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [modalType, setModalType] = useState<ModalType>(null);

  const [inviteOpen, setInviteOpen] = useState(false);

  // WAIT FOR TYPING TO STOP BEFORE SEARCHING THE BACKEND
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // FETCH TEAM MEMBERS WITH THE BACKEND FILTERS
  useEffect(() => {
    let cancelled = false;

    getUsers({
      role: roleFilter || undefined,
      sort,
      search: debouncedSearch || undefined,
    })
      .then((users) => {
        if (!cancelled) {
          setMembers(users);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          console.error("Failed to load team members:", err);
          setError("Unable to load team members.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [roleFilter, sort, debouncedSearch]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setRefreshing(true);
  };

  const handleRoleChange = (value: RoleFilter) => {
    setRoleFilter(value);
    setRefreshing(true);
  };

  const handleSortChange = (value: TeamSort) => {
    setSort(value);
    setRefreshing(true);
  };

  // INVITATION PERMISSIONS
  const canInvite =
    currentUserRole === "ADMIN" ||
    currentUserRole === "MANAGER";

  // OPEN INVITATION MODAL
  const handleOpenInvite = () => {
    if (!canInvite) {
      console.warn("You do not have permission to invite members.");
      return;
    }

    setInviteOpen(true);
  };

  // SEND AN INVITATION, THEN REFRESH THE LIST WITH THE PENDING MEMBER
  const handleInvite = async (data: InviteUserData) => {
    try {
      await inviteUser(data);

      const users = await getUsers({
        role: roleFilter || undefined,
        sort,
        search: debouncedSearch || undefined,
      });
      setMembers(users);
    } catch (err: unknown) {
      throw new Error(
        invitationErrorMessage(
          err,
          "Unable to send the invitation. Please try again."
        )
      );
    }
  };

  // OPEN EDIT MODAL
  const handleEdit = (member: User) => {
    setSelectedMember(member);
    setModalType("edit");
  };

  // OPEN DELETE MODAL
  const handleDelete = (member: User) => {
    setSelectedMember(member);
    setModalType("delete");
  };

  // OPEN ADD EVENT MODAL
  const handleAddEvent = (member: User) => {
    setSelectedMember(member);
    setModalType("addEvent");
  };

  // CLOSE MODALS
  const closeModal = () => {
    setModalType(null);
    setSelectedMember(null);
  };

  // EDIT MEMBER DETAILS
  const handleSaveUser = async (data: UpdateUserRequest) => {
    if (!selectedMember) return;

    const updatedUser = await updateUser(selectedMember.id, data);

    setSelectedMember(updatedUser);

    // The role can change the member's place in the current filter/sort.
    const users = await getUsers({
      role: roleFilter || undefined,
      sort,
      search: debouncedSearch || undefined,
    });
    setMembers(users);
  };

  // ACTIVATE / DEACTIVATE MEMBER
  const handleEditToggleActive = async (active: boolean) => {
    if (!selectedMember) return;

    const updatedUser = await updateUserActive(
      selectedMember.id,
      active
    );

    setMembers((currentMembers) =>
      currentMembers.map((member) =>
        member.id === updatedUser.id ? updatedUser : member
      )
    );

    setSelectedMember(updatedUser);
  };

  // ADD AN EVENT TO THE SELECTED MEMBER
  const handleAssignEvent = async (eventId: number) => {
    if (!selectedMember) return;

    const updatedUser = await addEventToUser(
      selectedMember.id,
      eventId
    );

    setMembers((currentMembers) =>
      currentMembers.map((member) =>
        member.id === updatedUser.id ? updatedUser : member
      )
    );

    setSelectedMember(updatedUser);
  };

  // REMOVE AN EVENT FROM THE SELECTED MEMBER
  const handleRemoveEvent = async (eventId: number) => {
    if (!selectedMember) return;

    const updatedUser = await removeEventFromUser(
      selectedMember.id,
      eventId
    );

    setMembers((currentMembers) =>
      currentMembers.map((member) =>
        member.id === updatedUser.id ? updatedUser : member
      )
    );

    setSelectedMember(updatedUser);
  };

  // DELETE MEMBER
  const handleConfirmDelete = async () => {
    if (!selectedMember) return;

    await deleteUser(selectedMember.id);

    setMembers((currentMembers) =>
      currentMembers.filter(
        (member) => member.id !== selectedMember.id
      )
    );

    closeModal();
  };

  // FOOTER COUNTS
  const adminsCount = members.filter(
    (user) => user.role === "ADMIN"
  ).length;

  const managersCount = members.filter(
    (user) => user.role === "MANAGER"
  ).length;

  const organizersCount = members.filter(
    (user) => user.role === "ORGANIZER"
  ).length;

  const roleOptions =
    currentUserRole === "ADMIN"
      ? [
          { value: "ADMIN" as const, label: "Admins" },
          { value: "MANAGER" as const, label: "Managers" },
          { value: "ORGANIZER" as const, label: "Organizers" },
        ]
      : [{ value: "ORGANIZER" as const, label: "Organizers" }];

  if (loading) {
    return <p>Loading team members...</p>;
  }

  if (error) {
    return (
      <div>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <TeamHeader onInvite={handleOpenInvite} />

        <TeamToolbar
          search={searchInput}
          onSearchChange={handleSearchChange}
          role={roleFilter}
          onRoleChange={handleRoleChange}
          sort={sort}
          onSortChange={handleSortChange}
          roles={roleOptions}
          refreshing={refreshing}
        />

        <TeamContent
          members={members}
          onEdit={handleEdit}
          onAddEvent={handleAddEvent}
          onDelete={handleDelete}
        />

        <TeamFooter
          totalMembers={members.length}
          adminsCount={adminsCount}
          managersCount={managersCount}
          organizersCount={organizersCount}
        />
      </div>

      {/* EDIT MEMBER MODAL */}
      {modalType === "edit" && selectedMember && (
        <EditUserModal
          member={selectedMember}
          canChangeRole={currentUserRole === "ADMIN"}
          onClose={closeModal}
          onSave={handleSaveUser}
          onToggleActive={handleEditToggleActive}
        />
      )}

      {/* ADD EVENT MODAL */}
      {modalType === "addEvent" && selectedMember && (
        <AddEventModal
          member={selectedMember}
          onClose={closeModal}
          onAssign={handleAssignEvent}
          onRemove={handleRemoveEvent}
        />
      )}

      {/* DELETE MEMBER MODAL */}
      {modalType === "delete" && selectedMember && (
        <DeleteUserModal
          member={selectedMember}
          onClose={closeModal}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* INVITATION MODAL */}
      {inviteOpen && (
        <InviteUserModal
          currentUserRole={currentUserRole}
          onClose={() => setInviteOpen(false)}
          onInvite={handleInvite}
        />
      )}
    </main>
  );
}
