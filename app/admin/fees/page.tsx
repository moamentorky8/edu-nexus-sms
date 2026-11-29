import { redirect } from "next/navigation";
import { requireAdminOrRedirect } from "@/lib/security/admin-guard";

export const dynamic = "force-dynamic";

export default async function AdminFeesRedirectPage() {
  await requireAdminOrRedirect();
  redirect("/admin/payments");
}
