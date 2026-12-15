import {notFound} from "next/navigation";
import {createAdminClient} from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
export default async function Shared({params}:{params:Promise<{tipo:string;id:string}>}){
 const {tipo,id}=await params;
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))notFound();
 const db=createAdminClient();
 let title="",body="",route="",clubId="";
 if(tipo==="oferta"){
 const {data:o}=await db.from("live_radar").select("title,date,time,price").eq("offerId",id).maybeSingle();
 const {data:a}=await db.from("radar_offers").select("club_id,audience").eq("id",id).maybeSingle();
 if(!o||!a)notFound();
 clubId=a.club_id;title=o.title;body=o.date+" · "+o.time+" · $ "+o.price+(a.audience==="members"?" · Solo socios":a.audience==="community"?" · Sumate a la comunidad":"");route="radar";
 }else if(tipo==="actividad"){
 const {data:a}=await db.from("activities").select("club_id,name,category").eq("id",id).eq("active",true).eq("is_published",true).maybeSingle();
 if(!a)notFound();clubId=a.club_id;title=a.name;body=a.category;route="descubrir";
 }else if(tipo==="publicacion"){
 const {data:p}=await db.from("community_posts").select("club_id,title,body").eq("id",id).is("withdrawn_at",null).lte("published_at",new Date().toISOString()).maybeSingle();
 if(!p)notFound();clubId=p.club_id;title=p.title;body=p.body;route="comunidad";
 }else notFound();
 const {data:c}=await db.from("clubs").select("slug,name").eq("active",true).eq("is_published",true).eq("id",clubId).maybeSingle();
 if(!c)notFound();
 return <main className="max-w-lg mx-auto p-8 space-y-6 text-teal-950"><strong>ClubSmart · {c.name}</strong><h1 className="text-3xl font-bold">{title}</h1><p className="whitespace-pre-wrap">{body}</p><a className="block rounded-xl p-4 bg-teal-900 text-white" href={"clubsmartmobile://"+route}>Abrir en la app</a><a className="block underline" href={"/clubes/"+c.slug}>Ver establecimiento</a></main>
}
