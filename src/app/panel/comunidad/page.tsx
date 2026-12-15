import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCapability } from "@/lib/capabilities/require-capability";
import { canSendNotifications,canViewNotifications,canManageNotifications } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

async function access(){
  const ctx=await requireCapability("member.notifications");
  if(!canViewNotifications(ctx.role)) redirect("/panel");
  return ctx;
}
async function change(form:FormData){
  "use server";
  const ctx=await access();
  if(form.get("club")!==ctx.clubId) redirect("/panel/comunidad?error=1");
  const db=createAdminClient();
  const id=form.get("withdraw");
  if(id){
    if(!canManageNotifications(ctx.role)) redirect("/panel");
    const {error,data}=await db.from("community_posts").update({withdrawn_at:new Date().toISOString()})
      .eq("club_id",ctx.clubId).eq("id",String(id)).is("withdrawn_at",null).select("id").maybeSingle();
    if(error||!data) redirect("/panel/comunidad?error=1");
  }else{
    if(!canSendNotifications(ctx.role)) redirect("/panel");
    const title=String(form.get("title")??"").trim();
    const body=String(form.get("body")??"").trim();
    const {data}=await db.from("clubs").select("id").eq("id",ctx.clubId).eq("organization_id",ctx.organizationId)
      .eq("active",true).eq("is_published",true).maybeSingle();
    if(!data||!title||title.length>90||!body||body.length>1200) redirect("/panel/comunidad?error=1");
    const {error}=await db.from("community_posts").insert({club_id:ctx.clubId,author_id:ctx.userId,title,body});
    if(error) redirect("/panel/comunidad?error=1");
  }
  revalidatePath("/panel/comunidad");
  redirect("/panel/comunidad");
}

export default async function CommunityPage({searchParams}:{searchParams:Promise<{error?:string}>}){
  const ctx=await access();
  const db=createAdminClient();
  const [audience,posts]=await Promise.all([
    db.from("community_follows").select("club_id",{count:"exact",head:true}).eq("club_id",ctx.clubId),
    db.from("community_posts").select("id,title,body,published_at,banco:community_marks(count),leidos:community_marks(count),guardados:community_marks(count)")
      .eq("banco.kind","like").eq("leidos.kind","read").eq("guardados.kind","save").eq("club_id",ctx.clubId)
      .is("withdrawn_at",null).order("published_at",{ascending:false})
  ]);
  if(audience.error||posts.error) return <p role="alert">No se pudo cargar la comunidad.</p>;
  return <main className="mx-auto max-w-3xl space-y-5">
    <p>{ctx.clubName} · {audience.count===1?"1 persona se sumó":`${audience.count??0} personas se sumaron`} a tu comunidad</p>
    <h1 className="text-3xl font-bold">Comunidad</h1>
    <p>Las novedades son públicas en la app. Usá Notificaciones para avisos privados.</p>
    {(await searchParams).error&&<p role="alert">No se guardó el cambio. Revisá el contenido y que la sede esté publicada.</p>}
    {canSendNotifications(ctx.role)&&<form action={change} className="grid gap-4 rounded-2xl bg-white p-6">
      <input type="hidden" name="club" value={ctx.clubId}/>
      <label>Título<input required name="title" maxLength={90} className="w-full rounded-xl border p-3"/></label>
      <label>Novedad<textarea required name="body" maxLength={1200} rows={4} className="w-full rounded-xl border p-3"/></label>
      <button className="rounded-xl bg-teal-900 p-3 text-white">Publicar en la app</button>
    </form>}
    <h2 className="text-xl font-bold">Publicaciones activas</h2>
    {!posts.data?.length&&<p>Todavía no hay novedades.</p>}
    {posts.data?.map(p=><article key={p.id} className="space-y-3 rounded-2xl border bg-white p-5 break-words">
      <small>{new Date(p.published_at).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"})}</small>
      <h3 className="font-bold">{p.title}</h3><p className="whitespace-pre-wrap">{p.body}</p>
      <ul aria-label="Interacciones de la publicación" className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm font-medium text-slate-700">
        <li className="rounded-full bg-teal-50 px-3 py-1.5 font-bold text-teal-900"><span aria-hidden="true">✊</span> Banco · {p.banco?.[0]?.count??0}</li>
        <li className="rounded-full bg-slate-50 px-3 py-1.5">Marcados como leídos · {p.leidos?.[0]?.count??0}</li>
        <li className="rounded-full bg-slate-50 px-3 py-1.5">Guardados · {p.guardados?.[0]?.count??0}</li>
      </ul>
      {canManageNotifications(ctx.role)&&<form action={change}>
        <input type="hidden" name="club" value={ctx.clubId}/>
        <button name="withdraw" value={p.id} className="font-semibold text-red-700">Retirar publicación</button>
      </form>}
    </article>)}
  </main>;
}
