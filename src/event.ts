import { sections, defaultHome, type HomeTexts } from "./home.ts";
import {
  advanceDuels,
  duelView,
  validPortrait,
  duelStart,
  type Candidate,
  type Tournament,
} from "./duels.ts";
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
  winnerName?: string;
  winnerAvatar?: string;
};
type Member = {
  name: string;
  admin: boolean;
  blocked: boolean;
  avatar?: string;
  away?: boolean;
  presenceTime?: number;
  identityTime?: number;
  lastEvent?: string;
};
export type State = {
  home?: HomeTexts;
  members: Record<string, Member>;
  tickets: Record<string, { uid: string; until: number; kind: string }>;
  entries: Entry[];
  ballots: Record<string, string[]>;
  candidates?: Candidate[];
  tournament?: Tournament;
  closedCounts?: Record<number, Record<string, number>>;
  badges?: Record<string, number[]>;
  voteHistory?: Record<string, string[]>;
  rounds?: Record<number, number[]>;
  revealedIds?: Record<string, string[]>;

  closed: boolean;
  day: number;
};
export function initial(local = false): State {
  const s: State = {
    members: {},
    tickets: {},
    entries: [],
    ballots: {},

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
// El calendario de enero a junio de 2027 usa la medianoche de Buenos Aires.
const midnight = (month: number, day: number) =>
  Date.UTC(2027, month - 1, day, 3);
export const difficulties = (s: State, m: number) => s.rounds?.[m] ?? [0, 1, 2];
export function clock(s: State, now: Date) {
  const time = now.getTime();
  if (s.closed || time >= midnight(7, 1)) return { m: 6, p: "Archivo", end: 0 };
  if (time < midnight(1, 1))
    return { m: 1, p: "Próximamente", end: midnight(1, 1) };
  let m = 1;
  while (time >= midnight(m + 1, 1)) m++;
  if (time < midnight(m, 22)) return { m, p: "Envíos", end: midnight(m, 22) };
  if (time < midnight(m, 29)) return { m, p: "Votación", end: midnight(m, 29) };
  return { m, p: "Resultados", end: midnight(m + 1, 1) };
}
export function active(s: State, uid: string) {
  const member = s.members[uid];
  return uid === "staff" || !!(member && !member.blocked && !member.away);
}
export function revoke(s: State, uid: string) {
  for (const [key, ticket] of Object.entries(s.tickets))
    if (ticket.uid === uid) delete s.tickets[key];
}
function eligible(s: State, m: number) {
  return s.entries.filter(
    (x) =>
      !x.won &&
      active(s, x.author) &&
      x.m <= m &&
      difficulties(s, m).includes(x.d),
  );
}
function nameOf(s: State, id: string) {
  return id === "staff" ? "Staff" : s.members[id].name;
}
function remaining(s: State, author: string) {
  return author === "staff"
    ? Infinity
    : Math.max(
        0,
        3 - s.entries.filter((x) => x.author === author && x.won).length,
      );
}
function tally(s: State, m: number) {
  const votes = new Map<string, number>();
  for (const [k, ids] of Object.entries(s.ballots))
    if (k.startsWith(m + ":") && active(s, k.split(":")[1]))
      for (const id of ids) votes.set(id, (votes.get(id) ?? 0) + 1);
  return votes;
}
function award(s: State, m: number, pool: Entry[]) {
  const votes = tally(s, m);
  // El sort estable conserva el orden aleatorio solo dentro de cada empate.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pool.sort((a, b) => (votes.get(b.id) ?? 0) - (votes.get(a.id) ?? 0));
  const chosen: Entry[] = [];
  for (const item of pool) {
    if (
      remaining(s, item.author) >
      chosen.filter((x) => x.author === item.author).length
    )
      chosen.push(item);
    if (chosen.length === 6) break;
  }
  check(chosen.length === 6);
  (s.closedCounts ??= {})[m] = Object.fromEntries(votes);
  for (const x of chosen) {
    x.won = m;
    x.winnerName = nameOf(s, x.author);
    x.winnerAvatar = s.members[x.author]?.avatar;
  }
  const maxed = new Set(
    chosen.filter((x) => remaining(s, x.author) === 0).map((x) => x.author),
  );
  s.entries = s.entries.filter((x) => x.won || !maxed.has(x.author));
}
export function advance(s: State, now: Date) {
  advanceDuels(s, now, (uid) => active(s, uid));
  const phase = clock(s, now);
  if (s.closed) return phase;
  // Resolver también meses vencidos si no hubo visitas al cambiar de ronda.
  for (let m = 1; m <= 6 && +now >= midnight(m, 22); m++) {
    if (s.entries.some((x) => x.won === m)) {
      if (m === phase.m && phase.p === "Votación")
        return { m, p: "Resultados", end: midnight(m + 1, 1) };
      continue;
    }
    const pool = eligible(s, m);
    const authors = new Set(pool.map((x) => x.author));
    let capacity = 0;
    for (const uid of authors)
      capacity += Math.min(
        remaining(s, uid),
        pool.filter((x) => x.author === uid).length,
      );
    if (capacity < 6) return { m, p: "Cierre pendiente", end: 0 };
    if (
      pool.length > 6 &&
      difficulties(s, m).some((d) => !pool.some((x) => x.d === d))
    )
      return { m, p: "Falta una dificultad", end: 0 };
    if (pool.length === 6 || +now >= midnight(m, 29)) {
      award(s, m, pool);
      if (m === phase.m && phase.p === "Votación")
        return { m, p: "Resultados", end: midnight(m + 1, 1) };
    }
  }
  return phase;
}
export function apply(s: State, u: string, a: any, now: Date) {
  const member = s.members[u];
  check(member && active(s, u), "Acceso restringido");
  const { m, p } = advance(s, now),
    key = m + ":" + u,
    admin = member.admin;
  if (a.op === "read") return;
  if (a.op === "editHome") {
    check(admin, "Solo el staff puede editar los textos.");
    const revision = s.home?.revision ?? 0;
    check(
      a.revision === revision,
      "Otro administrador ya editó estos textos. Copia tus cambios y pulsa Actualizar antes de volver a editar.",
    );
    const updated: HomeTexts = { ...defaultHome, revision: revision + 1 };
    for (const { key, label } of sections) {
      const value = a[key];
      check(
        typeof value === "string" &&
          value.trim().length > 0 &&
          value.length <= 5000 &&
          !value.includes("\0"),
        "Revisa «" + label + "». Debe tener entre 1 y 5000 caracteres.",
      );
      updated[key] = value.replace(/\r\n?/g, "\n").trim();
    }
    s.home = updated;
    return;
  }
  if (a.op === "candidate" || a.op === "removeCandidate") {
    check(
      admin && +now < duelStart && !s.tournament,
      "Solo el staff puede cambiar personajes antes del torneo.",
    );
    check(
      typeof a.owner === "string" &&
        a.owner !== "staff" &&
        s.entries.some((x) => x.won && x.author === a.owner),
      "Selecciona a una persona ganadora.",
    );
    const list = (s.candidates ??= []),
      old = list.find((c) => c.owner === a.owner);
    check(
      old ? old.id === a.id : !a.id,
      "Esa persona ya tiene personaje o se modificó su propuesta. Actualiza la página.",
    );
    if (a.op === "removeCandidate") {
      check(old);
      s.candidates = list.filter((c) => c !== old);
      return;
    }
    check(
      typeof a.name === "string" && a.name.trim() && a.name.trim().length <= 80,
      "Escribe el nombre del personaje.",
    );
    check(
      validPortrait(a.image),
      "Usa un enlace de imagen de AniList o una imagen de 230 × 345 px.",
    );
    const candidate = { name: a.name.trim(), image: a.image };
    if (old) Object.assign(old, candidate);
    else list.push({ ...candidate, id: randomUUID(), owner: a.owner });
    return;
  }
  if (a.op === "duelVote") {
    const t = s.tournament,
      match = t?.rounds.at(-1)?.matches.find((x) => x.id === a.match);
    check(
      +now >= duelStart &&
        !t?.champion &&
        match &&
        !match.winner &&
        match.pair.includes(a.choice),
      "Este duelo no está disponible.",
    );
    check(!match!.votes[u], "Ya emitiste tu voto en este duelo.");
    match!.votes[u] = a.choice;
    return;
  }
  if (a.op === "reveal") {
    check(Number.isInteger(a.month) && Number.isInteger(a.slot));
    const winner = s.entries.filter((x) => x.won === a.month)[a.slot - 1];
    check(winner);
    const seen = ((s.revealedIds ??= {})[u] ??= []);
    if (!seen.includes(winner.id)) seen.push(winner.id);
    return;
  }
  if (a.op === "block") {
    check(
      admin &&
        typeof a.uid === "string" &&
        Object.hasOwn(s.members, a.uid) &&
        a.uid !== u,
    );
    const member = s.members[a.uid];
    check(p !== "Archivo" || member.blocked);
    if (member.blocked) {
      member.blocked = false;
    } else {
      member.blocked = true;
      revoke(s, a.uid);
    }
    return;
  }
  check(p !== "Archivo");
  if (a.op === "vote") {
    check(
      p === "Votación" && !s.ballots[key],
      "La ronda está cerrada o ya confirmaste.",
    );
    check(
      Array.isArray(a.ids) &&
        a.ids.length >= 3 &&
        a.ids.length <= 6 &&
        new Set(a.ids).size === a.ids.length,
      "Elige entre 3 y 6 requisitos distintos.",
    );
    const set = eligible(s, m).filter((r) => a.ids.includes(r.id));
    check(
      set.length === a.ids.length &&
        difficulties(s, m).every((d) => set.some((r) => r.d === d)),
      "Incluye al menos un reto de cada dificultad habilitada.",
    );
    s.ballots[key] = a.ids;
    const badges = ((s.badges ??= {})[u] ??= []);
    if (!badges.includes(m)) badges.push(m);
    (s.voteHistory ??= {})[key] = set.map((x) => x.t);
    return;
  }
  if (a.op === "save" || a.op === "remove") {
    const repair =
      admin && p === "Falta una dificultad" && !a.id && a.op === "save";
    check(p === "Envíos" || repair);
    const x = eligible(s, m).find((x) => x.id === a.id);
    if (a.id) check(x && (admin || x.author === u));
    if (a.op === "remove") {
      check(x);
      s.entries = s.entries.filter((r) => r !== x);
      return;
    }
    check(
      typeof a.t === "string" &&
        a.t.trim() &&
        a.t.length <= 250 &&
        difficulties(s, m).includes(a.d),
    );
    if (repair)
      check(
        !eligible(s, m).some((x) => x.d === a.d),
        "Elige una dificultad que falte.",
      );
    const item = { t: a.t.trim(), d: a.d };
    if (x) Object.assign(x, item);
    else {
      const staff = admin && (a.staff || repair);
      const mine = s.entries.filter((r) => r.author === u);
      check(
        staff ||
          (mine.length < 6 &&
            mine.filter((r) => r.m === m).length < 3 &&
            remaining(s, u) > 0),
        "Has alcanzado tu límite de participación.",
      );
      s.entries.push({
        ...item,
        id: randomUUID(),
        m,
        author: staff ? "staff" : u,
      });
    }
    return;
  }
  check(admin);
  if (a.op === "settings") {
    check(
      Number.isInteger(a.month) &&
        a.month >= 1 &&
        a.month <= 6 &&
        +now < midnight(a.month, 22),
      "Solo se pueden ajustar rondas antes de votar.",
    );
    check(
      Array.isArray(a.levels) &&
        a.levels.length > 0 &&
        a.levels.length <= 3 &&
        a.levels.every((d: number) => [0, 1, 2].includes(d)) &&
        new Set(a.levels).size === a.levels.length,
      "Elige al menos una dificultad.",
    );
    (s.rounds ??= {})[a.month] = [...a.levels].sort();
    return;
  }
  if (a.op === "close") {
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
        winnerName: "Staff",
        t: t.trim(),
        d: 0,
        won: Math.floor((won + i) / 6) + 1,
      }),
    );
    s.closed = true;
    return;
  }
  check(false);
}
export function view(s: State, u: string, now: Date) {
  const member = s.members[u];
  check(member && active(s, u), "Acceso restringido");
  const phase = advance(s, now),
    { p, m } = phase,
    admin = member.admin;
  const seen = new Set(s.revealedIds?.[u] ?? []);
  const winners = s.entries.filter((x) => x.won);
  const months = [...new Set(winners.map((x) => x.won!))].sort();
  const slots = new Map<string, number>();
  const roundsWithResults = months.map((month) => {
    const group = winners.filter((x) => x.won === month);
    group.forEach((x, i) => slots.set(x.id, i + 1));
    return { month, size: group.length };
  });
  const pending = months.filter((n) =>
    winners.some((x) => x.won === n && !seen.has(x.id)),
  );
  const levels = difficulties(s, m);
  const hidePool =
    (p === "Resultados" && pending.includes(m)) ||
    (p === "Archivo" && pending.length > 0);
  const available = new Set(eligible(s, m));
  const results = s.closedCounts?.[m] ?? Object.fromEntries(tally(s, m));
  const own = s.entries.filter((x) => x.author === u);
  const profiles = new Map<string, string>();
  for (const x of winners)
    if (seen.has(x.id) && x.author !== "staff" && !profiles.has(x.author))
      profiles.set(x.author, x.id);
  const history = Array.from({ length: m }, (_, i) => {
    const month = m - i,
      key = month + ":" + u;
    const texts =
      s.voteHistory?.[key] ??
      (s.ballots[key] || []).map(
        (id) => s.entries.find((x) => x.id === id)?.t ?? "Requisito retirado",
      );
    return { month, texts };
  }).filter((x) => x.texts.length > 0);
  const badges = new Set(s.badges?.[u] ?? []);
  for (const h of history) badges.add(h.month);
  if (badges.size) (s.badges ??= {})[u] = [...badges].sort();
  const duels = duelView(s, u, now);
  return {
    ...phase,
    home: s.home ?? defaultHome,
    duels,
    now: +now,
    admin,
    name: member.name,
    avatar: member.avatar,
    personal: {
      badges: [...badges],
      participationXP: badges.size === 6 ? 3996 : 0,
      history,
      proposals: own.map((x) => ({ id: x.id, t: x.t, m: x.m, d: x.d })),
      monthUsed: own.filter((x) => x.m === m).length,
    },
    profiles: Object.fromEntries(
      [...profiles].map(([id, key]) => [
        key,
        { name: s.members[id].name, avatar: s.members[id].avatar },
      ]),
    ),
    levels,
    pending,
    roundsWithResults,
    winnerTotal: winners.length,
    rounds: admin
      ? Array.from({ length: 6 }, (_, i) => ({
          month: i + 1,
          levels: difficulties(s, i + 1),
          editable: +now < midnight(i + 1, 22),
        }))
      : [],
    votes: hidePool ? [] : s.ballots[m + ":" + u] || [],
    members: admin
      ? Object.fromEntries(
          Object.entries(s.members).map(([id, x]) => [
            id,
            {
              name: x.name,
              blocked: x.blocked,
              away: x.away,
              self: id === u,
            },
          ]),
        )
      : undefined,
    entries: s.entries
      .filter((r) =>
        r.won
          ? seen.has(r.id)
          : !hidePool && (p === "Archivo" || available.has(r)),
      )
      .map((r) => ({
        id: r.id,
        t: r.t,
        d: r.d,
        m: r.m,
        won: r.won,
        slot: slots.get(r.id),
        avatar: r.won ? r.winnerAvatar : undefined,
        profileKey: r.won ? profiles.get(r.author) : undefined,
        supplement: r.supplement,
        mine: r.author === u,
        author: r.won
          ? (r.winnerName ?? nameOf(s, r.author))
          : admin
            ? nameOf(s, r.author)
            : undefined,
        uid: admin ? r.author : undefined,
        count:
          p === "Resultados" && !hidePool && (!r.won || r.won === m)
            ? (results[r.id] ?? 0)
            : undefined,
      })),
  };
}
