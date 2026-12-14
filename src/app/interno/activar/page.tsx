import {notFound,redirect} from "next/navigation";
import {createAdminClient} from "@/lib/supabase/admin";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
async function requestInvite(form:FormData){
  "use server";
  if(process.env.CLUBSMART_INTERNAL_PANEL_ENABLED!=="true")notFound();
  const mailbox=String(form.get("email")||"").trim().toLowerCase();
  const db=createAdminClient();
  const allowed=await db.rpc("staff_first_access",{operation:"request",mailbox});
  if(allowed.data===true){
    const {data,error}=await db.auth.admin.inviteUserByEmail(mailbox,{redirectTo:"https://clubsmart.vercel.app/auth/crear-clave"});
    if(!error&&data.user)await db.rpc("staff_first_access",{operation:"bind",account_id:data.user.id});
  }
  redirect("/interno/activar?solicitado=1");
}
export default async function Page({searchParams}:{searchParams:Promise<{solicitado?:string}>}){
 if(process.env.CLUBSMART_INTERNAL_PANEL_ENABLED!=="true")notFound();
 return <main className="min-h-screen grid place-items-center bg-slate-100 p-6"><section className="max-w-md rounded-2xl bg-white p-8 shadow">
 <h1 className="text-2xl font-bold">ClubSmart · Primer acceso</h1>
 {(await searchParams).solicitado?<p>Si la cuenta está habilitada para la activación inicial, revisá tu correo. Después de crear tu clave, ingresá en /interno.</p>:
 <form action={requestInvite} className="space-y-4 mt-6">
 <label>Correo autorizado<input className="input" name="email" type="email" required autoComplete="off"/></label>
 <button type="submit" className="rounded-xl bg-teal-800 p-3 text-white">Enviar invitación</button></form>}
 </section></main>
}
