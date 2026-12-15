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
   const {error}=await db.from("radar_offers").update({withdrawn_at:new Date().toISOString()})
    .eq("id",field("withdraw")).eq("club_id",ctx.clubId).is("withdrawn_at",null);
   if(error)redirect("/panel/ofertas?error=1");
 }else{
   const notify=field("notify")==="yes";
   const {data:space}=await db.from("club_spaces").select("price").eq("id",field("space")).eq("club_id",ctx.clubId).eq("organization_id",ctx.organizationId).maybeSingle();
   const amount=discount(Number(space?.price),field("mode"),field("value"));
   if(!space||Number(space.price)!==Number(field("base"))||!amount||(notify&&!allowed(ctx)))redirect("/panel/ofertas?error=1");
   const {error}=await db.from("radar_offers").insert({club_id:ctx.clubId,space_id:field("space"),
    audience:field("audience")||"all",activity:field("activity"),day:field("date"),hour:field("time"),price:amount.price,announced_at:notify?new Date().toISOString():null,author_id:ctx.userId});
   if(error)redirect("/panel/ofertas?error=1");
 }
 revalidatePath("/panel/ofertas");
 redirect("/panel/ofertas");
}
export default async function Offers({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const ctx=await access(),db=createAdminClient(),q=await searchParams;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires"}).format(new Date());
 const [spaces,offers]=await Promise.all([
 db.from("club_spaces").select("id,name,price").eq("club_id",ctx.clubId).eq("organization_id",ctx.organizationId).eq("active",true).eq("publicly_bookable",true),
 db.from("radar_offers").select("id,space_id,activity,day,hour,price,announced_at").eq("club_id",ctx.clubId).is("withdrawn_at",null).gte("day",today).order("day").order("hour")
 ]);
 if(spaces.error||offers.error)return <p>No pudimos consultar las ofertas.</p>;
 const input="block w-full rounded-lg border p-3";
 return <main className="mx-auto max-w-3xl space-y-5">
 <h1 className="text-3xl font-bold">Ofertas · {ctx.clubName}</h1>
 <p>Los turnos libres se muestran en Radar hasta su inicio. Si se ocupan por otro canal, se ocultan mientras estén ocupados.</p>
 {q.error&&<p role="alert">No se guardó el cambio. Revisá la disponibilidad, el precio y si ya existe una oferta para ese turno.</p>}
 {spaces.data.length>0?<form action={save} className="grid gap-4 rounded-2xl border bg-white p-5">
 <input type="hidden" name="club" value={ctx.clubId}/>
 <label>Actividad<input className={input} name="activity" required minLength={2} maxLength={50} placeholder="Ej. Fútbol 5"/></label>
 <label>Fecha<input className={input} type="date" name="date" required min={today} defaultValue={q.fecha??today}/></label>
 <label>Hora argentina<input className={input} type="time" name="time" required defaultValue={q.hora}/></label>
 <label>¿Quién puede reservar con descuento?<select className="block w-full rounded-lg border p-3" name="audience"><option value="all">Cualquier persona</option><option value="community">Mi comunidad · pueden sumarse gratis</option><option value="members">Solo socios activos vinculados</option></select></label>
 <small>Todas las ofertas aparecen en Radar. El beneficio se verifica al reservar.</small>
 <Price spaces={spaces.data} initial={q.espacio??""} notify={allowed(ctx)}/>
 </form>:<p>Habilitá un espacio con reservas públicas.</p>}
 <h2 className="font-bold">Ofertas de hoy y próximas sin retirar</h2>
 {offers.data.map(o=><form key={o.id} action={save} className="rounded-xl border bg-white p-4">
 <input type="hidden" name="club" value={ctx.clubId}/>
 <p>{o.activity} · {spaces.data.find(s=>s.id===o.space_id)?.name??"Espacio inactivo"} · {o.day} · {o.hour.slice(0,5)} · $ {o.price}</p>
 {o.announced_at?<p>Oportunidad anunciada</p>:allowed(ctx)&&<button name="announce" value={o.id} className="mr-4 text-teal-800">Avisar como oportunidad</button>}
 <button className="text-red-700" name="withdraw" value={o.id}>Retirar oferta</button></form>)}
 </main>;
}
