"use client";
import {Chat} from "./chat";
import {OfferBadge} from "./offers-link";
import {useState} from "react";
type CV=Record<string,string>;
type Point={lat:number|null;lon:number|null};
type Data={
 club:Point&{id:string;name:string};zones:(Point&{zone:string})[];
 profiles:{id:string;cv:CV;saved:boolean}[];
 jobs:{id:string;sport:string;schedule:string;details:string}[];
 contacts:{id:string;unread:number;stage:string;cv:CV|null;contact:string|null;sport:string|null;reply:string;message:string}[];
};
function distance(a:Point,b?:Point){
 if(!b||a.lat==null||a.lon==null||b.lat==null||b.lon==null)return Infinity;
 const d=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*d/2)**2+Math.cos(a.lat*d)*Math.cos(b.lat*d)*Math.sin((a.lon-b.lon)*d/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
const norm=(x:string)=>x.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function Resume({cv}:{cv:CV}){
 return <>{cv.photoUrl&&(
 // eslint-disable-next-line @next/next/no-img-element
 <img src={cv.photoUrl} alt={"Foto de "+cv.name} width={72} height={72} style={{borderRadius:"50%",objectFit:"cover",float:"right"}} onError={e=>{e.currentTarget.hidden=true}} key={cv.photoUrl}/>)}
 <h3>{cv.name}</h3><strong>{cv.sport} · {cv.level}</strong>
 <p>{[cv.zone,cv.mode,cv.schedule].filter(Boolean).join(" · ")}</p>
 <details><summary>Ver CV</summary>
 {Object.entries({bio:"Presentación",experience:"Experiencia",training:"Formación",certificates:"Certificaciones",references:"Referencias"}).map(([k,v])=>cv[k]?<p key={k}><strong>{v}</strong> · {cv[k]}</p>:null)}</details></>;
}
export function Desk({initial,run,send}:{send:Parameters<typeof Chat>[0]["send"];initial:Data;run:(club:string,op:string,payload:Record<string,string>)=>Promise<Data|null>}){
 const unseen=(data:Data)=>data.contacts.filter(t=>t.stage==="Enviada").length;
 const [d,set]=useState(initial),[tab,view]=useState(unseen(initial)?"Ofrecimientos":"Buscar profes"),[q,filter]=useState(""),[time,prefer]=useState(""),[saved,only]=useState(false);
 const [msg,note]=useState(""),[busy,lock]=useState(false);
 async function act(op:string,payload:Record<string,string>={},form?:HTMLFormElement){
   if(busy)return;
   lock(true);note("");
   try{const result=await run(d.club.id,op,payload);if(!result)throw new Error();
   form?.reset();
   set(result);
   window.dispatchEvent(new CustomEvent("clubsmart:offers",{detail:{clubId:d.club.id,count:unseen(result)}}));
   note(payload.stage==="Vista"?"Ofrecimiento marcado como visto":op==="read"?"Actualizado":"Cambio guardado");}
   catch{note("No se guardó el cambio. Revisá si ya existe una invitación o si cambió el estado.");}
   finally{lock(false);}
 }
 const active=d.contacts.filter(t=>t.stage!=="Retirada");
 const withdrawn=d.contacts.filter(t=>t.stage==="Retirada");
 const rows=d.profiles.filter(p=>(!saved||p.saved)&&norm(p.cv.sport).includes(norm(q))).map(p=>({...p,
   fit:Number(!!time&&norm(p.cv.schedule).includes(norm(time))),
   km:distance(d.club,d.zones.find(z=>norm(z.zone)===norm(p.cv.zone)))
 })).sort((a,b)=>b.fit-a.fit||a.km-b.km||a.cv.name.localeCompare(b.cv.name));
 return <div className="profes">
 <style>{`
 .profes{max-width:940px;margin:auto;color:#103e40;font:15px system-ui;overflow-wrap:anywhere}
 .profes h1{font-size:30px;font-weight:800;margin:8px 0 18px}.profes h3{font-size:19px;font-weight:700;margin:6px 0}
 .profes button,.profes input,.profes select,.profes textarea{font:inherit;color:inherit;padding:11px;border-radius:11px;background:white;border:1px solid #c5d8d4;max-width:100%}
 .profes button{font-weight:650;cursor:pointer;background:#e1f6ec}.profes button:disabled{opacity:.5}.profes .dark{background:#0d5953;color:white}
 .profes .line{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
 .profes article{border:1px solid #d0e0dc;background:white;padding:19px;border-radius:18px;margin-bottom:12px}
 .profes summary{cursor:pointer;font-weight:650;color:#096759;margin:12px 0}.profes p{margin:10px 0;white-space:pre-wrap;line-height:1.45}
 .profes small{color:#386863;font-size:14px}.profes textarea{display:block;width:100%;margin:10px 0}
 `}</style>
 <small>{d.club.name} · Equipo docente</small><h1>Oportunidades profesionales</h1>
 <div className="line">{["Buscar profes","Ofrecimientos","Vacantes"].map(t=><button key={t} className={tab===t?"dark":""} onClick={()=>{view(t);note("");if(t==="Ofrecimientos")void act("read");}}>{t} {t==="Ofrecimientos"&&<OfferBadge count={unseen(d)}/>}</button>)}
 <button onClick={()=>act("read")}>Actualizar</button></div>
 <p role="status">{busy?"Guardando…":msg}</p>
 {tab==="Buscar profes"?<>
 <div className="line"><input aria-label="Actividad" placeholder="Actividad, por ejemplo vóley" value={q} onChange={e=>filter(e.target.value)}/>
 <input aria-label="Horario preferido" placeholder="Priorizar horario" value={time} onChange={e=>prefer(e.target.value)}/>
 <button onClick={()=>only(!saved)}>{saved?"Ver todos":"Solo guardados"}</button></div>
 <p>{rows.length===0?"No hay perfiles para mostrar.":rows.length===1?"1 perfil":rows.length+" perfiles"} {rows.length>0&&"· La distancia es aproximada y no excluye candidatos."}</p>
 {rows.map(p=><article key={p.id}><small>{Number.isFinite(p.km)?p.km.toFixed(1)+" km aprox.":"Distancia sin informar"}{p.fit?" · Horario compatible":""}</small>
 <Resume cv={p.cv}/><button onClick={()=>act(p.saved?"unsave":"save",{id:p.id})}>{p.saved?"Quitar de guardados":"Guardar perfil"}</button>
 <form className="line" onSubmit={e=>{e.preventDefault();void act("invite",{id:p.id,reply:String(new FormData(e.currentTarget).get("reply"))},e.currentTarget);}}>
 <input readOnly={busy} name="reply" required maxLength={900} placeholder="Mensaje para el profe"/><button disabled={busy} className="dark">Invitar</button></form></article>)}
 </>:tab==="Ofrecimientos"?<>
 {!active.length&&<p>No hay ofrecimientos activos.</p>}
 {[...active].sort((a,b)=>Number(b.stage==="Enviada")-Number(a.stage==="Enviada")).map(t=><article key={t.id}><small>{t.sport??"Contacto directo"} · {t.stage==="Enviada"?<strong className="text-red-700">Sin ver</strong>:t.stage==="Vista"?"Visto":t.stage}</small>
 {t.cv&&<Resume cv={t.cv}/>} {t.contact&&<p>Contacto autorizado · {t.contact}</p>}
 {t.message&&<p>{t.message}</p>}{t.reply&&<p>Respuesta del club · {t.reply}</p>}
 {t.stage!=="Invitación"&&<Chat send={send} club={d.club.id} id={t.id} unread={t.unread} closed={t.stage==="Cerrada"}/>}
 {t.stage==="Enviada"&&<button disabled={busy} onClick={()=>act("reply",{id:t.id,stage:"Vista"})}>Marcar como visto</button>}
 {["Enviada","Vista","En conversación"].includes(t.stage)&&<form onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);void act("reply",{id:t.id,stage:String(f.get("stage")),reply:String(f.get("reply"))},e.currentTarget);}}>
 <textarea name="reply" placeholder="Respuesta" required maxLength={900} readOnly={busy}/>
 <div className="line"><select disabled={busy} name="stage"><option>En conversación</option><option>Aceptada</option><option>Cerrada</option></select><button disabled={busy} className="dark">Enviar respuesta</button></div></form>}
 </article>)}
 {withdrawn.length>0&&<details>
 <summary>Historial de propuestas retiradas ({withdrawn.length})</summary>
 {withdrawn.map(t=><p key={t.id}>{t.sport??"Contacto directo"} · Retirada{t.reply?" · "+t.reply:""}</p>)}
 </details>}
 </>:<>
 <article><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void act("post",{sport:String(f.get("sport")),schedule:String(f.get("schedule")),details:String(f.get("details"))});}}>
 <div className="line"><input name="sport" required minLength={2} maxLength={100} placeholder="Actividad"/><input name="schedule" required maxLength={200} placeholder="Días y horarios"/></div>
 <textarea name="details" required maxLength={1200} placeholder="Descripción de la vacante"/><button className="dark">Publicar vacante</button></form></article>
 {d.jobs.map(j=><article key={j.id}><h3>{j.sport}</h3><p>{j.schedule} · {j.details}</p><button onClick={()=>act("close",{id:j.id})}>Cerrar vacante y postulaciones pendientes</button></article>)}
 </>}
 </div>;
}
