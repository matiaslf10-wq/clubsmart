"use client";
import { useState, useEffect } from "react";
export const roles = {
  root: "Superadministrador",
  finance: "Administración y finanzas",
  sales: "Comercial y ventas",
  marketing: "Marketing",
  support: "Soporte técnico",
  analyst: "Analista de datos",
  consultant: "Consultor",
};
export type Role = keyof typeof roles;
export const sections: Record<Role, string[]> = {
  root: [
    "home",
    "clubs",
    "people",
    "money",
    "debt",
    "notices",
    "insights",
    "team",
    "rates",
  ],
  finance: ["clubs", "money", "debt", "rates"],
  sales: ["clubs"],
  marketing: ["notices"],
  support: ["clubs", "people"],
  analyst: ["insights", "clubs"],
  consultant: ["insights"],
};
const scope: Record<Role, string> = {
  root: "Acceso completo, gestión del equipo y auditoría.",
  finance:
    "Establecimientos, conciliación, cobros y deuda. Puede registrar operaciones y simular tarifas.",
  sales: "Establecimientos, reservas y seguimiento comercial sin importes.",
  marketing: "Campañas comerciales para destinatarios que las aceptaron.",
  support: "Personas, establecimientos y sus vínculos sin datos financieros.",
  analyst:
    "Indicadores agregados, comisiones por sede y directorio de establecimientos.",
  consultant: "Indicadores agregados sin directorios ni comisiones por sede.",
};
const actions: Record<string, string> = {
  add: "Alta interna",
  pause: "Suspensión",
  resume: "Reactivación",
  role: "Cambio de rol",
  watch: "Seguimiento iniciado",
  unwatch: "Fin de seguimiento",
  rate_save: "Alta de tarifa",
  rate_cancel: "Cancelación de tarifa",
  rate_end: "Fin de vigencia",
  post: "Comisión registrada",
  collect: "Cobro registrado",
  publish: "Aviso creado",
  cancel: "Aviso cancelado",
  rule: "Recordatorios",
};
type Member = {
  id: string;
  email: string;
  role: Role;
  enabled: boolean;
  rev: number;
  updated: string;
};
type Event = {
  seq: number;
  actor: string;
  email: string;
  actor_role: string;
  occurred: string;
  subject: string;
  action: string;
  detail: Record<string, string | number | boolean | null>;
};
type State = { self: string; members: Member[]; events: Event[] };
export type Manage = (op: string, input: object) => Promise<State>;
const date = (d: string) =>
  new Date(d).toLocaleString("es-AR", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "America/Argentina/Buenos_Aires",
  });
