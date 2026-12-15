"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
type BoxData = {
  prefs: { promos: boolean } | null;
  rows: {
    title: string;
    body: string;
    sent: string;
    opened: string | null;
    id: string;
  }[];
};
export default function Box({
  initial,
  run,
}: {
  initial: BoxData;
  run: (op: string, s: object) => Promise<BoxData>;
}) {
  const router = useRouter();
  const [data, set] = useState(initial),
    [busy, wait] = useState(false),
    [error, note] = useState("");
  async function act(op: string, s: object) {
    wait(true);
    note("");
    try {
      set(await run(op, s));
      router.refresh();
    } catch {
      note("No se actualizó la bandeja.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Avisos de ClubSmart</h1>
      <button disabled={busy} onClick={() => act("list", {})}>
        Actualizar
      </button>
      <label className="block">
        <input
          type="checkbox"
          disabled={busy}
          checked={!!data.prefs?.promos}
          onChange={(e) => act("prefs", { promos: e.target.checked })}
        />{" "}
        Recibir campañas comerciales en esta sede
      </label>
      {error}
      {!data.rows.length && <p>Sin avisos.</p>}
      {data.rows.map((r) => (
        <article key={r.id} className="rounded-xl border p-4">
          <button
            disabled={busy}
            className="font-bold text-teal-800"
            onClick={() => act("read", { id: r.id })}
          >
            {r.opened ? "Leído" : "Abrir"} · {r.title}
          </button>
          <p>{new Date(r.sent).toLocaleDateString("es-AR")}</p>
          {r.opened && (
            <p className="whitespace-pre-wrap break-words">{r.body}</p>
          )}
        </article>
      ))}
    </section>
  );
}
