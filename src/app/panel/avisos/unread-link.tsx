import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";

async function unreadCount(clubId: string) {
  try {
    const { data, error } = await createAdminClient().rpc("club_inbox", {
      c: clubId, op: "list", s: {},
    });
    if (error || !Array.isArray(data?.rows)) return 0;
    return data.rows.filter((row: { opened: string | null }) => row.opened === null).length;
  } catch {
    // Keep the panel navigable when the inbox is unavailable.
    return 0;
  }
}

export async function UnreadNoticesLink({ clubId }: { clubId: string }) {
  const count = await unreadCount(clubId);
  const label = count === 1 ? "1 aviso sin leer" : `${count} avisos sin leer`;
  return (
    <Link href="/panel/avisos"
      className="flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
      aria-label={count ? `Avisos ClubSmart, ${label}` : "Avisos ClubSmart"}>
      <span>Avisos ClubSmart</span>
      {count > 0 && (
        <span title={label} className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
