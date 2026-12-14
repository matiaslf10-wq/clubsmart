import { generateReservationSlots, type AvailabilityRow, type ExistingReservation } from "@/lib/reservations/availability";

type Space = { id: string; name: string; minimum_reservation_minutes: number; slot_interval_minutes: number };
type Entry = ExistingReservation & {
  id: string; space_id: string; customer_name: string; amount: number|string;
  paid_amount: number|string; deposit_amount: number|string;
};
type Props = {
  date: string; spaces: Space[]; hours: (AvailabilityRow & {space_id: string})[];
  bookings: Entry[]; manage: boolean; financial: boolean; now: number;
};

export function Agenda({date,spaces,hours,bookings,manage,financial,now}: Props) {
  const times = new Set<string>();
  const columns = spaces.map(space => {
    const occupied = bookings.filter(r => r.space_id === space.id && ["pending","confirmed"].includes(r.status));
    const start = (r: Entry) => r.reservation_date < date ? "00:00" : r.start_time.slice(0,5);
    const end = (r: Entry) => r.reservation_end_date > date ? "24:00" : r.end_time.slice(0,5);
    const current = occupied.filter(r => r.reservation_date <= date && r.reservation_end_date >= date && end(r)>start(r));
    current.forEach(r => times.add(start(r)));
    const free = new Map<string,string>();
    if (space.minimum_reservation_minutes>0 && space.slot_interval_minutes>0) {
      for (const slot of generateReservationSlots({
        selectedDate:date, durationMinutes:space.minimum_reservation_minutes,
        intervalMinutes:space.slot_interval_minutes,
        availability:hours.filter(h=>h.space_id===space.id), reservations:occupied
      })) {
        const time = slot.start_time.slice(0,5);
        if (slot.start_date!==date || Date.parse(date+"T"+time+":00-03:00")<=now) continue;
        times.add(time);
        free.set(time,slot.label);
      }
    }
    return {space,current,start,end,free};
  });
  return <section className="cs-agenda">
    <style>{`
      .cs-agenda{margin:20px 0;background:white;color:#103b3d;border:1px solid #d9e5e4;border-radius:20px;padding:16px;min-width:0;max-width:100%}
      .cs-agenda h2{font-size:21px;font-weight:750;margin:0}
      .cs-agenda p{font-size:14px;color:#446560;margin:6px 0 15px}
      .cs-agenda .scroll{overflow:auto;max-height:68vh}
      .cs-agenda table{width:100%;border-collapse:separate;border-spacing:4px;text-align:left}
      .cs-agenda th{padding:11px;background:#103b3d;color:white;border-radius:8px;position:sticky;left:0;z-index:1}
      .cs-agenda thead th{top:0;left:auto;z-index:2;min-width:165px}
      .cs-agenda thead th:first-child{left:0;min-width:58px;z-index:3}
      .cs-agenda td{background:#f3f6f7;border-radius:10px;text-align:center}
      .cs-agenda .cell{display:block;text-align:left;border-radius:10px;padding:10px;color:#183f44;font-size:14px;font-weight:700;line-height:1.45;overflow-wrap:anywhere}
      .cs-agenda small{display:block;font-weight:500;font-size:13px}
      .cs-agenda a.cell:hover,.cs-agenda a.cell:focus-visible{outline:2px solid #126963;outline-offset:-2px}
      .cs-agenda .free{background:#ddf7df}.cs-agenda .pending{background:#fff0ca}.cs-agenda .confirmed{background:#dbeafe}
    `}</style>
    <h2>Agenda por espacio</h2>
    <p>{date.split("-").reverse().join("/")} · {manage?"Elegí un turno libre para reservar o una reserva para ver el detalle.":"Consultá los horarios y el detalle de cada reserva."} El guion indica que no hay un turno disponible a esa hora.</p>
    {!times.size ? <p>Sin reservas activas ni horarios libres para esta fecha.</p> :
      <div className="scroll"><table aria-label="Agenda por espacio">
        <thead><tr><th>Hora</th>{spaces.map(s=><th key={s.id}>{s.name}</th>)}</tr></thead>
        <tbody>{Array.from(times).sort().map(t=><tr key={t}><th scope="row">{t}</th>
          {columns.map(({space,current,start,end,free})=>{
            const r=current.find(x=>start(x)<=t && t<end(x));
            const balance=r?Math.max(0,Number(r.amount)-Number(r.paid_amount)):0;
            const detail = r && financial ? balance===0 ? "Saldado" :
              (Number(r.paid_amount)>0 ? Number(r.deposit_amount)>0 && Number(r.paid_amount)>=Number(r.deposit_amount) ? "Señada · " : "Pago parcial · " : "")+"Saldo $ "+balance.toLocaleString("es-AR") : "";
            const label=free.get(t);
            return <td key={space.id}>{r ?
              <a className={"cell "+r.status} href={"/panel/reservas/"+r.id}>
                {start(r)<t?"En curso":r.customer_name}
                <small>{r.status==="pending"?"Pendiente":"Confirmada"} · hasta {end(r)}</small>
                {detail && <small>{detail}</small>}
              </a> : label ? manage ?
              <a className="cell free" href={"/panel/reservas/nueva?"+new URLSearchParams({fecha:date,espacio:space.id,hora:t})}>Libre<small>{label}</small></a> :
              <span className="cell free">Libre<small>{label}</small></span> : "—"}</td>
          })}
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
