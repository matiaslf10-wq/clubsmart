import { geoEnabled } from "@/lib/geo";
import { isProfile, profiles } from "@/lib/establishments";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  addDays,
  generateReservationSlots,
} from "@/lib/reservations/availability";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const response = await discover(request);
  const origin = request.headers.get("origin");
  if (
    origin &&
    process.env.NODE_ENV === "development" &&
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
  ) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Vary", "Origin");
  }
  return response;
}

async function discover(request: Request) {
  if (!geoEnabled) return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const mode = params.get("mode");
  const date = params.get("date") ?? "";
  const time = params.get("time") ?? "";
  const start = Date.parse(date + "T" + time + ":00-03:00");
  if (
    !mode ||
    !["venues", "activities", "slots"].includes(mode) ||
    (mode === "slots" &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
        !Number.isFinite(start) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        start <= Date.now()))
  ) {
    return new Response(null, { status: 400 });
  }

  try {
    const db = createAdminClient();
    const clubs = await db
      .from("clubs")
      .select(
        "id,organization_id,name,slug,city,province,establishment_type,latitude,longitude",
        { count: "exact" },
      )
      .eq("active", true)
      .eq("is_published", true);
    if (!clubs.data || clubs.count !== clubs.data.length) throw new Error();
    const results = [];
    for (const c of clubs.data) {
      if (!isProfile(c.establishment_type)) continue;
      const base = {
        name: c.name,
        slug: c.slug,
        city: c.city,
        province: c.province,
        kind: profiles[c.establishment_type][0],
        lat: c.latitude,
        lon: c.longitude,
      };
      if (mode === "venues") {
        results.push({ ...base, title: c.name });
        continue;
      }
      if (mode === "activities") {
        const activities = await db
          .from("activities")
          .select("id,name,category", { count: "exact" })
          .eq("club_id", c.id)
          .eq("organization_id", c.organization_id)
          .eq("active", true)
          .eq("is_published", true);
        if (!activities.data || activities.count !== activities.data.length)
          throw new Error();
        for (const a of activities.data)
          results.push({ ...base, activityId:a.id, title: a.name, category: a.category });
        continue;
      }
      const spaces = await db
        .from("club_spaces")
        .select(
          "id,name,slug,price,requires_deposit,deposit_type,deposit_value,minimum_reservation_minutes,slot_interval_minutes",
          { count: "exact" },
        )
        .eq("club_id", c.id)
        .eq("organization_id", c.organization_id)
        .eq("active", true)
        .eq("publicly_bookable", true);
      if (!spaces.data || spaces.count !== spaces.data.length)
        throw new Error();
      for (const space of spaces.data) {
        const durationMinutes = space.minimum_reservation_minutes;
        const intervalMinutes = space.slot_interval_minutes;
        if (!(durationMinutes > 0 && intervalMinutes > 0)) continue;
        const scope = {
          organization_id: c.organization_id,
          club_id: c.id,
          space_id: space.id,
        };
        const [hours, bookings] = await Promise.all([
          db
            .from("space_availability")
            .select("day_of_week,start_time,end_time,ends_next_day", {
              count: "exact",
            })
            .match(scope)
            .eq("active", true),
          db
            .from("space_reservations")
            .select(
              "reservation_date,reservation_end_date,start_time,end_time,status",
              { count: "exact" },
            )
            .match(scope)
            .in("status", ["pending", "confirmed"])
            .gte("reservation_date", addDays(date, -1))
            .lte("reservation_date", addDays(date, 1)),
        ]);
        // Never advertise a slot if PostgREST truncated the conflict list.
        if (
          !hours.data ||
          hours.count !== hours.data.length ||
          !bookings.data ||
          bookings.count !== bookings.data.length
        )
          throw new Error();
        const slot = generateReservationSlots({
          selectedDate: date,
          durationMinutes,
          intervalMinutes,
          availability: hours.data,
          reservations: bookings.data,
        }).find(
          (s) => s.start_date === date && s.start_time.slice(0, 5) === time,
        );
        const price = Number(space.price);
        const deposit = space.requires_deposit
          ? Math.min(price, Math.round((space.deposit_type === "percentage"
            ? price * Number(space.deposit_value) / 100
            : Number(space.deposit_value)) * 100) / 100)
          : 0;
        if (slot)
          results.push({
            ...base,
            title: space.name,
            space: space.slug,
            spaceId: space.id,
            price, deposit,
            date,
            time,
            duration: durationMinutes,
          });
      }
    }
    return Response.json(results, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
