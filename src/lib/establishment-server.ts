import { isProfile, type ProfileKey } from "./establishments";
import { createClient } from "@/lib/supabase/server";

// Enable only after the schema is available. Legacy instances use the original RPC.
export const profilesEnabled = process.env.CLUBSMART_ESTABLISHMENTS !== "0";

export async function profileFor(id: string): Promise<ProfileKey> {
  if (!profilesEnabled) return "club";
  const client = await createClient();
  const { data, error } = await client.from("clubs").select("establishment_type").eq("id", id).single();
  if (error || !isProfile(data?.establishment_type)) {
    throw new Error("No se pudo leer el tipo de establecimiento.");
  }
  return data.establishment_type;
}
