"use client";

import { useEffect, useState } from "react";

import TeamHeader from "./header/TeamHeader";
import TeamContent from "./main/TeamContent";
import TeamFooter from "./footer/TeamFooter";

import EditUserModal from "./modals/EditUserModal";
import DeleteUserModal from "./modals/DeleteUserModal";

import {
  getUsers,
  updateUser,
  updateUserActive,
  deleteUser,
  type User,
  type UpdateUserRequest,
} from "@/services/user.service";

import styles from "./Team.module.css";

type ModalType = "edit" | "delete" | null;

export default function TeamPage() {
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [modalType, setModalType] = useState<ModalType>(null);

  // FETCH TEAM MEMBERS
  useEffect(() => {
    const fetchTeam = async () => {
      try {
        setLoading(true);
        setError(null);

        const users = await getUsers();
        setMembers(users);
      } catch (err) {
        console.error("Failed to load team members:", err);
        setError("Unable to load team members.");
      } finally {
        setLoading(false);
      }
    };

    fetchTeam();
  }, []);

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

  // CLOSE MODAL
  const closeModal = () => {
    setModalType(null);
    setSelectedMember(null);
  };

  // EDIT MEMBER DETAILS
  const handleSaveUser = async (data: UpdateUserRequest) => {
    if (!selectedMember) return;

    const updatedUser = await updateUser(selectedMember.id, data);

    setMembers((currentMembers) =>
      currentMembers.map((member) =>
        member.id === updatedUser.id ? updatedUser : member
      )
    );

    setSelectedMember(updatedUser);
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
  const managersCount = members.filter(
    (user) => user.role === "MANAGER"
  ).length;

  const organizersCount = members.filter(
    (user) => user.role === "ORGANIZER"
  ).length;

  if (loading) {
    return <p>Loading team members...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <TeamHeader onInvite={() => {}} />

        <TeamContent
          members={members}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <TeamFooter
          totalMembers={members.length}
          managersCount={managersCount}
          organizersCount={organizersCount}
        />
      </div>

      {/* EDIT MEMBER MODAL */}
      {modalType === "edit" && selectedMember && (
        <EditUserModal
          member={selectedMember}
          onClose={closeModal}
          onSave={handleSaveUser}
          onToggleActive={handleEditToggleActive}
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
    </main>
  );
}