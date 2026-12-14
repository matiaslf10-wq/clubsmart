export const tools = {
  activities: { label: "Actividades", href: "/panel/actividades", capability: "club.activities" },
  spaces: { label: "Espacios", href: "/panel/espacios", capability: "club.spaces" },
  reservations: { label: "Reservas", href: "/panel/reservas", capability: "member.reservations" },
  members: { label: "Personas", href: "/panel/personas", capability: "member.directory" },
} as const;

export const profiles = {
  club: ["Club social y deportivo", "Organizá socios, actividades y espacios.", ["members", "activities", "spaces"]],
  court: ["Complejo de canchas", "Gestioná canchas y turnos de alquiler.", ["spaces", "reservations"]],
  hall: ["Salón de eventos", "Coordiná salones y fechas para eventos.", ["spaces", "reservations"]],
  grill: ["Parrilla o quincho", "Administrá quinchos y reservas por turno.", ["spaces", "reservations"]],
  pool: ["Pileta o natatorio", "Combiná clases de natación y turnos de pileta.", ["activities", "spaces", "reservations"]],
  gym: ["Gimnasio", "Organizá clases y personas inscriptas.", ["activities", "members"]],
  school: ["Escuela deportiva", "Gestioná disciplinas y alumnos.", ["activities", "members"]],
  recreation: ["Centro recreativo", "Ofrecé espacios, actividades y reservas.", ["spaces", "activities", "reservations"]],
  instructor: ["Profesional independiente", "Publicá clases y organizá participantes.", ["activities", "members"]],
  other: ["Otro espacio", "Combiná actividades y espacios según tu propuesta.", ["activities", "spaces"]],
} as const satisfies Record<string, readonly [string, string, readonly (keyof typeof tools)[]]>;

export type ProfileKey = keyof typeof profiles;

export function isProfile(value: unknown): value is ProfileKey {
  return typeof value === "string" && Object.hasOwn(profiles, value);
}
