import { getAdminContext } from "@/lib/auth/admin-context";
import { createAdminClient } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import Box from "./box";
async function run(club: string, op: string, s: object) {
  "use server";
  if(process.env.CLUBSMART_INTERNAL_PANEL_ENABLED!=="true")notFound();
  const ctx = await getAdminContext();
  if (!["admin", "owner"].includes(ctx.role) || ctx.clubId !== club) notFound();
  const { data, error } = await createAdminClient().rpc("club_inbox", {
    c: ctx.clubId,
    op,
    s,
  });
  if (error || !data) throw Error("Bandeja no disponible");
  return data;
}
export default async function Page() {
  if(process.env.CLUBSMART_INTERNAL_PANEL_ENABLED!=="true")notFound();
  const { clubId } = await getAdminContext();
  return (
    <Box
      key={clubId}
      initial={await run(clubId, "list", {})}
      run={run.bind(null, clubId)}
    />
  );
}
