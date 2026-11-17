
import { Suspense } from "react";
import AdminNavbar from "@/features/admin/navbar/AdminNavbar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <AdminNavbar />
      </Suspense>

      <main>{children}</main>
    </>
  );
}
