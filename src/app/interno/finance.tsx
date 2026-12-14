"use client";
import { useState } from "react";
const concepts: Record<string, string> = {
  reservation: "Reserva",
  membership: "Cuota",
  activity: "Actividad",
  deposit: "Seña",
};
type Entry = {
  event_key: string;
  club_id: string;
  concept: string;
  day: string;
  amount_ars: number;
  fee_ars: number | null;
  outstanding_ars: number | null;
  due_on: string | null;
  days_overdue: number;
  rate_bp: number | null;
  rate_id?: number | null;
  quote?: { id: number; label: string; bp: number; volume: number } | null;
  changed: boolean;
  receipts: { day: string; amount: number; ref: string }[];
};
export type Ledger = { day: string; rows: Entry[] };
const cash = (v: number) =>
  "$ " +
  v.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const date = (s: string) => s.split("-").reverse().join("/");
const cents = (n: number) => Math.round(n * 100);
const pending = (r: Entry) => r.fee_ars === null;
const age = (r: Entry) =>
  r.days_overdue > 60
    ? "Más de 60 días"
    : r.days_overdue > 30
      ? "31 a 60 días"
      : r.days_overdue
        ? "1 a 30 días"
        : "Sin vencer";
const status = (r: Entry) =>
  r.changed
    ? "Revisar origen"
    : pending(r)
      ? "Por conciliar"
      : !r.outstanding_ars
        ? "Saldada"
        : r.days_overdue
          ? "Vencida"
          : "A vencer";
