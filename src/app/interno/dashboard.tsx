"use client";
import Notices,{type Notify} from "./notices";
import Insights,{type Report} from "./insights";
import Finance,{type Ledger} from "./finance";
import Rates,{type RateAction} from "./rates";
import Team,{roles,sections,type Role,type Manage} from "./team";
import {useEffect,useState} from "react";
import {profiles} from "@/lib/establishments";

const labels={paid:"Ingresos cobrados",volume:"Volumen operado",fees:"Comisiones generadas",due:"Pendiente total",late:"Deuda vencida",bookings:"Reservas",cancelled:"Canceladas",discounts:"Con descuento",capacity:"Ocupación"};
type Metric=keyof typeof labels;
type Kind="clubs"|"people";
type Row={id:string;name:string;active:boolean;joined:string|null;zone?:string;published?:boolean;links?:string[];kind?:keyof typeof profiles;used?:number}&Partial<Record<Metric,number>>;
type Data={role:Role;account:string;rev:number;starts?:Record<string,number>;ledger:Ledger;canWrite:boolean;month:string;today:string;clubs:Row[];people:Row[];watch:string[];sports:{club_id:string;name:string;total:number}[]};
const metrics=Object.keys(labels) as Metric[];
const fmt=(n:number)=>n.toLocaleString("es-AR",{maximumFractionDigits:2});
const sum=(list:Row[],k:Metric|"used")=>list.reduce((n,x)=>n+(x[k]??0),0);
function value(list:Row[],k:Metric){
 const n=sum(list,k);
 if(k==="capacity")return n?fmt(100*sum(list,"used")/n)+" %":"Sin agenda";
 if(metrics.indexOf(k)<5)return list.some(r=>r[k]!=null)?"$ "+fmt(n):"Sin registros";
 return fmt(n);
}
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const type=(r:Row)=>r.kind?profiles[r.kind]?.[0]:"";
const tabs={home:"Resumen",clubs:"Establecimientos",people:"Personas",money:"Movimientos",debt:"Deudas",notices:"Avisos",insights:"Indicadores",team:"Equipo y auditoría",rates:"Tarifas"};
const months=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
export default function Dashboard({initial,load,notify,insights,team,status,rates,demo=false}:{rates:RateAction;team:Manage;status:()=>Promise<{id:string;rev:number}|null>;insights:(m:string)=>Promise<Report>;notify:Notify;initial:Data;load:(month:string,kind?:Kind,id?:string,follow?:boolean,cmd?:object)=>Promise<Data>;demo?:boolean}){
 const [d,set]=useState(initial),[tab,view]=useState<keyof typeof tabs>(demo&&initial.role==="root"?"rates":sections[initial.role][0] as keyof typeof tabs),[query,search]=useState(""),[filter,pick]=useState(""),[focus,select]=useState(""),[busy,wait]=useState(false),[error,note]=useState("");
 const [subset,limit]=useState<string[]|null>(null),[heading,title]=useState("");
 const allowed=sections[initial.role];
 const [blocked,block]=useState(false)
 useEffect(()=>{
 if(demo)return;
 let live=true;
 const check=async()=>{try{const x=await status();if(live&&(!x||x.rev!==initial.rev||x.id!==initial.account))block(true)}catch{if(live)block(true)}}
 const interval=setInterval(check,30000)
 window.addEventListener("focus",check)
 return ()=>{live=false;clearInterval(interval);window.removeEventListener("focus",check)}
 },[demo,status,initial])
 if(blocked||initial.rev!==d.rev||d.account!==initial.account)return <div className="csdesk"><main><h1>Acceso en pausa</h1><p>Volvé a validar tu sesión y permisos.</p><button onClick={()=>window.location.reload()}>Volver a ingresar</button></main></div>
 const kind=tab==="people"?"people":"clubs";
 function go(t:keyof typeof tabs,f="",ids:string[]|null=null,h=""){if(!allowed.includes(t))return;view(t);pick(f);search("");select("");limit(ids);title(h)}
 async function request(month:string,id?:string){
 if(busy||!month)return;
 wait(true);note("");
 try{set(await load(month,id?kind:undefined,id,id?!d.watch.includes(kind+id):undefined));if(month!==d.month&&tab!=="money"&&tab!=="debt"&&tab!=="insights")go("home")}
 catch{note("No se actualizó el panel. Revisá el acceso y volvé a intentar.")}
 finally{wait(false)}
 }
 const followed=(r:Row)=>d.watch.includes(kind+r.id);
 const joined=(r:Row)=>r.joined?.startsWith(d.month);
 const rows=d[kind].filter(r=>(!subset||subset.includes(r.id))&&norm([r.name,r.id,r.zone,type(r)].join(" ")).includes(norm(query.trim()))&&
 (!filter||(filter==="active"?r.active:filter==="off"?!r.active:filter==="watch"?followed(r):filter==="new"?joined(r):filter==="hidden"?!r.published:(r[filter as Metric]??0)>0)))
 .sort((a,b)=>((b[filter as Metric]??0)-(a[filter as Metric]??0))||a.name.localeCompare(b.name));
 const row=rows.find(x=>x.id===focus);
 const series=Array.from({length:6},(_,i)=>{
 const dt=new Date(d.month+"-01T00:00Z");dt.setUTCMonth(dt.getUTCMonth()+i-5);
 const key=dt.toISOString().slice(0,7);
 return {key,label:months[dt.getUTCMonth()],people:d.people.filter(r=>r.joined?.startsWith(key)).length,clubs:d.clubs.filter(r=>r.joined?.startsWith(key)).length}
 });
 const peak=Math.max(1,...series.map(s=>s.people+s.clubs));
 function ranking(sport:boolean){
 const groups=new Map<string,{count:number;ids:string[]}>();
 for(const x of sport?d.sports:d.clubs.map(r=>({name:r.zone||"Sin ubicación",club_id:r.id,total:1}))){
 const g=groups.get(x.name)??{count:0,ids:[]};g.count+=x.total;g.ids.push(x.club_id);groups.set(x.name,g)
 }
 const sorted=[...groups].sort((a,b)=>b[1].count-a[1].count);
 return <section><h2>{sport?"Inscripciones por actividad":"Establecimientos por zona"}</h2>
 <small>{sport?"Altas del mes que siguen activas":"Distribución actual"}</small>
 <div className="rank">{!sorted.length&&<p>Sin registros</p>}{sorted.map(([label,g])=><button key={label} onClick={()=>go("clubs","",g.ids,label)}>{label}<b>{fmt(g.count)} ›</b><i style={{width:100*g.count/sorted[0][1].count+"%"}}/></button>)}</div></section>
 }
 return <div className="csdesk">
 <header><strong>Club<span>Smart</span></strong><nav>{(Object.keys(tabs) as (keyof typeof tabs)[]).filter(t=>allowed.includes(t)).map(t=><button key={t} aria-pressed={tab===t} onClick={()=>go(t)}>{tabs[t]}</button>)}</nav><small>{demo?"DEMO · DATOS FICTICIOS":roles[d.role]}</small></header>
 <main><div className="line"><div><small>GESTIÓN INTERNA / {tab==="home"?"A1":tab==="money"?"A3":tab==="debt"?"A4":tab==="notices"?"A5":tab==="insights"?"A6":tab==="team"?"A7":tab==="rates"?"A8":"A2"}</small><h1>{tab==="home"?"Resumen ejecutivo":tabs[tab]}</h1></div>
 {tab!=="notices"&&tab!=="team"&&tab!=="rates"&&<div><select aria-label="Mes" value={d.month} disabled={busy} onChange={e=>request(e.target.value)}>{Array.from({length:Math.max(24,12*(Number(d.today.slice(0,4))-Number(d.month.slice(0,4))+1))},(_,i)=>{const date=new Date(d.today+"-01T00:00Z");date.setUTCMonth(date.getUTCMonth()-i);const key=date.toISOString().slice(0,7);return <option key={key} value={key}>{date.toLocaleDateString("es-AR",{month:"long",year:"numeric",timeZone:"UTC"})}</option>})}</select> <button disabled={busy} onClick={()=>request(d.month)}>{busy?"Cargando…":"Actualizar"}</button></div>}</div>
 {error&&<p role="alert">{error}</p>}
 {tab==="rates"?<Rates run={rates} clubs={d.clubs} edit={d.role==="root"} changed={()=>request(d.month)}/>:tab==="team"?<Team run={team} demo={demo}/>:tab==="insights"?<Insights key={d.month} data={d} run={insights} open={id=>go("clubs","",[id])}/>:tab==="notices"?<Notices promoOnly={d.role==="marketing"} run={notify} clubs={d.clubs} demo={demo}/>:tab==="money"||tab==="debt"?<Finance key={tab+d.month+heading} data={d} debt={tab==="debt"} club={heading} busy={busy} save={async cmd=>{
 wait(true);note("");
 try{set(await load(d.month,undefined,undefined,undefined,cmd))}finally{wait(false)}
 }} open={id=>go("clubs","",[id])}/>:tab==="home"?<>
 <div className="cards">{metrics.slice(0,5).map(k=><button key={k} onClick={()=>go("clubs",k)}><span>{labels[k]} ›</span><b>{value(d.clubs,k)}</b><small>{k==="late"?"Incluida en pendientes":k==="due"?"Saldo actual":k==="volume"?"Pagos verificados":"ClubSmart · mes"}</small></button>)}</div>
 <div className="grid"><section><h2>Altas mensuales</h2><small>Personas y establecimientos · últimos seis meses</small>
 <div className="chart">{series.map(s=><button key={s.key} title={s.key} onClick={()=>request(s.key)}><b>{s.people+s.clubs}</b><i style={{height:105*s.people/peak}}/>{s.clubs>0&&<i style={{height:105*s.clubs/peak}}/>}<span>{s.label}</span></button>)}</div><small>● Personas　<span>● Establecimientos</span></small></section>
 {(["clubs","people"] as Kind[]).map(t=><section key={t}><h2>{tabs[t]}</h2>
 {([["Registrados","",d[t].length],[t==="clubs"?"Activos":"Con acceso en 30 días","active",d[t].filter(x=>x.active).length],["Altas del mes","new",d[t].filter(joined).length],["Mi seguimiento","watch",d[t].filter(x=>d.watch.includes(t+x.id)).length]] as const).map(([l,f,n])=><button className="stat" key={l} onClick={()=>go(t,f)}>{l}<b>{fmt(n)} ›</b></button>)}</section>)}</div>
 <section><h2>Turnos del mes</h2><div className="ops">{metrics.slice(5).map(k=><button key={k} onClick={()=>go("clubs",k)}>{labels[k]} ›<b>{value(d.clubs,k)}</b></button>)}</div>
 <small>Por fecha del turno. Ocupación estimada con horas confirmadas sobre la agenda vigente. Descuentos confirmados desde el inicio del registro.</small></section>
 <div className="grid pair">{ranking(true)}{ranking(false)}</div>
 <small>Importes en ARS. Cobros por fecha de acreditación de la comisión. Saldos, estados y vínculos al día de hoy. Altas según perfiles existentes. La actividad de personas se estima por último inicio de sesión.</small>
 </>:<>
 {allowed.includes("home")&&<button onClick={()=>go("home")}>‹ Resumen</button>} {heading&&<b>{heading}</b>}
 <section><div className="line"><input placeholder={kind==="clubs"?"Nombre, zona, tipo o ID":"Nombre o ID"} value={query} onChange={e=>{search(e.target.value);select("")}}/>
 <select aria-label="Filtrar" value={filter} onChange={e=>{pick(e.target.value);select("")}}>
 <option value="">Todos</option><option value="watch">Mi seguimiento</option><option value="new">Altas del mes</option><option value="active">{kind==="people"?"Ingreso en 30 días":"Activos"}</option><option value="off">{kind==="people"?"Sin ingreso reciente":"Inactivos"}</option>
 {kind==="clubs"&&<><option value="hidden">Sin publicar</option>{metrics.filter((_,i)=>i>=5||d.canWrite||d.role==="analyst"&&i<3&&i!==1).map(k=><option key={k} value={k}>{labels[k]}</option>)}</>}</select>
 <button onClick={()=>go(kind)}>Limpiar filtros</button></div>
 <p>{rows.length} {rows.length===1?"resultado":"resultados"} {metrics.includes(filter as Metric)&&" · "+value(rows,filter as Metric)}</p>
 {row&&<article><div className="line"><h2>{row.name||"Sin nombre"}</h2><button onClick={()=>select("")}>Cerrar ficha</button></div>
 <small>{row.id} · Alta {row.joined??"sin fecha"}</small>
 <p>{row.links?"Perfil personal":type(row)+" · "+(row.zone||"Sin ubicación")+" · "+(row.published?"Publicado":"Sin publicar")}</p>
 {!row.links&&<div className="details">{metrics.filter((_,i)=>i>=5||d.canWrite||d.role==="analyst"&&i<3&&i!==1).map(k=><div key={k}>{labels[k]}<b>{value([row],k)}</b></div>)}</div>}
 {kind==="clubs"&&d.canWrite&&<><button onClick={()=>go("money","",null,row.id)}>Ver movimientos</button>{" "}<button onClick={()=>go("debt","",null,row.id)}>Ver deudas</button>{" "}</>}
 <button disabled={busy} onClick={()=>request(d.month,row.id)}>{followed(row)?"Quitar de seguimiento":"Agregar a seguimiento"}</button>{" "}
 {allowed.includes("people")&&<button onClick={()=>row.links?go("clubs","",row.links,row.name):go("people","",d.people.filter(p=>p.links?.includes(row.id)).map(p=>p.id),row.name)}>{row.links?"Establecimientos vinculados":"Personas vinculadas"}</button>}</article>}
 <div className="list">{rows.map(r=><button key={r.id} onClick={()=>{select(r.id);window.scrollTo(0,0)}}><strong>{followed(r)?"★ ":""}{r.name||"Sin nombre"}</strong><span>{r.links?r.links.length+" vínculos":r.zone||"Sin zona"}</span><span>{r.links?r.active?"Ingreso reciente":"Sin ingreso reciente":r.active?"Activo":"Inactivo"}</span><b>{metrics.includes(filter as Metric)?value([r],filter as Metric):r.joined} ›</b></button>)}</div>
 {!rows.length&&<p>No hay coincidencias para estos filtros.</p>}</section></>}
 </main></div>
}
