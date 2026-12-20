import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin Studio",
  description: "DE SENSATIONAL MEDIA admin studio — publish gist, moderate comments, and broadcast notifications.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
