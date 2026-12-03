
import AdminNavbar from "@/features/admin/navbar/AdminNavbar";
import PageEvent from "@/features/admin/events/PageEvent";

export const instant = false;

export default function AdminEventsPage() {
  return (
    <>
      <AdminNavbar />
      <PageEvent />
    </>
  );
}
