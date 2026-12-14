"use client";
import { useState, useEffect } from "react";
const concepts = {
  all: "Todos los conceptos",
  reservation: "Reservas",
  membership: "Cuotas",
  activity: "Actividades",
};
type Concept = keyof typeof concepts;
type Tier = { min: number; bp: number };
type Plan = {
  label: string;
  club: string | null;
  concept: Concept;
  starts: string;
  ends: string | null;
  tiers: Tier[];
  bonus: number;
};
type Rate = Plan & { id: number; cancelled: string | null };
type Book = { today: string; rows: Rate[] };
export type RateAction = (op: string, p: object) => Promise<Book>;
const pct = (n: number) =>
  (n / 100).toLocaleString("es-AR", { maximumFractionDigits: 2 }) + " %";
const money = (n: number) =>
  n.toLocaleString("es-AR", { style: "currency", currency: "ARS" });
const day = (x: string) => x.split("-").reverse().join("/");
export function resolveRate(
  rows: Rate[],
  club: string,
  concept: Concept,
  date: string,
) {
  const score = (r: Rate) =>
    (r.club ? 4 : 0) +
    (r.concept === concept ? 2 : r.concept === "all" ? 0 : 1);
  return rows
    .filter(
      (r) =>
        !r.cancelled &&
        (!r.club || r.club === club) &&
        r.starts <= date &&
        (!r.ends || date <= r.ends) &&
        (r.concept === "all" ||
          r.concept === concept ||
          (concept === "activity" && r.concept === "membership")),
    )
    .sort(
      (a, b) =>
        score(b) - score(a) || b.starts.localeCompare(a.starts) || b.id - a.id,
    )[0];
}
export function tierBp(plan: Plan, volume: number) {
  return (
    [...plan.tiers].reverse().find((t) => t.min <= volume)!.bp - plan.bonus
  );
}
function simulate(r: Plan, count: number, amount: number, previous: number) {
  let sum = 0,
    volume = Math.round(previous * 100),
    left = count;
  const ticket = Math.round(amount * 100);
  const detail = [];
  for (let i = 0; i < r.tiers.length && left; i++) {
    const next = r.tiers[i + 1];
    const n = next
      ? Math.min(
          left,
          Math.max(
            0,
            Math.ceil((Math.round(next.min * 100) - volume) / ticket),
          ),
        )
      : left;
    if (!n) continue;
    const bp = r.tiers[i].bp - r.bonus;
    const fee = Math.round((ticket * bp) / 10000) * n;
    sum += fee;
    volume += ticket * n;
    left -= n;
    detail.push({ bp, n, fee: fee / 100 });
  }
  return { sum: sum / 100, detail };
}
const fresh = (today: string): Plan => ({
  label: "",
  club: "",
  concept: "all",
  starts: today,
  ends: "",
  tiers: [{ min: 0, bp: 150 }],
  bonus: 0,
});
export default function Rates({
  run,
  clubs,
  edit,
  changed,
}: {
  run: RateAction;
  clubs: { id: string; name: string }[];
  edit: boolean;
  changed: () => void;
}) {
  const [book, set] = useState<Book>(),
    [draft, write] = useState(fresh("")),
    [form, show] = useState(false),
    [note, msg] = useState(""),
    [busy, lock] = useState(false),
    [confirm, ask] = useState<{ op: string; r?: Rate }>(),
    [filter, search] = useState("");
  const [club, select] = useState(clubs[0]?.id || ""),
    [concept, kind] = useState<Concept>("reservation"),
    [date, when] = useState(""),
    [amount, price] = useState(20000),
    [n, count] = useState(100),
    [prior, volume] = useState(0);
  useEffect(() => {
    let live = true;
    run("list", {})
      .then((b) => {
        if (live) {
          set(b);
          write(fresh(b.today));
          when(b.today);
        }
      })
      .catch(() => {
        if (live) msg("No se pudieron consultar las tarifas.");
      });
    return () => {
      live = false;
    };
  }, [run]);
  if (!book) return <p>{note || "Cargando tarifas…"}</p>;
  const { today, rows } = book;
  const current = resolveRate(rows, club, concept, date);
  const valid =
    draft.tiers.every(
      (x, i) =>
        Number.isFinite(x.bp) &&
        x.bp >= 50 &&
        x.bp <= 200 &&
        x.bp >= draft.bonus &&
        (x.bp > draft.bonus || !!draft.ends) &&
        (i === 0 ? x.min === 0 : x.min > draft.tiers[i - 1].min),
    ) &&
    draft.bonus >= 0 &&
    !!draft.starts &&
    (!draft.ends || draft.starts <= draft.ends);
  const proposed =
    form && valid
      ? resolveRate(
          [{ ...draft, id: Number.MAX_SAFE_INTEGER, cancelled: null }, ...rows],
          club,
          concept,
          date,
        )
      : current;
  const ok =
    amount >= 0.01 &&
    amount <= 1e9 &&
    Number.isInteger(n) &&
    n > 0 &&
    n <= 100000 &&
    prior >= 0 &&
    prior <= 1e12 &&
    !!club &&
    !!date;
  const result = proposed && ok ? simulate(proposed, n, amount, prior) : null;
  const change = (v: Partial<Plan>) => {
    write({ ...draft, ...v });
    ask(undefined);
    msg("");
  };
  const title = (r: Plan) =>
    r.club
      ? clubs.find((c) => c.id === r.club)?.name || r.club
      : "Todos los establecimientos";
  function start(r?: Rate) {
    write(
      r
        ? {
            ...fresh(today),
            club: r.club,
            concept: r.concept,
            label: r.label,
            tiers: r.tiers,
            bonus: r.bonus,
            ends: r.bonus && r.ends && r.ends >= today ? r.ends : "",
          }
        : fresh(today),
    );
    if (r?.club) select(r.club);
    kind(r?.concept === "all" || !r ? "reservation" : r.concept);
    when(today);
    ask(undefined);
    show(true);
    msg("");
    window.scrollTo(0, 0);
  }
  async function commit() {
    if (!confirm || busy) return;
    lock(true);
    try {
      set(await run(confirm.op, confirm.r ? { id: confirm.r.id } : draft));
      show(false);
      changed();
      msg("Cambio registrado en tarifas y auditoría.");
    } catch {
      msg(
        "No se confirmó la operación. Revisá los datos y actualizá el panel antes de reintentar.",
      );
    } finally {
      lock(false);
      ask(undefined);
    }
  }
  const rule = confirm?.r ?? draft;
  return (
    <div className="rates">
      <div className="line">
        <p>
          {edit ? "Administración de acuerdos" : "Consulta y simulación"} ·
          Importes en ARS
        </p>
        {edit && (
          <button
            className="mainBtn"
            disabled={busy}
            onClick={() => (form ? (show(false), ask(undefined)) : start())}
          >
            {form ? "Cerrar borrador" : "+ Nueva tarifa"}
          </button>
        )}
      </div>
      {note && <p role="status">{note}</p>}
      {confirm && (
        <article>
          <h2>
            {confirm.op === "save"
              ? "Guardar nueva versión"
              : confirm.op === "end"
                ? "Finalizar al cierre de hoy"
                : "Cancelar tarifa futura"}{" "}
            · {rule.label}
          </h2>
          <p>
            {title(rule)} · {concepts[rule.concept]} ·{" "}
            {rule.tiers
              .map((t) => money(t.min) + " → " + pct(t.bp - rule.bonus))
              .join(" / ")}
          </p>
          <p>
            Puede cambiar el cálculo de pagos pendientes de conciliación. Los
            movimientos ya registrados conservan su comisión.
          </p>
          <button className="mainBtn" disabled={busy} onClick={commit}>
            Confirmar cambio
          </button>{" "}
          <button disabled={busy} onClick={() => ask(undefined)}>
            Volver
          </button>
        </article>
      )}
      <div className="grid pair">
        <section>
          {form ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask({ op: "save" });
                window.scrollTo(0, 0);
              }}
            >
              <fieldset disabled={busy || !!confirm}>
                <h2>Nuevo acuerdo</h2>
                <label>
                  Nombre
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={draft.label}
                    onChange={(e) => change({ label: e.target.value })}
                  />
                </label>
                <label>
                  Alcance
                  <select
                    value={draft.club || ""}
                    onChange={(e) => {
                      change({ club: e.target.value });
                      if (e.target.value) select(e.target.value);
                    }}
                  >
                    <option value="">Todos los establecimientos</option>
                    {clubs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Concepto
                  <select
                    value={draft.concept}
                    onChange={(e) => {
                      change({ concept: e.target.value as Concept });
                      if (e.target.value !== "all")
                        kind(e.target.value as Concept);
                    }}
                  >
                    {Object.entries(concepts).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="duo">
                  <label>
                    Desde
                    <input
                      required
                      type="date"
                      value={draft.starts}
                      onChange={(e) => {
                        change({ starts: e.target.value });
                        when(e.target.value);
                      }}
                    />
                  </label>
                  <label>
                    Hasta inclusive
                    <input
                      type="date"
                      min={draft.starts}
                      value={draft.ends || ""}
                      onChange={(e) => change({ ends: e.target.value })}
                    />
                  </label>
                </div>
                {draft.tiers.map((t, i) => (
                  <div key={i} className="duo">
                    <label>
                      Volumen desde
                      <input
                        required
                        disabled={!i}
                        type="number"
                        min={0}
                        step=".01"
                        value={t.min}
                        onChange={(e) =>
                          change({
                            tiers: draft.tiers.map((v, j) =>
                              j === i
                                ? { ...t, min: Number(e.target.value) }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Tasa base (%)
                      <input
                        type="number"
                        required
                        min=".5"
                        max="2"
                        step=".01"
                        value={t.bp / 100 || ""}
                        onChange={(e) =>
                          change({
                            tiers: draft.tiers.map((v, j) =>
                              j === i
                                ? {
                                    ...t,
                                    bp: Math.round(
                                      Number(e.target.value) * 100,
                                    ),
                                  }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={draft.tiers.length >= 8}
                  onClick={() =>
                    change({
                      tiers: [
                        ...draft.tiers,
                        { min: draft.tiers.at(-1)!.min + 1000000, bp: 100 },
                      ],
                    })
                  }
                >
                  + Tramo
                </button>
                {draft.tiers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => change({ tiers: draft.tiers.slice(0, -1) })}
                  >
                    Quitar último
                  </button>
                )}
                <label>
                  Bonificación en puntos porcentuales
                  <input
                    type="number"
                    required
                    min="0"
                    max="2"
                    step=".01"
                    value={draft.bonus / 100}
                    onChange={(e) =>
                      change({
                        bonus: Math.round(Number(e.target.value) * 100),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    change({
                      tiers: [draft.tiers[0]],
                      bonus: draft.tiers[0].bp,
                    })
                  }
                >
                  Promoción al 0 %
                </button>
                <p>
                  <small>
                    La promoción usa un tramo y requiere fecha de fin. Las tasas
                    base van del 0,5 % al 2 % y los umbrales deben ser
                    crecientes.
                  </small>
                </p>
                {!valid && <p>Revisá vigencia, tramos y bonificación.</p>}
                <button
                  className="mainBtn"
                  disabled={!valid || draft.label.trim().length < 2}
                >
                  Revisar acuerdo
                </button>
              </fieldset>
            </form>
          ) : (
            <>
              <h2>Acuerdos e historial</h2>
              <input
                placeholder="Buscar por sede o acuerdo"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
              {!rows.length && (
                <p>Sin acuerdos. A3 mantiene la carga manual.</p>
              )}
              <div className="history">
                {rows
                  .filter((r) =>
                    (title(r) + " " + r.label)
                      .toLowerCase()
                      .includes(filter.trim().toLowerCase()),
                  )
                  .map((r) => (
                    <details key={r.id}>
                      <summary>
                        <b>
                          {r.label} · #{r.id}
                        </b>
                        <small>
                          {r.cancelled
                            ? "Cancelada"
                            : r.starts > today
                              ? "Programada"
                              : r.ends && r.ends < today
                                ? "Finalizada"
                                : "En plazo"}{" "}
                          · {concepts[r.concept]}
                        </small>
                        {title(r)}
                      </summary>
                      <p>
                        {day(r.starts)} —{" "}
                        {r.ends ? day(r.ends) : "Sin fecha de fin"}
                      </p>
                      {r.tiers.map((t) => (
                        <p key={t.min}>
                          Desde {money(t.min)} · {pct(t.bp)} menos{" "}
                          {r.bonus / 100} puntos = <b>{pct(t.bp - r.bonus)}</b>
                        </p>
                      ))}
                      {edit && (
                        <>
                          <button onClick={() => start(r)}>
                            Nueva versión
                          </button>
                          {!r.cancelled && (!r.ends || r.ends > today) && (
                            <button
                              onClick={() => {
                                ask({
                                  op: r.starts > today ? "cancel" : "end",
                                  r,
                                });
                                window.scrollTo(0, 0);
                              }}
                            >
                              {r.starts > today
                                ? "Cancelar programación"
                                : "Finalizar hoy"}
                            </button>
                          )}
                        </>
                      )}
                    </details>
                  ))}
              </div>
              <p>
                <small>
                  Primero se busca el acuerdo de la sede, luego el general.
                  Dentro de cada alcance prevalece el concepto específico. Las
                  actividades pueden usar la tarifa de cuotas. En empate gana la
                  fecha de inicio más reciente y luego la última versión. Al
                  vencer, vuelve a aplicar el acuerdo anterior que siga en
                  plazo.
                </small>
              </p>
            </>
          )}
        </section>
        <section>
          <h2>Simulador de ingresos</h2>
          <small>Proyección mensual · sin registrar movimientos</small>
          <label>
            Establecimiento
            <select value={club} onChange={(e) => select(e.target.value)}>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="duo">
            <label>
              Tipo de pago
              <select
                value={concept}
                onChange={(e) => kind(e.target.value as Concept)}
              >
                {Object.entries(concepts)
                  .slice(1)
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Fecha del pago
              <input
                type="date"
                value={date}
                onChange={(e) => when(e.target.value)}
              />
            </label>
          </div>
          <div className="duo">
            <label>
              Pagos iguales
              <input
                type="number"
                value={n}
                onChange={(e) => count(Number(e.target.value))}
              />
            </label>
            <label>
              Importe por pago
              <input
                type="number"
                step=".01"
                value={amount}
                onChange={(e) => price(Number(e.target.value))}
              />
            </label>
          </div>
          <label>
            Volumen mensual previo
            <input
              type="number"
              step=".01"
              value={prior}
              onChange={(e) => volume(Number(e.target.value))}
            />
          </label>
          {!ok ? (
            <p>
              Elegí una sede y fecha, de 1 a 100.000 pagos, importe positivo y
              volumen previo válido.
            </p>
          ) : !proposed || !result ? (
            <p>Sin tarifa para esta combinación.</p>
          ) : (
            <>
              <article className="forecast">
                {proposed.id === Number.MAX_SAFE_INTEGER
                  ? "Borrador"
                  : proposed.label + " · #" + proposed.id}
                <h2>{money(result.sum)}</h2>Comisiones sobre {money(n * amount)}{" "}
                operados
              </article>
              {form && proposed.id !== Number.MAX_SAFE_INTEGER && (
                <p>El borrador no se aplica a esta combinación.</p>
              )}
              {result.detail.map((x, i) => (
                <p key={i}>
                  {x.n} pagos al {pct(x.bp)} · <b>{money(x.fee)}</b>
                </p>
              ))}
              {form && current && (
                <p>
                  Con la tarifa registrada ·{" "}
                  {money(simulate(current, n, amount, prior).sum)}
                </p>
              )}
            </>
          )}
          <small>
            El volumen suma todos los conceptos conciliados en el mes del pago
            para esa sede. Si un pago cruza un umbral, la nueva tasa se usa
            desde el siguiente. Cada comisión se redondea al centavo.
          </small>
        </section>
      </div>
    </div>
  );
}
