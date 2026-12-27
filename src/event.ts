import { samples } from "./seed.ts";
import { randomInt, randomUUID } from "node:crypto";
type Entry = {
  id: string;
  t: string;
  d: number;
  author: string;
  m: number;
  supplement?: boolean;
  won?: number;
};
type Member = { name: string; admin: boolean; blocked: boolean };
export type State = {
  members: Record<string, Member>;
  tickets: Record<string, { uid: string; until: number; kind: string }>;
  entries: Entry[];
  ballots: Record<string, string[]>;
  finals: Record<string, Entry[]>;
  dates: number[];
  closed: boolean;
  day: number;
};
export function initial(local = false): State {
  const s: State = {
    members: {},
    tickets: {},
    entries: [],
    ballots: {},
    finals: {},
    dates: [18, 25, 26, 29],
    closed: false,
    day: 1,
  };
  if (local)
    samples.forEach((t, i) => {
      const author = String(i + 1);
      s.members[author] = {
        name: "Miembro " + author,
        admin: i === 0,
        blocked: false,
      };
      s.entries.push({
        id: randomUUID(),
        t,
        d: (i + Math.floor(i / 6)) % 3,
        author,
        m: 1,
      });
    });
  return s;
}
export class Rule extends Error {}
export function check(ok: unknown, msg = "Acción no disponible") {
  if (!ok) throw new Rule(msg);
}
export function clock(s: State, now: Date) {
  let m = now.getUTCMonth() + 1,
    d = now.getUTCDate(),
    y = now.getUTCFullYear(),
    [a, b, c, e] = s.dates;
  if (s.closed || y > 2027 || (y === 2027 && m > 6))
    return { m: 6, p: "Archivo", end: 0 };
  if (y < 2027) return { m: 1, p: "Próximamente", end: Date.UTC(2027, 0, 1) };
  let stage = [
    [a, "Envíos"],
    [b, "Prevotación"],
    [c, "Finalistas"],
    [e, "Discord"],
    [32, "Resultados"],
  ] as const;
  let [day, p] = stage.find(([day]) => d < day)!;
  return {
    m,
    p: p as string,
    end: Math.min(Date.UTC(y, m - 1, day), Date.UTC(y, m, 1)),
  };
}
function count(s: State, m: number, id: string) {
  return Object.entries(s.ballots).filter(
    ([k, v]) => k.startsWith(m + ":") && v.includes(id),
  ).length;
}
export function advance(s: State, now: Date) {
  let { m, p, end } = clock(s, now);
  const pool = s.entries.filter((x) => !x.won && x.m <= m);
  if (p === "Prevotación" && pool.length < 12) {
    p = pool.length < 6 ? "Faltan propuestas" : "Pase directo";
  }
  if (p === "Prevotación" && new Set(pool.map((x) => x.d)).size < 3)
    p = "Falta una dificultad";
  if (
    ["Finalistas", "Discord", "Resultados"].includes(p) &&
    !s.finals[m] &&
    pool.length >= 6
  ) {
    for (let i = pool.length - 1; i > 0; i--) {
      let j = randomInt(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    s.finals[m] = pool
      .sort((a, b) => count(s, m, b.id) - count(s, m, a.id))
      .slice(0, 12)
      .map((x) => ({ ...x }));
  }
  return { m, p, end };
}
export function apply(s: State, u: string, a: any, now: Date) {
  const member = s.members[u];
  check(member && !member.blocked, "Acceso restringido");
  let { m, p } = advance(s, now),
    key = m + ":" + u;
  const x = s.entries.find((x) => x.id === a.id),
    admin = member.admin,
    active = s.entries.filter((r) => !r.won && r.m <= m),
    mine = s.entries.filter((r) => r.author === u);
  if (a.op === "read") return;
  if (a.op === "vote") {
    check(
      p === "Prevotación" && !s.ballots[key],
      "La votación no está disponible o ya confirmaste.",
    );
    check(
      Array.isArray(a.ids) &&
        a.ids.length >= 3 &&
        a.ids.length <= 6 &&
        new Set(a.ids).size === a.ids.length,
    );
    const set = active.filter((r) => a.ids.includes(r.id));
    check(
      set.length === a.ids.length && new Set(set.map((r) => r.d)).size === 3,
      "Elige al menos un requisito de cada dificultad.",
    );
    s.ballots[key] = a.ids;
    return;
  }
  if (a.op === "save" || a.op === "remove") {
    check(
      p === "Envíos" ||
        (admin &&
          ["Faltan propuestas", "Falta una dificultad"].includes(p) &&
          !a.id &&
          a.op === "save"),
    );
    if (a.id) check(x && !x.won && (admin || x.author === u));
    if (a.op === "remove") {
      check(x);
      s.entries = s.entries.filter((r) => r !== x);
      return;
    }
    check(
      typeof a.t === "string" &&
        a.t.trim() &&
        a.t.length <= 250 &&
        [0, 1, 2].includes(a.d),
    );
    let item = { t: a.t.trim(), d: a.d };
    if (x) Object.assign(x, item);
    else if (admin && a.staff) {
      s.entries.push({ ...item, id: randomUUID(), m, author: "staff" });
    } else {
      check(
        mine.length < 6 &&
          mine.filter((r) => r.m === m).length < 3 &&
          mine.filter((r) => r.won).length < 3,
        "Has alcanzado tu límite de participación.",
      );
      s.entries.push({ ...item, id: randomUUID(), m, author: u });
    }
    return;
  }
  check(admin);
  switch (a.op) {
    case "block":
      check(s.members[a.uid] && a.uid !== u && Object.hasOwn(s.members, a.uid));
      s.members[a.uid].blocked = !s.members[a.uid].blocked;
      break;
    case "settings":
      check(
        Array.isArray(a.dates) &&
          a.dates.length === 4 &&
          a.dates.every(
            (v: number, i: number) =>
              Number.isInteger(v) && v > (a.dates[i - 1] || 1) && v <= 29,
          ),
      );
      for (let i = 0; i < 3; i++)
        check(
          now.getUTCDate() < s.dates[i] === now.getUTCDate() < a.dates[i],
          "No puedes cambiar una fase ya iniciada.",
        );
      s.dates = a.dates;
      break;
    case "winners": {
      check(
        ["Discord", "Resultados"].includes(p) &&
          !s.entries.some((r) => r.won === m),
      );
      check(
        Array.isArray(a.ids) &&
          a.ids.length === 6 &&
          new Set(a.ids).size === 6 &&
          a.ids.every((id: string) => s.finals[m]?.some((x) => x.id === id)),
      );
      const chosen = active.filter((r) => a.ids.includes(r.id));
      check(chosen.length === 6);
      for (const r of chosen) r.won = m;
      for (const r of chosen) {
        const n = s.entries.filter(
          (z) => z.author === r.author && z.won,
        ).length;
        check(
          n <= 3,
          "Un autor supera las tres victorias. Revisa la selección.",
        );
        if (n === 3)
          s.entries = s.entries.filter((z) => z.author !== r.author || z.won);
      }
      break;
    }
    case "close": {
      check(!s.closed);
      const won = s.entries.filter((x) => x.won).length;
      check(
        Array.isArray(a.extra) &&
          a.extra.length === 36 - won &&
          a.extra.every(
            (t: any) => typeof t === "string" && t.trim() && t.length <= 250,
          ),
        "Completa los 36 requisitos antes de cerrar.",
      );
      a.extra.forEach((t: string, i: number) =>
        s.entries.push({
          id: randomUUID(),
          m,
          supplement: true,
          author: "staff",
          t: t.trim(),
          d: 0,
          won: Math.floor((won + i) / 6) + 1,
        }),
      );
      s.closed = true;
      break;
    }
    default:
      check(false);
  }
}
export function view(s: State, u: string, now: Date) {
  const phase = advance(s, now),
    { p, m } = phase,
    admin = s.members[u].admin;
  const final = s.finals[m] || [],
    show = ["Finalistas", "Discord", "Resultados"].includes(p);
  return {
    ...phase,
    now: +now,
    admin,
    dates: s.dates,
    votes: s.ballots[m + ":" + u] || [],
    members: admin ? s.members : undefined,
    entries: s.entries
      .filter((r) => r.m <= m)
      .map(({ author, ...r }) => ({
        id: r.id,
        t: r.t,
        d: r.d,
        m: r.m,
        won: r.won,
        supplement: r.supplement,
        mine: author === u,
        author:
          admin || r.won
            ? author === "staff"
              ? "Staff"
              : s.members[author].name
            : undefined,
        uid: admin ? author : undefined,
        final: final.some((x) => x.id === r.id),
        past: Object.entries(s.finals).some(
          ([n, list]) => +n < m && list.some((z) => z.id === r.id),
        ),
        count: show ? count(s, m, r.id) : undefined,
      })),
  };
}
