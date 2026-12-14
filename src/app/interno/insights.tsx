"use client";
import { useState, useEffect } from "react";
type Search = {
  sport: string;
  zone: string;
  channel: string;
  n: number;
  misses: number;
};
export type Report = {
  through: string;
  previous: number;
  retained: number;
  current: number;
  hours: { hr: number; n: number }[];
  sports: { sport: string; n: number }[];
  taken: number;
  offered: number;
  campaigns: { kind: string; n: number; delivered: number; opened: number }[];
  searches: Search[];
};
type Input = {role:string;starts?:Record<string,number>;
  month: string;
  today: string;
  people: { joined: string | null }[];
  clubs: { id: string; name: string; fees?: number; paid?: number }[];
};
const fmt = (x: number) =>
  x.toLocaleString("es-AR", { maximumFractionDigits: 2 });
const pct = (x: number, n: number) =>
  n ? fmt((100 * x) / n) + " %" : "Sin base";
const hour = (x: number) => String(x).padStart(2, "0") + ":00";
function bars(rows: [string, number][]) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="rank">
      {!rows.length && <p>Sin datos del período.</p>}
      {rows.map(([name, n]) => (
        <div className="bar" key={name}>
          {name}
          <b>{fmt(n)}</b>
          <i style={{ width: (n * 100) / max + "%" }} />
        </div>
      ))}
    </div>
  );
}
export default function Insights({
  data,
  run,
  open,
}: {
  data: Input;
  run: (month: string) => Promise<Report>;
  open: (id: string) => void;
}) {
  const [result, set] = useState<Report>(),
    [error, fail] = useState(false),
    [channel, choose] = useState("slots"),
    [zone, area] = useState(""),
    [sport, pick] = useState("");
  useEffect(() => {
    let live = true;
    run(data.month)
      .then((r) => {
        if (live) {fail(false);set(r);}
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [data, run]);
  if (error)
    return (
      <p role="alert">
        No pudimos consultar los indicadores. Volvé a actualizar.
      </p>
    );
  if (!result) return <p>Cargando indicadores…</p>;
  const r = result;
  const months = Array.from({ length: 6 }, (_, i) => {
    const dt = new Date(data.month + "-01T00:00Z");
    dt.setUTCMonth(dt.getUTCMonth() + i - 5);
    const key = dt.toISOString().slice(0, 7);
    return {
      key,
      n: data.starts?(data.starts[key]??0):data.people.filter((x) => x.joined?.startsWith(key)).length,
    };
  });
  const peak = Math.max(1, ...months.map((x) => x.n));
  const clubs = data.clubs
    .filter((c) => c.fees != null || c.paid != null)
    .sort((a, b) => (b.fees ?? 0) - (a.fees ?? 0));
  const maxHour = Math.max(1, ...r.hours.map((x) => x.n));
  const minHour = Math.min(...r.hours.map((x) => x.n));
  const times = (n: number) =>
    r.hours
      .filter((h) => h.n === n)
      .map((x) => hour(x.hr))
      .join(", ");
  const pool = r.searches.filter((x) => x.channel === channel);
  const rows = pool.filter(
    (x) => (!zone || zone === x.zone) && (!sport || sport === x.sport),
  );
  const counts = new Map<string, number>();
  rows.forEach((x) => counts.set(x.sport, (counts.get(x.sport) ?? 0) + x.n));
  const signals = rows
    .filter(
      (x) => x.zone && x.n >= 10 && x.misses >= 5 && x.misses / x.n >= 0.4,
    )
    .sort((a, b) => b.misses - a.misses);
  const exportRows = () => {
    const content = [
      ["Mes", "Canal", "Zona", "Actividad", "Consultas", "Sin coincidencias"],
      ...rows.map((x) => [
        data.month,
        x.channel === "slots" ? "Turnos" : "Actividades",
        x.zone || "Sin zona",
        x.sport,
        x.n,
        x.misses,
      ]),
    ]
      .map((line) =>
        line
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^\s*[=+@-]/, "' $&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ClubSmart-demanda-" + data.month + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="insights">
      <p>
        Datos hasta el {r.through.split("-").reverse().join("/")}{" "}
        {data.month === data.today ? "· Mes en curso" : ""} · Hora argentina
      </p>
      <div className="ops">
        {[
          ["Nuevos perfiles", months[5].n, "Altas del mes"],
          [
            "Retención de reservas",
            pct(r.retained, r.previous),
            r.retained + " de " + r.previous + " cuentas previas",
          ],
          ["Cuentas con reservas", r.current, "Canal público"],
          [
            "Ofertas reservadas",
            pct(r.taken, r.offered),
            r.taken + " de " + r.offered + " turnos en Radar",
          ],
        ].map(([title, n, sub]) => (
          <div key={title}>
            {title}
            <b>{n}</b>
            <small>{sub}</small>
          </div>
        ))}
      </div>
      <div className="grid pair">
        <section>
          <h2>Crecimiento de la comunidad</h2>
          <small>Altas mensuales de perfiles existentes</small>
          <div className="trend">
            {months.map((x) => (
              <div key={x.key}>
                <b>{x.n}</b>
                <i style={{ height: (120 * x.n) / peak }} />
                {x.key.slice(5)}/{x.key.slice(2, 4)}
              </div>
            ))}
          </div>
          <small>
            Retención sobre cuentas con turnos confirmados o completados el mes
            anterior que repitieron este mes. Se toma la fecha del turno.
          </small>
        </section>
        {data.role!=="consultant"&&<section>
          <h2>Comisiones por establecimiento</h2>
          <small>Generadas / cobradas en el mes · ARS</small>
          <div className="rank">
            {clubs.map((c) => (
              <button key={c.id} onClick={() => open(c.id)}>
                {c.name}
                <b>
                  $ {fmt(c.fees ?? 0)} / $ {fmt(c.paid ?? 0)} ›
                </b>
              </button>
            ))}
            {!clubs.length && <p>Sin conciliaciones registradas.</p>}
          </div>
          <small>
            Los cobros pueden incluir meses anteriores. No se descuentan costos.
          </small>
        </section>}
      </div>
      <section>
        <h2>Reservas por hora de inicio</h2>
        <small>Turnos confirmados o completados de todos los canales</small>
        <div className="hours">
          {Array.from({ length: 24 }, (_, hr) => {
            const n = r.hours.find((h) => h.hr === hr)?.n ?? 0;
            return (
              <div key={hr} title={hour(hr) + " · " + n + " reservas"}>
                <b>{n || "·"}</b>
                <i
                  style={{
                    height: (n * 88) / maxHour,
                    background: n === maxHour ? "#087064" : "#7fcdb7",
                  }}
                />
                {hour(hr).slice(0, 2)}
              </div>
            );
          })}
        </div>
        {r.hours.length ? (
          <p>
            Mayor volumen a las <b>{times(maxHour)}</b> ({maxHour}).{" "}
            {minHour !== maxHour && (
              <>
                Menor volumen con reservas a las <b>{times(minHour)}</b> (
                {minHour}).
              </>
            )}
          </p>
        ) : (
          <p>Sin reservas en este período.</p>
        )}
        <small>
          Las horas sin reservas pueden corresponder a sedes cerradas.
        </small>
      </section>
      <div className="grid pair">
        <section>
          <h2>Actividades reservadas</h2>
          <small>
            Clasificación estimada por actividad de Radar o nombre del espacio
          </small>
          {bars(r.sports.map((x) => [x.sport, x.n]))}
        </section>
        <section>
          <h2>Alcance de los avisos</h2>
          <small>Aperturas únicas por destinatario de cada envío del mes</small>
          {!r.campaigns.length && <p>Sin publicaciones.</p>}
          {r.campaigns.map((c) => (
            <div key={c.kind} className="bar">
              {c.kind === "promo" ? "Comerciales" : "De servicio"} · {c.n}{" "}
              {c.n===1?"envío":"envíos"}
              <b>
                {c.opened}/{c.delivered} · {pct(c.opened, c.delivered)}
              </b>
              <i
                style={{
                  width: c.delivered ? (c.opened * 100) / c.delivered + "%" : 0,
                }}
              />
            </div>
          ))}
          <p>
            <small>
              Radar mide ofertas con reserva sobre el total de ofertas con turno
              en el período, incluidas las retiradas. No mide ventas adicionales
              atribuibles al descuento.
            </small>
          </p>
        </section>
      </div>
      <section>
        <div className="line">
          <h2>Demanda por zona</h2>
          <button disabled={!rows.length} onClick={exportRows}>
            Descargar CSV
          </button>
        </div>
        <div className="line">
          <select
            aria-label="Canal"
            value={channel}
            onChange={(e) => {
              choose(e.target.value);
              pick("");
              area("");
            }}
          >
            <option value="slots">Turnos</option>
            <option value="activities">Actividades</option>
          </select>
          <select
            aria-label="Zona"
            value={zone}
            onChange={(e) => area(e.target.value)}
          >
            <option value="">Todas las zonas</option>
            {[...new Set(pool.map((x) => x.zone).filter(Boolean))]
              .sort()
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
          <select
            aria-label="Deporte"
            value={sport}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Todos los deportes</option>
            {[...new Set(pool.map((x) => x.sport))].sort().map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div className="grid pair">
          <div>
            <h2>Búsquedas compartidas</h2>
            {bars([...counts].sort((a, b) => b[1] - a[1]))}
          </div>
          <div>
            <h2>Oportunidades para investigar</h2>
            {signals.map((x) => (
              <p className="signal" key={x.zone + x.sport}>
                <b>
                  {x.sport} · {x.zone}
                </b>
                <br />
                {x.misses} de {x.n} búsquedas sin coincidencia local (
                {pct(x.misses, x.n)}).
              </p>
            ))}
            {!signals.length && (
              <p>
                {rows.length
                  ? "Ninguna zona supera el umbral."
                  : "Sin datos para estos filtros."}
              </p>
            )}
            <small>
              Umbral piloto de 10 consultas por zona y deporte, con al menos 5
              sin coincidencia y un mínimo del 40 %. Validar horarios y nombres
              de espacios antes de ampliar la oferta.
            </small>
          </div>
        </div>
        <small>
          Solo búsquedas compartidas voluntariamente desde Explorar. Una persona
          puede hacer varias consultas. Las búsquedas sin localidad no generan
          recomendaciones de expansión.
        </small>
      </section>
    </div>
  );
}
