"use client";
import { useEffect, useState } from "react";
const groups = {
  clubs: "Establecimientos activos",
  one: "Un establecimiento",
  late: "Con deuda vencida",
  people: "Personas",
  teachers: "Profes con CV",
  inactive: "Sin ingreso en 30 días",
  activity: "Actividad vigente",
  interest: "Interés declarado",
};
const blank = {
  type: "service",
  group: "clubs" as keyof typeof groups,
  club: "",
  zone: "",
  term: "",
  title: "",
  body: "",
  at: "",
};
type Notice = {
  id: string;
  spec: typeof blank;
  scheduled: string;
  sent: string | null;
  cancelled: string | null;
  total: number;
  opened: number;
};
type List = { enabled: boolean; rows: Notice[] };
type Preview = { count: number; token: string };
export type Notify = (op: string, s: object) => Promise<List | Preview>;
const date = (s: string) =>
  new Date(s).toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    dateStyle: "short",
    timeStyle: "short",
  });
export default function Notices({
  run,
  clubs,
  demo,promoOnly,
}: {
  run: Notify;
  clubs: { id: string; name: string }[];
  demo: boolean;promoOnly:boolean;
}) {
  const defaults=promoOnly?{...blank,type:"promo"}:blank;
  const [list, set] = useState<List>(),
    [draft, edit] = useState(defaults),
    [preview, show] = useState<Preview>(),
    [busy, wait] = useState(false),
    [msg, note] = useState("");
  useEffect(() => {
    let live = true;
    run("list", {})
      .then((x) => {
        if (live && "rows" in x) set(x);
      })
      .catch(() => {
        if (live)
          note("No se pudo acceder. Verificá el permiso de comunicaciones.");
      });
    return () => {
      live = false;
    };
  }, [run]);
  async function action(op: string, s: object = {}) {
    if (busy) return;
    wait(true);
    note("");
    try {
      const x = await run(op, s);
      if ("count" in x) show(x);
      else {
        set(x);
        if (op === "publish") {
          note(
            draft.at ? "Envío programado." : "Aviso publicado en las bandejas.",
          );
          show(undefined);
          edit(defaults);
        }
      }
    } catch {
      show(undefined);
      note(
        "No se confirmó la operación. Actualizá el historial y verificá fecha y destinatarios antes de reintentar.",
      );
    } finally {
      wait(false);
    }
  }
  const change = (v: Partial<typeof blank>) => {
    show(undefined);
    note("");
    edit({ ...draft, ...v });
  };
  const sent = list?.rows.filter((x) => x.sent) ?? [],
    total = sent.reduce((n, r) => n + r.total, 0),
    opened = sent.reduce((n, r) => n + r.opened, 0);
  return (
    <div className="notices">
      {msg && <p role="status">{msg}</p>}
      {!list ? (
        !msg && "Cargando…"
      ) : (
        <>
          <div className="ops">
            {[
              ["Publicados", sent.length],
              [
                "Programados",
                list.rows.filter((r) => !r.sent && !r.cancelled).length,
              ],
              ["Entregas", total],
              [
                "Aperturas",
                total ? Math.round((100 * opened) / total) + " %" : "—",
              ],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="grid pair">
            <section>
              <h2>Crear aviso</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void action("preview", draft);
                }}
              >
                <fieldset disabled={busy}>
                  <label>
                    Tipo
                    <select
                      value={draft.type}
                      onChange={(e) =>
                        change({
                          type: e.target.value,
                          group: "clubs",
                          term: "",
                          club: "",
                          zone: "",
                        })
                      }
                    >
                      {!promoOnly&&<option value="service">Información de servicio</option>}
                      <option value="promo">Campaña comercial</option>
                    </select>
                  </label>
                  <label>
                    Destinatarios
                    <select
                      value={draft.group}
                      onChange={(e) =>
                        change({
                          group: e.target.value as typeof draft.group,
                          term: "",
                          club: "",
                          zone: "",
                        })
                      }
                    >
                      {Object.entries(groups)
                        .filter(
                          ([k]) => k !== "late" || draft.type === "service",
                        )
                        .map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                    </select>
                  </label>
                  {draft.group === "one" ? (
                    <label>
                      Establecimiento
                      <select
                        required
                        value={draft.club}
                        onChange={(e) => change({ club: e.target.value })}
                      >
                        <option value="">Elegí una sede</option>
                        {clubs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label>
                      Zona opcional
                      <input
                        value={draft.zone}
                        maxLength={80}
                        onChange={(e) => change({ zone: e.target.value })}
                        placeholder="Localidad o provincia"
                      />
                    </label>
                  )}
                  {["activity", "interest"].includes(draft.group) && (
                    <label>
                      Actividad o interés exacto
                      <input
                        required
                        maxLength={80}
                        value={draft.term}
                        onChange={(e) => change({ term: e.target.value })}
                      />
                    </label>
                  )}
                  <label>
                    Título
                    <input
                      required
                      maxLength={90}
                      value={draft.title}
                      onChange={(e) => change({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Mensaje
                    <textarea
                      rows={4}
                      required
                      maxLength={1200}
                      value={draft.body}
                      onChange={(e) => change({ body: e.target.value })}
                    />
                  </label>
                  <label>
                    Programar · hora argentina
                    <input
                      type="datetime-local"
                      value={draft.at}
                      onChange={(e) => change({ at: e.target.value })}
                    />
                  </label>
                  <small>
                    Sin fecha se publica al confirmar. Las promociones requieren
                    aceptación previa.
                  </small>
                  <button>Vista previa</button>
                </fieldset>
              </form>
            </section>
            <div>
              <section>
                <h2>Vista previa</h2>
                <article>
                  <small>CLUBSMART · {groups[draft.group]}</small>
                  <h2>{draft.title || "Título del aviso"}</h2>
                  <p>{draft.body || "El mensaje aparecerá acá."}</p>
                </article>
                {preview ? (
                  <>
                    <p>
                      {preview.count} destinatarios ·{" "}
                      {draft.at ? draft.at.replace("T", " ") : "Ahora"}
                    </p>
                    <button
                      disabled={busy || !preview.count}
                      onClick={() =>
                        action("publish", { ...draft, token: preview.token })
                      }
                    >
                      {draft.at
                        ? "Confirmar programación"
                        : "Confirmar publicación"}
                    </button>
                  </>
                ) : (
                  <small>Calculá el alcance antes de confirmar.</small>
                )}
              </section>
              {!promoOnly&&<section>
                <h2>Recordatorio de deuda</h2>
                <p>
                  Lunes desde las 9 h · Argentina. Un aviso por establecimiento
                  con saldo vencido, sin importes ni datos personales.
                </p>
                <button
                  disabled={busy}
                  onClick={() => action("rule", { enabled: !list.enabled })}
                >
                  {list.enabled
                    ? "Desactivar recordatorios"
                    : "Activar recordatorios"}
                </button>
                <p>
                  <small>
                    {demo
                      ? "Simulación local. No se envían avisos reales."
                      : "La programación y los recordatorios requieren el proceso de entrega activo."}
                  </small>
                </p>
              </section>}
            </div>
          </div>
          <section>
            <div className="line">
              <h2>Historial · últimos 100 avisos</h2>
              <button disabled={busy} onClick={() => action("list")}>
                Actualizar
              </button>
            </div>
            {!list.rows.length && <p>Sin avisos todavía.</p>}
            {list.rows.map((r) => (
              <details key={r.id}>
                <summary>
                  {r.spec.title} ·{" "}
                  {r.cancelled
                    ? "Cancelado"
                    : r.sent
                      ? "Publicado"
                      : "Programado"}{" "}
                  · {date(r.sent || r.scheduled)} ·{" "}
                  {r.sent
                    ? r.opened + " de " + r.total + " abiertos"
                    : r.total + " previstos"}
                </summary>
                <p>
                  {groups[r.spec.group]} · {r.spec.zone} {r.spec.term}{" "}
                  {clubs.find((c) => c.id === r.spec.club)?.name}
                </p>
                <p>{r.spec.body}</p>
                {!r.sent && !r.cancelled && (
                  <button
                    disabled={busy}
                    onClick={() => action("cancel", { id: r.id })}
                  >
                    Cancelar programación
                  </button>
                )}
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
