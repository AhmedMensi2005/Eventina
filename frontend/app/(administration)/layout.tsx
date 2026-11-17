
import { Suspense } from "react";
import AdminNavbar from "@/features/admin/navbar/AdminNavbar";
import ProtectedRoute from "@/features/auth/ProtectedRoute";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AdminNavbar />
      <main>{children}</main>
    </ProtectedRoute>
  );
}
