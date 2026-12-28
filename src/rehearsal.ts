import { randomUUID } from "node:crypto";
import { initial, check, view, apply, type State } from "./event.ts";
import { duelStart, duelEnd, revealDay } from "./duels.ts";

// Server-only switch. Resetting an exercise never switches to the real event.
export const rehearsalEnabled = true;
export type Root = State & { rehearsal?: State };
const day = (m: number, d: number) => Date.UTC(2027, m - 1, d, 3);
const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio"];
const stages = monthNames.flatMap((name, i) => [
  { at: day(i + 1, 1), title: name + " · Envíos" },
  { at: day(i + 1, 22), title: name + " · Votación" },
  ...(i === 1 ? [] : [{ at: day(i + 1, 29), title: name + " · Resultados" }]),
]);
stages.push(
  { at: duelStart, title: "1 jul · Duelos" },
  { at: duelEnd, title: "4 jul · Cierre privado" },
  { at: revealDay, title: "7 jul · Añiversario" },
);

const extra = [
  [
    "Un festival de verano",
    "Un perro en la portada",
    "Un título de una palabra",
    "Una escena bajo la nieve",
    "Una historia sobre cocina",
    "Un viaje al espacio",
    "Una ciudad flotante",
  ],
  [
    "Un protagonista músico",
    "Una escuela de magia",
    "Una flor en la portada",
    "Un partido de béisbol",
    "Una competición de baile",
    "Una biblioteca secreta",
    "Un eclipse",
  ],
  [
    "Un robot como protagonista",
    "Una historia en el campo",
    "Un tren en la portada",
    "Una promesa de infancia",
    "Una carta perdida",
    "Una familia de espías",
    "Una leyenda del mar",
  ],
  [
    "Una mascota fantástica",
    "Una obra de teatro",
    "Dos hermanos protagonistas",
    "Un castillo en la portada",
    "Una carrera de bicicletas",
    "Una academia de arte",
    "Un misterio en una isla",
  ],
  [
    "Un viaje escolar",
    "Un gato negro",
    "Un paraguas rojo",
    "Una historia de amistad",
    "Una escena con fuegos artificiales",
    "Un concurso de canto",
    "Un campeonato de verano",
  ],
];
function seeded() {
  const state = initial(true);
  state.day = stages[0].at;
  for (const [id, member] of Object.entries(state.members)) {
    member.name = "Ejemplo " + id;
    member.admin = false;
  }
  extra.forEach((texts, k) =>
    texts.forEach((t, i) => {
      const author = String(16 + 7 * k + i);
      state.members[author] = {
        name: "Ejemplo " + author,
        admin: false,
        blocked: false,
      };
      state.entries.push({ id: randomUUID(), author, m: k + 2, d: i % 3, t });
    }),
  );
  return state;
}
export function rehearse(root: Root, u: string, a: any) {
  check(
    root.members[u]?.admin || !["simulate", "reset"].includes(a.op),
    "Solo el staff puede cambiar la prueba.",
  );
  if (a.op === "reset") root.rehearsal = seeded();
  const trial = (root.rehearsal ??= seeded());
  // Only the sample members live in the exercise. Discord identities come from the live session.
  const session = {
    ...trial,
    home: root.home,
    members: { ...trial.members, ...root.members },
  };
  const stagesNow = stages.slice();
  const end = session.tournament?.rounds.at(-1)?.end;
  if (end && end > session.day && end < duelEnd)
    stagesNow.push({ at: end, title: "Siguiente duelo" });
  if (a.op === "simulate") {
    check(
      stagesNow.some((x) => x.at === a.at && x.at > session.day),
      "Elige una fase posterior.",
    );
    session.day = a.at;
  }
  const now = new Date(session.day);
  check(
    a.op !== "block",
    "La gestión de accesos reales está desactivada durante la prueba.",
  );
  if (!["reset", "simulate"].includes(a.op)) apply(session, u, a, now);
  const result = view(session, u, now);
  const steps = stages.filter((x) => x.at > session.day);
  const next = session.tournament?.rounds.at(-1)?.end;
  if (next && next > session.day && next < duelEnd)
    steps.unshift({ at: next, title: "Siguiente ronda de duelos" });
  // Copy is event configuration and must survive a rehearsal reset.
  const { members, home, ...game } = session;
  if (a.op === "editHome") root.home = home;
  root.rehearsal = { ...game, members: trial.members };
  return {
    ...result,
    trial: true,
    steps: result.admin ? steps : [],
    local: false,
  };
}
