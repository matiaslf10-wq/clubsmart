"use client";
import {useState} from "react";
import {discount} from "./discount";
const money=(n:number)=>"$ "+n.toLocaleString("es-AR",{maximumFractionDigits:2});
type Slot={space:string;date:string;hour:string;finish:string};
export function Price({spaces,initial,notify,slots,day,time}:{slots:Slot[];day?:string;time?:string;spaces:{id:string;name:string;price:number}[];initial:string;notify:boolean}){
 const [id,select]=useState(initial);
 const [chosen,pick]=useState(day??"");
 const available=slots.filter(s=>s.space===id);
 const days=[...new Set(available.map(s=>s.date))];
 const date=days.includes(chosen)?chosen:days[0]??"";
 const times=available.filter(s=>s.date===date);
 const [mode,choose]=useState("percent");
 const [raw,edit]=useState("");
 const base=Number(spaces.find(s=>s.id===id)?.price??0);
 const result=discount(base,mode,raw);
 const input="block w-full rounded-lg border p-3";
 return <>
 <label>Espacio y tarifa habitual<select name="space" required className={input} value={id} onChange={e=>{select(e.target.value);pick("");}}>
 <option value="">Elegí un espacio</option>{spaces.map(s=><option key={s.id} value={s.id}>{s.name} · {money(Number(s.price))}</option>)}</select></label>
 {id&&!days.length&&<p role="status">No hay turnos libres para ofrecer en los próximos 90 días. Revisá los horarios, la tarifa, las reservas y las ofertas vigentes.</p>}
 <div className="grid gap-3 sm:grid-cols-2">
 <label>Fecha disponible<select required className={input} name="date" value={date} disabled={!date} onChange={e=>pick(e.target.value)}>
 {!date&&<option value="">Sin fecha</option>}
 {days.map(d=><option key={d} value={d}>{new Date(d+"T12:00:00Z").toLocaleDateString("es-AR",{weekday:"short",day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"})}</option>)}
 </select></label>
 <label>Turno libre · hora argentina<select className={input} name="time" key={id+date} required disabled={!date} defaultValue={date===day&&times.some(t=>t.hour===time)?time:""}>
 <option value="">Elegí un turno</option>
 {times.map(t=><option key={t.hour} value={t.hour}>{t.hour} – {t.finish}{t.finish<=t.hour?" (+1 día)":""}</option>)}
 </select></label></div>
 <input type="hidden" name="base" value={base}/>
 <label>Tipo de descuento<select name="mode" className={input} value={mode} onChange={e=>{choose(e.target.value);edit("");}}>
 <option value="percent">Porcentaje</option><option value="final">Precio final en pesos</option></select></label>
 <label>{mode==="percent"?"Descuento (%)":"Precio promocional ($)"}<input name="value" type="number" required className={input} min="0.01" max={mode==="percent"?99.99:base-0.01} step="0.01" value={raw} onChange={e=>edit(e.target.value)}/></label>
 <div aria-live="polite" className="rounded-xl bg-teal-50 p-4 text-teal-950">{result?
 <><strong>Precio final {money(result.price)}</strong><p>Ahorro de {money(result.saved)} · {result.percent} %</p></>: "Elegí un espacio e ingresá un descuento que deje un precio positivo menor a la tarifa habitual."}</div>
 {notify&&<label><input type="checkbox" name="notify" value="yes"/> Avisar como oportunidad en la app
 <span className="block text-sm">La verán en Inicio quienes activaron avisos para esta actividad o para clubes que siguen. Sin marcar, se publica solo en Radar.</span></label>}
 <button disabled={!result||!date} className="rounded-xl bg-teal-900 p-3 text-white disabled:opacity-50">Publicar en Radar</button>
 </>;
}
