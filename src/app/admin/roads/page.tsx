import { redirect } from "next/navigation";

export default function AdminRoadsPage() {
  redirect("/admin/dispatcher/area?tab=reports");
}
