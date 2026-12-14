import {LoginForm} from "@/app/login/login-form";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import Dashboard from "./dashboard";
import "./style.css";

export const metadata = {
  title: "Gestión interna",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
// This branch never provisions or enables the internal database.
function requireInternalPanel() {
  if (process.env.CLUBSMART_INTERNAL_PANEL_ENABLED !== "true") notFound();
}

async function call(task: string, p: object) {
  requireInternalPanel();
  const {
    data: { user },
    error,
  } = await (await createClient()).auth.getUser();
  if (error || !user) notFound();
  const { data, error: failure } = await createAdminClient().rpc(
    "staff_console",
    { actor_id: user.id, task, p },
  );
  if (failure || !data)
    throw Error("Revisá tu acceso y los datos de la operación");
  if (data.denied) notFound();
  return data;
}
async function load(
  month: string,
  category?: string,
  item?: string,
  follow?: boolean,
  command?: object,
) {
  "use server";
  if (!/^\d{4}-(0[1-9]|1[012])$/.test(month)) throw Error("Mes inválido");
  return call("load", { month, category, item, follow, command });
}
async function status() {
  "use server";
  try {
    return await call("status", {});
  } catch {
    return null;
  }
}
async function insights(month: string) {
  "use server";
  return call("insights", { month });
}
async function notify(op: string, s: object) {
  "use server";
  return call("notify", { op, s });
}
async function rates(op: string, p: object) {
  "use server";
  requireInternalPanel();
  const {
    data: { user },
    error,
  } = await (await createClient()).auth.getUser();
  if (error || !user) notFound();
  const { data, error: failure } = await createAdminClient().rpc(
    "staff_rates",
    { actor_id: user.id, op, p },
  );
  if (failure || !data) throw Error("No se pudo consultar el acuerdo.");
  return data;
}
async function team(op: string, p: object) {
  "use server";
  return call("team", { ...p, op });
}
async function leave(){
  "use server";
  requireInternalPanel();
  await (await createClient()).auth.signOut({scope:"local"});
  redirect("/interno");
}
export default async function Page() {
  requireInternalPanel();
  const {data:{user}}=await (await createClient()).auth.getUser();
  const exit=<form action={leave} className="bg-slate-950 text-white text-right px-6 py-2"><button type="submit">Cerrar sesión</button></form>;
  if (!user) return <main className="min-h-screen grid place-items-center bg-slate-100 p-5"><section className="max-w-md w-full rounded-2xl p-8 bg-white shadow-sm"><h1 className="text-2xl font-bold">ClubSmart · Equipo interno</h1><p className="my-4">Ingresá con tu cuenta autorizada.</p><LoginForm internal/></section></main>;
  await createAdminClient().rpc("staff_first_access",{operation:"accept",account_id:user.id});
  const active=await status();
  if (!active) return <>{exit}<main className="p-8">Acceso interno no disponible para esta sesión.</main></>;
  const month = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date());
  return (
    <>{exit}<Dashboard
      initial={await load(month)}
      load={load}
      notify={notify}
      insights={insights}
      team={team}
      rates={rates}
      status={status}
    /></>
  );
}
