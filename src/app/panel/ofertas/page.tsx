import { Price } from "./price";
import { discount } from "./discount";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCapability } from "@/lib/capabilities/require-capability";
import { canManageReservations,canSendNotifications } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

async function access(){
 const ctx=await requireCapability("member.reservations");
 if(!canManageReservations(ctx.role)) redirect("/panel");
 return ctx;
}
function allowed(ctx:Awaited<ReturnType<typeof access>>){
 return canSendNotifications(ctx.role)&&ctx.capabilities.includes("member.notifications");
}
async function save(f:FormData){
 "use server";
 const ctx=await access();
 const db=createAdminClient();
 const field=(name:string)=>String(f.get(name)??"").trim();
 if(field("club")!==ctx.clubId) redirect("/panel/ofertas?error=1");
 if(field("announce")){
   if(!allowed(ctx))redirect("/panel/ofertas?error=1");
   const {data,error}=await db.from("radar_offers").update({announced_at:new Date().toISOString()})
     .eq("club_id",ctx.clubId).eq("id",field("announce")).is("withdrawn_at",null).is("announced_at",null).select("id").maybeSingle();
   if(error||!data)redirect("/panel/ofertas?error=1");
 }else if(field("withdraw")){
   const {error,data}=await db.from("radar_offers").update({withdrawn_at:new Date().toISOString()})
    .eq("id",field("withdraw")).eq("club_id",ctx.clubId).is("withdrawn_at",null).select("id").maybeSingle();
   if(error||!data)redirect("/panel/ofertas?error=1");
 }else{
   const notify=field("notify")==="yes";
   const {data:space}=await db.from("club_spaces").select("price").eq("id",field("space")).eq("club_id",ctx.clubId).eq("organization_id",ctx.organizationId).maybeSingle();
   const amount=discount(Number(space?.price),field("mode"),field("value"));
   if(!space||Number(space.price)!==Number(field("base"))||!amount||(notify&&!allowed(ctx)))redirect("/panel/ofertas?error=1");
   const {error}=await db.from("radar_offers").insert({club_id:ctx.clubId,space_id:field("space"),
    activity:field("activity"),day:field("date"),hour:field("time"),price:amount.price,announced_at:notify?new Date().toISOString():null,author_id:ctx.userId});
   if(error)redirect(error.code==="23505"||error.message.includes("unavailable")?"/panel/ofertas?error=slot":"/panel/ofertas?error=1");
 }
 revalidatePath("/panel/ofertas");
 redirect("/panel/ofertas?ok="+(field("announce")?"announce":field("withdraw")?"withdraw":"publish"));
}
export default async function Offers({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const ctx=await access(),db=createAdminClient(),q=await searchParams;
 const page=Math.min(100000,Math.max(1,Math.floor(Number(q.pagina)||1)));
 const start=(page-1)*20;
 const [spaces,offers,slots]=await Promise.all([
 db.from("club_spaces").select("id,name,price").eq("club_id",ctx.clubId).eq("organization_id",ctx.organizationId).eq("active",true).eq("publicly_bookable",true),
 db.from("club_offer_history").select("*",{count:"exact"}).eq("club_id",ctx.clubId).order("created_at",{ascending:false}).order("id").range(start,start+19),
 db.rpc("club_offer_slots",{club:ctx.clubId})
 ]);
 if(offers.error)return <p>No pudimos consultar el historial de ofertas. Volvé a intentar.</p>;
 const total=offers.count??0;
 const notices:Record<string,string>={publish:"Oferta publicada en Radar.",announce:"Oportunidad anunciada.",withdraw:"Oferta retirada de Radar."};
 return <main className="mx-auto max-w-3xl space-y-5">
 <h1 className="text-3xl font-bold">Ofertas · {ctx.clubName}</h1>
 <p>Solo se ofrecen turnos libres de los próximos 90 días. Una reserva pendiente o confirmada oculta la oferta mientras el turno esté ocupado.</p>
 {q.error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{q.error==="slot"?"El turno ya no está disponible o ya tiene una oferta. Elegí otro horario.":"No se guardó el cambio. Revisá el precio, los permisos y la disponibilidad."}</p>}
 {Object.hasOwn(notices,q.ok)&&<p role="status" className="rounded-xl bg-teal-50 p-4 font-semibold text-teal-900">{notices[q.ok]}</p>}
 {spaces.error||slots.error?<p role="alert">No pudimos cargar los turnos. Actualizá la página.</p>:spaces.data.length>0?<details open={!total||!!q.error||!!q.espacio} className="rounded-2xl border bg-white p-5">
 <summary className="cursor-pointer font-bold text-teal-900">Publicar una oferta</summary>
 <form action={save} className="mt-4 grid gap-4">
 <input type="hidden" name="club" value={ctx.clubId}/>
 <label>Actividad<input className="block w-full rounded-lg border p-3" name="activity" required minLength={2} maxLength={50} placeholder="Ej. Fútbol 5"/></label>
 <Price spaces={spaces.data} initial={q.espacio??""} slots={slots.data??[]} day={q.fecha} time={q.hora} notify={allowed(ctx)}/>
 </form></details>:<p>Habilitá un espacio con reservas públicas.</p>}
 <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Historial de ofertas ({total})</h2><a href="/panel/ofertas" className="text-sm font-semibold text-teal-800">Actualizar</a></div>
 {!total&&<p>Todavía no hay ofertas guardadas. Al publicar una, vas a ver su estado acá.</p>}
 {offers.data.map(o=><form key={o.id} action={save} className="space-y-2 rounded-xl border bg-white p-4">
 <input type="hidden" name="club" value={ctx.clubId}/>
 <div className="flex flex-wrap items-center justify-between gap-2"><strong>{o.activity} · {o.space}</strong>
 <span className={o.state==="En Radar"?"rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-900":"rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800"}>{o.state}</span></div>
 <p>{o.day.split("-").reverse().join("/")} · {o.hour.slice(0,5)} h · <strong>$ {Number(o.price).toLocaleString("es-AR")}</strong></p>
 <p className="text-sm text-slate-600">Publicada el {new Date(o.created_at).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires",dateStyle:"short",timeStyle:"short"})}{o.announced_at?" · Oportunidad anunciada":""}</p>
 {o.state==="En Radar"&&!o.announced_at&&allowed(ctx)&&<button name="announce" value={o.id} className="mr-4 text-teal-800">Avisar como oportunidad</button>}
 {!o.withdrawn_at&&o.state!=="Vencida"&&<button className="text-red-700" name="withdraw" value={o.id}>Retirar oferta</button>}</form>)}
 <nav className="flex gap-5 text-teal-800">{page>1&&<a href={`?pagina=${page-1}`}>Anterior</a>}{start+20<total&&<a href={`?pagina=${page+1}`}>Siguiente</a>}</nav>
 </main>;
}
