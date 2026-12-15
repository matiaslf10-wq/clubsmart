"use client";

import { useState } from "react";
import { profiles, tools, isProfile, type ProfileKey } from "@/lib/establishments";

export function EstablishmentPicker({ initial = "club" }: { initial?: ProfileKey }) {
  const [value, setValue] = useState(initial);
  const [, description, shortcuts] = profiles[value];
  return (
    <div className="my-5">
      <label htmlFor="establishment_type" className="text-sm font-semibold text-slate-800">
        Tipo de establecimiento
      </label>
      <select id="establishment_type" name="establishment_type" required value={value}
        className="input mt-2" onChange={event => {
          if (isProfile(event.target.value)) setValue(event.target.value);
        }}>
        {Object.entries(profiles).map(([key, [label]]) =>
          <option key={key} value={key}>{label}</option>)}
      </select>
      <div aria-live="polite" className="mt-3 rounded-2xl bg-slate-950 p-5 text-white">
        <p className="font-semibold">{description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {shortcuts.map(key => <span key={key} className="rounded-full bg-lime-action px-3 py-1 text-xs font-semibold text-slate-950">{tools[key].label}</span>)}
        </div>
        <p className="mt-3 text-xs text-slate-300">Accesos sugeridos según tu plan y permisos. Podés cambiar el tipo desde el panel.</p>
      </div>
    </div>
  );
}
