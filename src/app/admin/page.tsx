import { redirect } from "next/navigation";
import { ADMIN_BASE } from "@/lib/admin/paths";

/** Legacy path — redirects to the real admin panel URL. */
export default function LegacyAdminRedirect() {
  redirect(ADMIN_BASE);
}
