import {getAdminContext} from "@/lib/auth/admin-context";
import {createAdminClient} from "@/lib/supabase/admin";
import {redirect} from "next/navigation";
import {Desk} from "./desk";

async function access(){
 const ctx=await getAdminContext();
 if(!ctx.commercialAccessEnabled||!["admin","owner"].includes(ctx.role))redirect("/panel");
 return ctx.clubId;
}
async function send(club:string,id:string,msg:string|null){
 "use server";
 const c=await access();
 if(c!==club)throw Error("Cambió el establecimiento");
 const {data,error}=await createAdminClient().rpc("club_chat",{c,t:id,msg});
 if(error||!data)throw Error("Chat no disponible");
 return data;
}
async function run(club:string,op:string,payload:Record<string,string>){
 "use server";
 const c=await access();
 if(c!==club)throw new Error("Cambió el establecimiento");
 const {data,error}=await createAdminClient().rpc("coach_desk",{c,op,payload});
 if(error||!data)return null;
 const cvs:Record<string,string>[]=[...data.profiles,...data.contacts].map(row=>row.cv).filter(Boolean);
 const paths=[...new Set(cvs.map(cv=>cv.photoMember).filter(Boolean).map(id=>id+"/profile"))];
 const urls=new Map<string,string>();
 const accounts=paths.filter(p=>p.startsWith("account:"));
 if(accounts.length){
   const result=await createAdminClient().storage.from("account-photos").createSignedUrls(accounts.map(p=>p.slice(8)),900);
   for(const item of result.data??[])if(item.path&&item.signedUrl)urls.set("account:"+item.path,item.signedUrl);
 }
 if(paths.some(p=>!p.startsWith("account:"))){
   const result=await createAdminClient().storage.from("member-photos").createSignedUrls(paths.filter(p=>!p.startsWith("account:")),900);
   for(const item of result.data??[])if(item.path&&item.signedUrl)urls.set(item.path,item.signedUrl);
 }
 for(const cv of cvs){
   cv.photoUrl=urls.get(cv.photoMember+"/profile")??"";
   delete cv.photoMember;
 }
 return data;
}
export default async function Page(){
 const c=await access();
 const data=await run(c,"read",{});
 if(!data)return <p>Revisá que la sede esté publicada y que el módulo esté disponible.</p>;
 return <Desk send={send} initial={data} run={run}/>;
}
