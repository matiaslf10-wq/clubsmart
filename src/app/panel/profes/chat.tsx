"use client";
import {useCallback,useEffect,useState,useRef} from "react";
type Line={id:number;sender:string;sent:string;body:string};
export function Chat({club,id,unread,closed,send}:{club:string;id:string;unread:number;closed:boolean;send:(club:string,id:string,msg:string|null)=>Promise<Line[]>}){
 const [open,show]=useState(false),[rows,set]=useState<Line[]>([]),[error,note]=useState(""),[busy,wait]=useState(false),[read,seen]=useState(false);
 const current=useRef(0),sending=useRef(false);
 const sync=useCallback(async(form?:HTMLFormElement)=>{
 if(sending.current||document.hidden)return;
 const v=++current.current;
 const msg=form?String(new FormData(form).get("message")).trim():null;
 if(form&&!msg)return;
 if(form){sending.current=true;wait(true)}
 try{const data=await send(club,id,msg);if(v===current.current){set(data);seen(true);note("");form?.reset()}}
 catch{note("No se pudo actualizar el chat. Revisá antes de reenviar.")}
 finally{if(form){wait(false);sending.current=false}}
 },[send,club,id]);
 useEffect(()=>{if(!open)return;void sync();const timer=setInterval(()=>void sync(),15000);return ()=>{current.current++;clearInterval(timer)}},[open,sync]);
 return <div><button disabled={busy} onClick={()=>show(!open)}>{open?"Cerrar chat":"Chat privado"} {!open&&!read&&unread>0&&" · "+unread+" sin leer"}</button>
 {open&&<div className="mt-3 rounded-2xl bg-slate-50 p-4">
 <div className="max-h-80 overflow-auto">{rows.map(m=><p key={m.id} className={m.sender==="club"?"ml-10 rounded-xl bg-emerald-100 p-3":"mr-10 rounded-xl bg-white p-3"}><small>{m.sender==="club"?"Club":"Profe"} · {new Date(m.sent).toLocaleString("es-AR")}</small><br/>{m.body}</p>)}</div>
 {error&&<p role="alert">{error}</p>}
 {!closed&&<form onSubmit={e=>{e.preventDefault();void sync(e.currentTarget)}}><textarea placeholder="Escribí un mensaje privado" readOnly={busy} required name="message" maxLength={900}/><button disabled={busy}>Enviar al chat</button></form>}
 </div>}</div>
}
