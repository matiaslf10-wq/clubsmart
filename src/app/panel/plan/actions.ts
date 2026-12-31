"use server";

import { redirect } from "next/navigation";

// Legacy entry point: paid plan upgrades are no longer offered.
export async function requestProUpgrade(): Promise<void> {
  redirect("/panel");
}
