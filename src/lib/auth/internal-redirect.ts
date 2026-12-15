import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export async function redirectInternalStaff(userId: string) {
  if (process.env.CLUBSMART_INTERNAL_PANEL_ENABLED !== "true") return;
  const { data, error } = await createAdminClient().rpc("staff_console", {
    actor_id: userId, task: "status", p: {},
  });
  if (error || !data) throw new Error("No se pudo comprobar el acceso de la cuenta.");
  if (!data.denied && data.id === userId && data.role) redirect("/interno");
}
