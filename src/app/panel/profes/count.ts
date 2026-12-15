"use server";
import { getAdminContext } from "@/lib/auth/admin-context";
import { createAdminClient } from "@/lib/supabase/admin";

export async function countOffers(clubId: string) {
  const ctx = await getAdminContext();
  if (!ctx.commercialAccessEnabled || !["admin","owner"].includes(ctx.role) || ctx.clubId !== clubId) return 0;
  const {count,error} = await createAdminClient().from("coach_contacts")
    .select("id",{head:true,count:"exact"}).eq("club",ctx.clubId).eq("stage","Enviada");
  return error ? null : count;
}