const fields: Record<string, string> = {
  label: "Acuerdo",
  club: "Sede",
  starts: "Desde",
  ends: "Hasta",
  bonus: "Bonificación en puntos básicos",
  tiers: "Tramos en ARS y puntos básicos",
  concept: "Concepto",
  before: "Anterior",
  after: "Nuevo",
  enabled: "Habilitado",
  amount: "Importe (ARS)",
  day: "Fecha",
  bp: "Tasa en puntos básicos",
  ref: "Referencia",
  group: "Grupo",
  type: "Tipo",
  scheduled: "Entrega prevista",
};
export default function Team({ run, demo }: { run: Manage; demo: boolean }) {
  const [data, set] = useState<State>(),
    [tab, view] = useState("Equipo"),
    [q, search] = useState(""),
    [id, select] = useState(""),
    [role, pick] = useState<Role>("support"),
    [email, write] = useState(""),
    [busy, lock] = useState(false),
    [msg, note] = useState(""),
    [op, ask] = useState(""),
    [pages, page] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    run("list", {})
      .then((x) => {
        if (live) set(x);
      })
      .catch(() => {
        if (live) note("No se pudo consultar el equipo.");
      });
    return () => {
      live = false;
    };
  }, [run]);
  const member = data?.members.find((m) => m.id === id);
  function reset(m?: Member) {
    ask("");
    note("");
    select(m?.id ?? "");
    pick(m?.role ?? "support");
    write(m?.email ?? "");
  }
  async function act(action: string, cursors: number[] = []) {
    if (busy) return;
    lock(true);
    note("");
    try {
      const next = await run(action, {
        id,
        role,
        email: email.trim(),
        rev: member?.rev,
        before: cursors.at(-1),
      });
      set(next);
      page(cursors);
      reset();
      if (action !== "list") note("Cambio registrado en auditoría.");
    } catch {
      ask("");
      note(
        "No se guardó. Actualizá la lista y verificá el correo confirmado, los permisos y el estado de la cuenta.",
      );
    } finally {
      lock(false);
    }
  }
  if (!data) return <p>{msg || "Consultando equipo…"}</p>;
  const matches = (s: string) =>
    s.toLowerCase().includes(q.toLowerCase().trim());
  const enabled = data.members.filter((m) => m.enabled);
  const filtered = data.members.filter((m) =>
    matches(m.email + " " + roles[m.role]),
  );
  const events = data.events.filter((e) =>
    matches(
      [
        e.email,
        e.actor,
        e.subject,
        actions[e.action],
        data.members.find((m) => m.id === e.subject)?.email,
      ].join(" "),
    ),
  );
  return (
    <div className="staff">
      <div className="ops">
        {[
          ["Cuentas internas", data.members.length],
          ["Activas", enabled.length],
          ["Suspendidas", data.members.length - enabled.length],
          ["Roles en uso", new Set(enabled.map((x) => x.role)).size],
        ].map(([l, n]) => (
          <div key={l}>
            {l}
            <b>{n}</b>
          </div>
        ))}
      </div>
      <div className="line">
        <div>
          {["Equipo", "Permisos", "Auditoría"].map((t) => (
            <button
              disabled={busy}
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                view(t);
                search("");
                reset();
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <button disabled={busy} onClick={() => act("list")}>
          Actualizar equipo
        </button>
      </div>
      {msg && <p role="status">{msg}</p>}
      {tab === "Equipo" ? (
        <div className="grid pair">
          <section>
            <div className="line">
              <h2>Accesos individuales</h2>
              <button disabled={busy} onClick={() => reset()}>
                + Agregar
              </button>
            </div>
            <input
              placeholder="Buscar por correo o rol"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {filtered.map((m) => (
              <button
                key={m.id}
                disabled={busy}
                className="person"
                aria-current={m.id === id}
                onClick={() => reset(m)}
              >
                <span>
                  {m.email}
                  {m.id === data.self ? " · Vos" : ""}
                  <small>{roles[m.role]}</small>
                </span>
                <b>{m.enabled ? "Activa" : "Suspendida"}</b>
              </button>
            ))}
            {!filtered.length && <p>Sin coincidencias.</p>}
          </section>
          <section>
            <h2>{member ? "Editar acceso" : "Agregar al equipo"}</h2>
            <p>
              {member
                ? "Último cambio · " + date(member.updated)
                : "Usá el correo confirmado de una cuenta de ClubSmart. No se envían invitaciones."}
            </p>
            <fieldset disabled={busy || !!op || id === data.self}>
              <label>
                Correo electrónico
                <input
                  type="email"
                  disabled={!!member}
                  placeholder={
                    demo ? "persona@example.invalid" : "Correo confirmado"
                  }
                  value={email}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <label>
                Rol
                <select
                  value={role}
                  onChange={(e) => pick(e.target.value as Role)}
                >
                  {(Object.keys(roles) as Role[]).map((k) => (
                    <option value={k} key={k}>
                      {roles[k]}
                    </option>
                  ))}
                </select>
              </label>
              <article>{scope[role]}</article>
              {id !== data.self && (
                <>
                  <button
                    className="primary"
                    disabled={!email.trim() || member?.role === role}
                    onClick={() => ask(member ? "role" : "add")}
                  >
                    {member ? "Cambiar rol" : "Dar acceso"}
                  </button>
                  {member && (
                    <button
                      onClick={() => ask(member.enabled ? "pause" : "resume")}
                    >
                      {member.enabled ? "Suspender acceso" : "Reactivar acceso"}
                    </button>
                  )}
                </>
              )}
            </fieldset>
            {id === data.self && (
              <small>
                Otra persona con rol de superadministrador debe modificar tu
                acceso.
              </small>
            )}
            {op && (
              <article>
                <b>
                  {actions[op]} · {email} ·{" "}
                  {
                    roles[
                      op === "pause" || op === "resume" ? member!.role : role
                    ]
                  }
                </b>
                <p>
                  {op === "pause"
                    ? "Se bloquea el panel interno. Los avisos ya programados siguen vigentes."
                    : "El cambio se aplica al panel interno de esta cuenta."}
                </p>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => act(op)}
                >
                  Confirmar cambio
                </button>
                <button disabled={busy} onClick={() => ask("")}>
                  Cancelar
                </button>
              </article>
            )}
          </section>
        </div>
      ) : tab === "Permisos" ? (
        <section>
          <h2>Alcance de cada rol</h2>
          {(Object.keys(roles) as Role[]).map((k) => (
            <div key={k} className="permission">
              <b>{roles[k]}</b>
              <span>{scope[k]}</span>
            </div>
          ))}
        </section>
      ) : (
        <section>
          <div className="line">
            <h2>Historial de cambios · hora argentina</h2>
            <input
              placeholder="Filtrar esta página"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {events.map((e) => (
            <details key={e.seq}>
              <summary>
                {date(e.occurred)} · <b>{actions[e.action]}</b> ·{" "}
                {e.email || e.actor}
              </summary>
              <p>
                Operador · {roles[e.actor_role as Role] || e.actor_role} ·{" "}
                {e.actor}
              </p>
              <p>
                Registro · {data.members.find((m) => m.id === e.subject)?.email}{" "}
                {e.subject}
              </p>
              {Object.entries(e.detail).map(([k, v]) =>
                v != null ? (
                  <p key={k}>
                    {fields[k] || k} ·{" "}
                    {k === "scheduled"
                      ? date(String(v))
                      : typeof v === "boolean"
                        ? v
                          ? "Sí"
                          : "No"
                        : ["before", "after"].includes(k)
                          ? roles[v as Role]
                          : String(v)}
                  </p>
                ) : null,
              )}
            </details>
          ))}
          {!events.length && <p>Sin cambios para mostrar.</p>}
          <button
            disabled={busy || !pages.length}
            onClick={() => act("list", pages.slice(0, -1))}
          >
            Más recientes
          </button>
          <button
            disabled={busy || data.events.length < 100}
            onClick={() => act("list", [...pages, data.events.at(-1)!.seq])}
          >
            Más antiguos
          </button>
        </section>
      )}
    </div>
  );
}
