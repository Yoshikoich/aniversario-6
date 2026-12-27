import { randomInt, randomUUID } from "node:crypto";
import type { State } from "./event.ts";

export type Candidate = {
  id: string;
  owner: string;
  name: string;
  image: string;
};
type Match = {
  id: string;
  pair: string[];
  votes: Record<string, string>;
  winner?: string;
  draw?: boolean;
};
type Round = { end: number; matches: Match[]; bye: string[] };
export type Tournament = { rounds: Round[]; champion?: string };
export const duelStart = Date.UTC(2027, 6, 1, 3);
const day = 86400000;
export const duelEnd = duelStart + 3 * day,
  revealDay = duelStart + 6 * day;

export function validPortrait(src: unknown) {
  if (typeof src !== "string" || src.length > 44000) return false;
  if (
    /^https:\/\/s[0-9]+\.anilist\.co\/file\/anilistcdn\/character\/(large|medium|small)\/[\w.-]+\.(png|jpe?g|webp)$/i.test(
      src,
    )
  )
    return true;
  if (!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) return false;
  const b = Buffer.from(src.slice(23), "base64");
  if (
    b.length < 30 ||
    b.length > 32768 ||
    b.toString("ascii", 0, 4) !== "RIFF" ||
    b.toString("ascii", 8, 12) !== "WEBP" ||
    b.readUInt32LE(4) + 8 !== b.length
  )
    return false;
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X")
    return b.readUIntLE(24, 3) === 229 && b.readUIntLE(27, 3) === 344;
  if (kind === "VP8 ")
    return (
      (b.readUInt16LE(26) & 16383) === 230 &&
      (b.readUInt16LE(28) & 16383) === 345
    );
  return false;
}

function round(ids: string[], number: number, total: number): Round {
  // Complete a power-of-two bracket after the preliminary round.
  const byes = 2 ** Math.ceil(Math.log2(ids.length)) - ids.length;
  const bye = ids.slice(0, byes),
    matches: Match[] = [];
  for (let i = byes; i < ids.length; i += 2)
    matches.push({ id: randomUUID(), pair: ids.slice(i, i + 2), votes: {} });
  return {
    end: duelStart + Math.ceil((72 * number) / total) * 3600000,
    matches,
    bye,
  };
}
export function advanceDuels(
  s: State,
  now: Date,
  active: (uid: string) => boolean,
) {
  if (+now < duelStart || !s.candidates?.length) return;
  const total = Math.ceil(Math.log2(s.candidates.length));
  if (!s.tournament) {
    const ids = s.candidates.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    s.tournament =
      ids.length === 1
        ? { rounds: [], champion: ids[0] }
        : { rounds: [round(ids, 1, total)] };
  }
  const t = s.tournament;
  while (!t.champion) {
    const current = t.rounds.at(-1)!;
    if (+now < current.end) break;
    const next = current.bye.slice();
    for (const match of current.matches) {
      let balance = 0;
      for (const [uid, id] of Object.entries(match.votes))
        if (active(uid)) balance += id === match.pair[0] ? 1 : -1;
      match.draw = balance === 0;
      match.winner =
        match.pair[balance === 0 ? randomInt(2) : balance > 0 ? 0 : 1];
      next.push(match.winner);
    }
    if (next.length === 1) t.champion = next[0];
    else t.rounds.push(round(next, t.rounds.length + 1, total));
  }
}
export function duelView(s: State, u: string, now: Date) {
  const all = s.candidates ?? [],
    admin = s.members[u].admin;
  const owners = [
    ...new Set(
      s.entries
        .filter((x) => x.won && x.author !== "staff")
        .map((x) => x.author),
    ),
  ];
  return {
    registration: +now < duelStart,
    total: all.length > 1 ? Math.ceil(Math.log2(all.length)) : 0,
    candidates: all.map(({ id, name, image }) => ({ id, name, image })),
    owners: admin
      ? owners.map((uid) => ({
          uid,
          name: s.members[uid].name,
          entry: all.find((c) => c.owner === uid)?.id,
        }))
      : [],
    start: duelStart,
    end: duelEnd,
    reveal: revealDay,
    champion: admin && +now >= duelEnd ? s.tournament?.champion : undefined,
    rounds: (s.tournament?.rounds ?? []).map((r) => ({
      end: r.end,
      bye: r.bye,
      matches: r.matches.map(({ id, pair, winner, draw, votes }) => ({
        id,
        pair,
        winner: r.end === duelEnd ? undefined : winner,
        draw: r.end === duelEnd ? undefined : draw,
        choice: votes[u],
      })),
    })),
  };
}
