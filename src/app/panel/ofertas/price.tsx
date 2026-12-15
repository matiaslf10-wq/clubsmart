"use client";
import {useState} from "react";
import {discount} from "./discount";
const money=(n:number)=>"$ "+n.toLocaleString("es-AR",{maximumFractionDigits:2});
export function Price({spaces,initial,notify}:{spaces:{id:string;name:string;price:number}[];initial:string;notify:boolean}){
 const [id,select]=useState(initial);
 const [mode,choose]=useState("percent");
 const [raw,edit]=useState("");
 const base=Number(spaces.find(s=>s.id===id)?.price??0);
 const result=discount(base,mode,raw);
 const input="block w-full rounded-lg border p-3";
 return <>
 <label>Espacio y tarifa habitual<select name="space" required className={input} value={id} onChange={e=>select(e.target.value)}>
 <option value="">Elegí un espacio</option>{spaces.map(s=><option key={s.id} value={s.id}>{s.name} · {money(Number(s.price))}</option>)}</select></label>
 <input type="hidden" name="base" value={base}/>
 <label>Tipo de descuento<select name="mode" className={input} value={mode} onChange={e=>{choose(e.target.value);edit("");}}>
 <option value="percent">Porcentaje</option><option value="final">Precio final en pesos</option></select></label>
 <label>{mode==="percent"?"Descuento (%)":"Precio promocional ($)"}<input name="value" type="number" required className={input} min="0.01" max={mode==="percent"?99.99:base-0.01} step="0.01" value={raw} onChange={e=>edit(e.target.value)}/></label>
 <div aria-live="polite" className="rounded-xl bg-teal-50 p-4 text-teal-950">{result?
 <><strong>Precio final {money(result.price)}</strong><p>Ahorro de {money(result.saved)} · {result.percent} %</p></>: "Elegí un espacio e ingresá un descuento que deje un precio positivo menor a la tarifa habitual."}</div>
 {notify&&<label><input type="checkbox" name="notify" value="yes"/> Avisar como oportunidad en la app
 <span className="block text-sm">La verán en Inicio quienes activaron avisos para esta actividad o para establecimientos a los que se sumaron. Sin marcar, se publica solo en Radar.</span></label>}
 <button disabled={!result} className="rounded-xl bg-teal-900 p-3 text-white disabled:opacity-50">Publicar en Radar</button>
 </>;
}