export default function Finance({
  data,
  debt,
  club,
  busy,
  save,
  open,
}: {
  data: {
    clubs: { id: string; name: string }[];
    month: string;
    ledger: Ledger;
    canWrite: boolean;
  };
  debt: boolean;
  club: string;
  busy: boolean;
  save: (cmd: object) => Promise<void>;
  open: (id: string) => void;
}) {
  const [scope, choose] = useState(club),
    [filter, pick] = useState(""),
    [key, select] = useState(""),
    [note, msg] = useState(""),
    [rate, setRate] = useState(""),
    [amt, amount] = useState(""),
    [ref, reference] = useState(""),
    [day, when] = useState(""),
    [q, search] = useState("");
  const { month, ledger } = data;
  const name = (r: Entry) =>
    data.clubs.find((c) => c.id === r.club_id)?.name || r.club_id;
  const base = ledger.rows.filter(
    (r) =>
      (!scope || scope === r.club_id) &&
      (!q ||
        [name(r), r.event_key, ...r.receipts.map((x) => x.ref)]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase())),
  );
  const booked = base.filter((r) => r.day.startsWith(month)),
    due = base
      .filter((r) => Number(r.outstanding_ars) > 0)
      .sort(
        (a, b) =>
          b.days_overdue - a.days_overdue ||
          Number(b.outstanding_ars) - Number(a.outstanding_ars),
      );
  const receipts = (r: Entry) =>
    r.receipts.filter((x) => x.day.startsWith(month));
  const rows = (
    debt
      ? due
      : base.filter((r) => r.day.startsWith(month) || receipts(r).length)
  ).filter(
    (r) =>
      !filter ||
      (debt
        ? filter === "Vencidas"
          ? r.days_overdue > 0
          : age(r) === filter
        : filter === "Cobros del mes"
          ? receipts(r).length
          : status(r) === filter),
  );
  const sum = (xs: Entry[], f: (x: Entry) => number) =>
    cash(xs.reduce((a, r) => a + cents(f(r)), 0) / 100);
  const stats = debt
    ? [
        ["Pendiente", sum(due, (r) => Number(r.outstanding_ars))],
        [
          "Sin vencer",
          sum(due, (r) => (r.days_overdue ? 0 : Number(r.outstanding_ars))),
        ],
        [
          "Vencidas",
          sum(due, (r) => (r.days_overdue ? Number(r.outstanding_ars) : 0)),
        ],
        [
          "Con mora",
          new Set(due.filter((r) => r.days_overdue).map((r) => r.club_id))
            .size + " clubes",
        ],
      ]
    : [
        [
          "Volumen conciliado",
          sum(booked, (r) => (pending(r) ? 0 : r.amount_ars)),
        ],
        ["Comisiones", sum(booked, (r) => Number(r.fee_ars))],
        [
          "Cobros del mes",
          sum(base, (r) => receipts(r).reduce((v, x) => v + x.amount, 0)),
        ],
        ["Por conciliar", String(booked.filter(pending).length)],
      ];
  const selected = rows.find((r) => r.event_key === key);
  function start(r?: Entry) {
    select(r?.event_key || "");
    msg("");
    when(r && !pending(r) ? ledger.day : "");
    setRate("");
    amount("");
    reference("");
  }
  const bp = selected?.quote?.bp ?? Math.round(Number(rate) * 100);
  async function submit(r: Entry) {
    if (busy) return;
    const post = pending(r);
    try {
      await save({
        op: post ? "post" : "collect",
        key: r.event_key,
        club: r.club_id,
        sourceDay: r.day,
        amount: post ? r.amount_ars : Number(amt),
        bp,
        rateId: r.quote?.id,
        day,
        ref: ref.trim(),
      });
      start();
      msg(
        post
          ? "Comisión registrada."
          : "Cobro registrado. El saldo se actualizó.",
      );
    } catch {
      msg(
        "No se confirmó. Actualizá el panel y revisá la tarifa, el origen, la referencia y el saldo.",
      );
    }
  }
  return (
    <div className="ledger">
      <p>
        {debt
          ? "Saldo actual al " + date(ledger.day) + " · todos los períodos"
          : "Transferencias de cuotas y reservas · " + month + " · ARS"}
      </p>
      <div className="ops">
        {stats.map(([title, n]) => (
          <div key={title}>
            {title}
            <b>{n}</b>
          </div>
        ))}
      </div>
      <section>
        <div className="line">
          <input
            placeholder="Club o referencia"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              start();
            }}
          />
          <select
            aria-label="Establecimiento"
            value={scope}
            onChange={(e) => {
              choose(e.target.value);
              start();
            }}
          >
            <option value="">Todos los establecimientos</option>
            {data.clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Estado"
            value={filter}
            onChange={(e) => {
              pick(e.target.value);
              start();
            }}
          >
            <option value="">Todos los estados</option>
            {(debt
              ? [
                  "Vencidas",
                  "Sin vencer",
                  "1 a 30 días",
                  "31 a 60 días",
                  "Más de 60 días",
                ]
              : [
                  "Por conciliar",
                  "Cobros del mes",
                  "Saldada",
                  "Vencida",
                  "A vencer",
                  "Revisar origen",
                ]
            ).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <small>
          {debt
            ? "Orden por días de atraso. Los importes corresponden a comisiones de ClubSmart."
            : "Incluye cobros del mes sobre comisiones anteriores. Los pagos por conciliar quedan fuera de los totales."}{" "}
          Los totales incluyen todos los estados.
        </small>
        {note && <p role="status">{note}</p>}
        {selected && (
          <article>
            <div className="line">
              <h2>
                {name(selected)} · {concepts[selected.concept]}
              </h2>
              <button onClick={() => start()}>Cerrar</button>
            </div>
            <small>
              {selected.event_key} · {date(selected.day)}
            </small>
            <p>
              Pago al establecimiento {cash(selected.amount_ars)}{" "}
              {selected.fee_ars != null && (
                <>
                  {" "}
                  · Comisión {cash(selected.fee_ars)}{" "}
                  {selected.rate_id && "Acuerdo #" + selected.rate_id + " "}
                  {selected.rate_bp != null &&
                    "(" + selected.rate_bp / 100 + " %)"}{" "}
                  · Saldo {cash(Number(selected.outstanding_ars))} · Vence{" "}
                  {date(selected.due_on!)}
                </>
              )}
            </p>
            {selected.receipts.map((x) => (
              <p key={x.ref}>
                Cobrado el {date(x.day)} · {x.ref} · {cash(x.amount)}
              </p>
            ))}
            {selected.changed ? (
              <p>
                El pago de origen cambió. Revisá la conciliación antes de
                continuar.
              </p>
            ) : !data.canWrite ? (
              <p>Acceso de lectura</p>
            ) : (
              (pending(selected) || !!selected.outstanding_ars) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit(selected);
                  }}
                >
                  {pending(selected) ? (
                    selected.quote ? (
                      <div>
                        <b>
                          {selected.quote.label} · {bp / 100} %
                        </b>
                        <p>
                          Acuerdo #{selected.quote.id} · Volumen previo{" "}
                          {cash(selected.quote.volume)}
                        </p>
                      </div>
                    ) : (
                      <label>
                        Sin acuerdo · Comisión (%)
                        <input
                          required
                          type="number"
                          min=".5"
                          max="2"
                          step=".01"
                          placeholder="0,50 a 2"
                          value={rate}
                          onChange={(e) => setRate(e.target.value)}
                        />
                      </label>
                    )
                  ) : (
                    <>
                      <label>
                        Importe cobrado
                        <input
                          required
                          type="number"
                          min=".01"
                          step=".01"
                          max={Number(selected.outstanding_ars)}
                          value={amt}
                          onChange={(e) => amount(e.target.value)}
                        />
                      </label>
                      <label>
                        Referencia única
                        <input
                          required
                          minLength={3}
                          maxLength={80}
                          value={ref}
                          onChange={(e) => reference(e.target.value)}
                        />
                      </label>
                    </>
                  )}
                  <label>
                    {pending(selected) ? "Vencimiento" : "Fecha de cobro"}
                    <input
                      required
                      type="date"
                      min={selected.day}
                      max={pending(selected) ? undefined : ledger.day}
                      value={day}
                      onChange={(e) => when(e.target.value)}
                    />
                  </label>
                  <b>
                    {pending(selected)
                      ? "Comisión " +
                        cash(
                          Math.round(
                            (cents(selected.amount_ars) * bp) / 10000,
                          ) / 100,
                        )
                      : "Saldo posterior " +
                        cash(Number(selected.outstanding_ars) - Number(amt))}
                  </b>
                  <label>
                    <input type="checkbox" required /> Verifiqué los datos
                  </label>
                  <button disabled={busy}>
                    {pending(selected)
                      ? "Registrar comisión"
                      : "Registrar cobro"}
                  </button>
                </form>
              )
            )}
            <button onClick={() => open(selected.club_id)}>
              Ver establecimiento
            </button>
          </article>
        )}
        <p>
          {rows.length} movimientos{" "}
          {debt &&
            " · Saldo filtrado " + sum(rows, (r) => Number(r.outstanding_ars))}
        </p>
        {rows.map((r) => (
          <button
            className="entry"
            key={r.event_key}
            onClick={() => {
              start(r);
              window.scrollTo(0, 0);
            }}
          >
            <span>
              {name(r)}
              <small>
                {concepts[r.concept]} · {date(r.day)}
              </small>
            </span>
            <span>
              {debt ? "Vence " + date(r.due_on!) : cash(r.amount_ars)}
              <small>
                {debt
                  ? age(r)
                  : pending(r)
                    ? "Pago aprobado"
                    : "Comisión " + cash(Number(r.fee_ars))}
              </small>
            </span>
            <span className={r.days_overdue || r.changed ? "over" : ""}>
              {status(r)}
              <small>
                {r.days_overdue
                  ? r.days_overdue + " días de mora"
                  : r.receipts.length + " cobros"}
              </small>
            </span>
            <span>
              {pending(r)
                ? "Conciliar"
                : cash(Number(r.outstanding_ars)) + " ›"}
              <small>{pending(r) ? "" : "Saldo"}</small>
            </span>
          </button>
        ))}
        {!rows.length && <p>Sin movimientos para estos filtros.</p>}
      </section>
    </div>
  );
}
