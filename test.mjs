import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, apply, view, advance, clock } from "./src/event.ts";
const day = (d, m = 1) => new Date(Date.UTC(2027, m - 1, d, 3));
test("El evento arranca vacío, sin importar datos del ensayo ni aceptar su reloj", () => {
  const s = initial();
  s.members["1"] = { name: "Admin", admin: true, blocked: false };
  s.rehearsal = initial(true);
  s.rehearsal.badges = { 1: [1] };
  const before = new Date(+day(1) - 1);
  const v = view(s, "1", before);
  assert.equal(v.p, "Próximamente");
  assert.deepEqual(v.entries, []);
  assert.deepEqual(v.personal.badges, []);
  assert.equal(v.winnerTotal, 0);
  const save = { op: "save", t: "Un anime de invierno", d: 0 };
  for (const a of [
    save,
    { op: "vote", ids: [] },
    { op: "reset" },
    { op: "simulate", day: 22 },
  ])
    assert.throws(() => apply(s, "1", a, before));
  apply(s, "1", save, day(1));
  assert.equal(view(s, "1", day(1)).entries.length, 1);
});
test("Participantes sin acceso a identidades, resultados o administración", () => {
  const s = initial(true),
    v = view(s, "2", day(22));
  assert(
    !v.members &&
      v.entries.every((x) => !x.author && !x.uid && x.count === undefined),
  );
  assert.throws(() => apply(s, "2", { op: "close", extra: [] }, day(22)));
});
test("Límite mensual, devolución de cupo y bloqueo de edición", () => {
  const s = initial(true),
    a = { op: "save", t: "Anime", d: 1 };
  for (let i = 0; i < 2; i++) apply(s, "2", a, day(17));
  assert.throws(() => apply(s, "2", a, day(17)));
  apply(s, "2", { op: "remove", id: s.entries.at(-1).id }, day(17));
  apply(s, "2", a, day(17));
  assert.throws(() => apply(s, "2", a, day(22)));
});
test("Voto único con tres dificultades y reinicio mensual", () => {
  const s = initial(true),
    ids = s.entries.map((x) => x.id);
  for (const invalid of [
    ids.slice(0, 2),
    [ids[0], ids[1], ids[3]],
    ids.slice(0, 7),
    [...ids.slice(0, 3), ids[0]],
  ])
    assert.throws(() => apply(s, "2", { op: "vote", ids: invalid }, day(22)));
  let a = { op: "vote", ids: ids.slice(0, 3) };
  apply(s, "2", a, day(24));
  assert.throws(() => apply(s, "2", a, day(24)));
  assert.deepEqual(view(s, "2", day(22, 2)).votes, []);
});
const winners = (s) => s.entries.filter((x) => x.won);
test("Medianoche argentina y límite de febrero", () => {
  const s = initial();
  for (const [hour, p] of [
    ["2027-01-01T02:59:59Z", "Próximamente"],
    ["2027-01-01T03:00Z", "Envíos"],
    ["2027-01-22T02:59:59Z", "Envíos"],
    ["2027-01-22T03:00Z", "Votación"],
    ["2027-01-29T03:00Z", "Resultados"],
    ["2027-03-01T02:59:59Z", "Votación"],
    ["2027-03-01T03:00Z", "Envíos"],
    ["2027-07-01T03:00Z", "Archivo"],
  ])
    assert.equal(clock(s, new Date(hour)).p, p);
});
test("Febrero se resuelve antes de abrir marzo, aunque nadie visite el sitio al cierre", () => {
  const s = initial(true);
  assert.equal(advance(s, new Date("2027-03-01T03:00Z")).m, 3);
  for (const m of [1, 2])
    assert.equal(winners(s).filter((x) => x.won === m).length, 6);
  assert.equal(advance(s, day(22, 3)).p, "Cierre pendiente");
});
test("Seis exactas se asignan sin votación", () => {
  let s = initial(true);
  s.entries.length = 6;
  assert.equal(advance(s, day(22)).p, "Resultados");
  assert.equal(winners(s).length, 6);
  assert.throws(() =>
    apply(
      s,
      "2",
      { op: "vote", ids: s.entries.slice(0, 3).map((x) => x.id) },
      day(23),
    ),
  );
});
test("Siete propuestas, empate a cero y revelación independiente persistente", () => {
  let s = initial(true);
  s.entries.length = 7;
  assert.equal(advance(s, day(22)).p, "Votación");
  let v = view(s, "2", day(29));
  assert.deepEqual(v.pending, [1]);
  assert.deepEqual(v.entries, []);
  let ids = winners(s).map((x) => x.id);
  assert.equal(ids.length, 6);
  for (const slot of [0, 7, 1.5, undefined])
    assert.throws(() =>
      apply(s, "2", { op: "reveal", month: 1, slot }, day(29)),
    );
  for (const slot of [4, 4, 2, 1, 6, 5, 3]) {
    apply(s, "2", { op: "reveal", month: 1, slot }, day(29));
    const partial = view(s, "2", day(29));
    const opened = partial.entries.filter((x) => x.won);
    assert.equal(opened.find((x) => x.slot === slot).id, ids[slot - 1]);
    if (slot === 4) assert.equal(opened.length, 1);
    if (slot !== 3) {
      assert.deepEqual(partial.pending, [1]);
      assert.equal(partial.entries.length, opened.length);
      assert.ok(partial.entries.every((x) => x.count === undefined));
    }
  }
  for (const member of Object.values(s.members)) member.name = "Actualizado";
  let copy = JSON.parse(JSON.stringify(s));
  assert.deepEqual(
    view(copy, "2", day(30))
      .entries.filter((x) => x.won && x.author !== "Actualizado")
      .map((x) => x.id),
    ids,
  );
  assert.deepEqual(view(copy, "3", day(30)).entries, []);
  assert.throws(() =>
    apply(copy, "3", { op: "reveal", month: 2, slot: 1 }, day(30)),
  );
});
test("Respeta los votos positivos y sortea las plazas restantes", () => {
  let s = initial(true),
    ids = s.entries.slice(0, 4).map((x) => x.id);
  apply(s, "2", { op: "vote", ids }, day(23));
  advance(s, day(29));
  assert.equal(winners(s).length, 6);
  assert.ok(ids.every((id) => winners(s).some((x) => x.id === id)));
});
test("Máximo de tres con prioridad a la propuesta más votada", () => {
  let s = initial(true);
  for (const x of s.entries.slice(0, 6)) x.won = 1;
  s.entries[1].author = "1";
  for (const x of s.entries.slice(6, 9)) x.author = "1";
  let ids = s.entries.slice(6, 9).map((x) => x.id);
  apply(s, "3", { op: "vote", ids }, day(23, 2));
  apply(
    s,
    "4",
    { op: "vote", ids: [ids[1], s.entries[9].id, s.entries[11].id] },
    day(23, 2),
  );
  advance(s, day(29, 2));
  assert.equal(winners(s).length, 12);
  assert.deepEqual(
    s.entries
      .filter((x) => x.author === "1" && x.m === 1 && x.won === 2)
      .map((x) => x.id),
    [ids[1]],
  );
  assert.equal(s.entries.filter((x) => x.author === "1").length, 3);
});
test("Ronda especial, cupos, ocultación temporal y mínimo de tres", () => {
  let s = initial(true);
  for (const x of s.entries.slice(0, 10)) x.d = 2;
  const a = { op: "settings", month: 1, levels: [2] };
  assert.throws(() => apply(s, "2", a, day(1)));
  assert.throws(() => apply(s, "1", { ...a, levels: [] }, day(1)));
  apply(s, "1", a, day(1));
  assert.throws(() => apply(s, "1", a, day(22)));
  assert.throws(() => apply(s, "2", { op: "save", t: "prueba", d: 0 }, day(5)));
  assert(view(s, "2", day(5)).entries.every((x) => x.d === 2));
  const ids = s.entries.slice(0, 3).map((x) => x.id);
  assert.throws(() =>
    apply(s, "2", { op: "vote", ids: ids.slice(1) }, day(22)),
  );
  apply(s, "2", { op: "vote", ids }, day(22));
  assert(view(s, "2", day(2, 2)).entries.some((x) => x.d !== 2));
});
test("Dos dificultades requieren ambas y un tercer voto", () => {
  let s = initial(true);
  apply(s, "1", { op: "settings", month: 1, levels: [0, 2] }, day(2));
  let ids = s.entries
    .filter((x) => x.d === 0)
    .slice(0, 3)
    .map((x) => x.id);
  assert.throws(() => apply(s, "2", { op: "vote", ids }, day(23)));
  ids[2] = s.entries.find((x) => x.d === 2).id;
  apply(s, "2", { op: "vote", ids }, day(23));
});
test("Staff repara la dificultad faltante sin cancelar", () => {
  let s = initial(true);
  s.entries[0].d = 1;
  s.entries.slice(1).forEach((x) => (x.d = 0));
  assert.equal(advance(s, day(22)).p, "Falta una dificultad");
  apply(s, "1", { op: "save", d: 2, t: "Reto difícil" }, day(23));
  assert.equal(advance(s, day(23)).p, "Votación");
});
test("Seis entradas sin capacidad para seis premios bloquean el siguiente mes hasta cierre manual", () => {
  let s = initial(true);
  s.entries.length = 6;
  s.entries.slice(0, 4).forEach((x) => (x.author = "2"));
  assert.equal(advance(s, day(2, 2)).p, "Cierre pendiente");
  apply(
    s,
    "1",
    { op: "close", extra: Array.from({ length: 36 }, (_, i) => "Reto " + i) },
    day(2, 2),
  );
  assert.equal(winners(s).length, 36);
  assert.equal(clock(s, day(2, 2)).p, "Archivo");
  assert.throws(() => apply(s, "1", { op: "block", uid: "2" }, day(2, 2)));
});

import { syncMember, sessionAction, sessionSeconds } from "./src/identity.ts";
import { active } from "./src/event.ts";
const guild = "123456789012345678",
  uid = "987654321012345678",
  role = "123456789098765432";
const avatar =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const link = { op: "link", uid, guild, roles: [role], name: "Nombre anterior" };
const event = (op, t) => ({
  ...link,
  op,
  eventId: op + t,
  occurredAt: new Date(t).toISOString(),
});
test("Compatibilidad, prioridad de nombres, avatar y actualización de permisos", () => {
  const s = initial();
  syncMember(s, link, guild, role, 1);
  assert.equal(s.members[uid].name, link.name);
  assert.ok(s.members[uid].admin);
  assert.throws(() => syncMember(s, link, "otro", role));
  syncMember(
    s,
    {
      ...event("member_update", 2),
      nick: "Luz",
      globalName: "Luna",
      avatar,
      roles: [],
    },
    guild,
    role,
  );
  assert.equal(s.members[uid].avatar, avatar);
  assert.equal(s.members[uid].name, "Luz");
  assert.equal(s.members[uid].admin, false);
  syncMember(
    s,
    { ...link, globalName: "Luna", username: "otra" },
    guild,
    role,
    3,
  );
  assert.equal(s.members[uid].name, "Luna");
  assert.equal(s.members[uid].avatar, avatar);
  for (const invalid of [
    "https://example.org",
    "data:image/svg+xml;base64,AAAA",
    avatar + "AAAA",
    "x".repeat(30000),
  ])
    assert.throws(() =>
      syncMember(s, { ...link, avatar: invalid }, guild, role, 4),
    );
  syncMember(s, { ...link, avatar: null }, guild, role, 5);
  assert.equal(s.members[uid].avatar, undefined);
});
test("El perfil conserva solo las victorias reveladas por esa cuenta al volver", () => {
  const s = initial(true);
  s.entries.length = 6;
  view(s, "1", day(22));
  apply(s, "1", { op: "reveal", month: 1, slot: 1 }, day(22));
  const saved = JSON.parse(JSON.stringify(s));
  const wins = (uid) => view(saved, uid, day(23)).entries.filter((x) => x.won);
  assert.deepEqual(
    wins("1").map((x) => x.id),
    [s.entries[0].id],
  );
  assert.equal(wins("1")[0].mine, true);
  assert.deepEqual(wins("2"), []);
});
test("Perfiles ajenos solo tras revelar y con avatar histórico independiente", () => {
  const s = initial(true);
  s.entries.length = 6;
  s.members["1"].avatar = avatar;
  let v = view(s, "2", day(22));
  assert.deepEqual(v.profiles, {});
  assert.equal(v.personal.proposals.length, 1);
  assert.ok(!JSON.stringify(v).includes(avatar));
  s.members["1"].name = "Nombre actual";
  delete s.members["1"].avatar;
  apply(s, "2", { op: "reveal", month: 1, slot: 1 }, day(22));
  v = view(s, "2", day(22));
  assert.equal(v.entries.length, 1);
  const x = v.entries[0];
  assert.equal(x.author, "Miembro 1");
  assert.equal(x.avatar, avatar);
  assert.deepEqual(v.profiles[x.profileKey], {
    name: "Nombre actual",
    avatar: undefined,
  });
  assert.deepEqual(view(s, "3", day(22)).profiles, {});
});
test("Se renuevan siete días y el cierre afecta al dispositivo o a toda la cuenta", () => {
  const s = initial(true);
  for (const key of ["a", "b", "c", "d"])
    s.tickets[key] = {
      uid: key === "d" ? "2" : "1",
      kind: key === "c" ? "login" : "session",
      until: 99,
    };
  assert.equal(sessionAction(s, "a", "read", 42), "renewed");
  assert.equal(s.tickets.a.until, 42 + sessionSeconds * 1000);
  assert.equal(sessionAction(s, "c", "read", 42), "invalid");
  assert.equal(sessionAction(s, "a", "logout", 43), "closed");
  assert.ok(!s.tickets.a && s.tickets.b);
  assert.equal(sessionAction(s, "b", "logoutAll", 44), "closed");
  assert.deepEqual(Object.keys(s.tickets), ["d"]);
  assert.equal(sessionAction(s, "d", "read", 99), "invalid");
});
test("Salida revoca accesos y pausa la participación, un nuevo enlace recupera votos sin saltarse el bloqueo manual", () => {
  const s = initial(true);
  const sync = (op, t) => syncMember(s, event(op, t), guild, role);
  syncMember(s, link, guild, role, 1);
  const x = s.entries[0];
  x.author = uid;
  const ids = s.entries.slice(0, 3).map((x) => x.id);
  apply(s, uid, { op: "vote", ids }, day(22));
  s.tickets.a = { uid, kind: "session", until: 999 };
  sync("member_leave", 2);
  assert.ok(!s.tickets.a);
  assert.throws(() => view(s, uid, day(22)));
  assert.ok(!view(s, "2", day(22)).entries.some((y) => y.id === x.id));
  sync("member_update", 3);
  assert.ok(!active(s, uid));
  syncMember(s, link, guild, role, 4);
  sync("member_leave", 2);
  assert.deepEqual(view(s, uid, day(22)).votes, ids);
  assert.ok(view(s, "2", day(22)).entries.some((y) => y.id === x.id));
  apply(s, "1", { op: "block", uid }, day(22));
  syncMember(s, link, guild, role, 6);
  assert.ok(!active(s, uid));
  apply(s, "1", { op: "block", uid }, day(22));
  assert.ok(active(s, uid));
  assert.throws(() => sync("unsupported", 7));
});
test("Historial de voto privado conserva el texto original", () => {
  const s = initial(true),
    ids = s.entries.slice(0, 3).map((x) => x.id);
  apply(s, "2", { op: "vote", ids }, day(23));
  const original = s.entries[0].t;
  s.entries[0].t = "Editado";
  assert.equal(view(s, "2", day(24)).personal.history[0].texts[0], original);
  assert.deepEqual(view(s, "3", day(24)).personal.history, []);
});

import {
  duelStart,
  duelEnd,
  advanceDuels,
  duelView,
  validPortrait,
} from "./src/duels.ts";
const photo =
  "https://s4.anilist.co/file/anilistcdn/character/large/b171138-WuRvetNXkHiF.png";
const nomination = (owner) => ({
  op: "candidate",
  owner,
  name: "Personaje " + owner,
  image: photo,
});
test("Solo staff, una candidatura por ganador aunque gane varias veces, editable hasta julio", () => {
  const s = initial(true);
  s.entries.length = 6;
  s.entries[1].author = "1";
  advance(s, day(22));
  assert.throws(() => apply(s, "2", nomination("1"), day(23)));
  for (const invalid of ["staff", "2", "99"])
    assert.throws(() => apply(s, "1", nomination(invalid), day(23)));
  assert.ok(validPortrait(photo));
  for (const bad of [
    "javascript:alert(1)",
    photo.replace(".co/", ".co.ejemplo.com/"),
    "data:image/webp;base64,AAAA",
  ])
    assert.ok(!validPortrait(bad));
  apply(s, "1", nomination("1"), day(23));
  assert.throws(() => apply(s, "1", nomination("1"), day(23)));
  const id = s.candidates[0].id;
  apply(s, "1", { ...nomination("1"), id, name: "Corrección" }, day(24));
  assert.equal(s.candidates.length, 1);
  assert.equal(s.candidates[0].name, "Corrección");
  assert.deepEqual(view(s, "2", day(24)).duels.owners, []);
  assert.equal(view(s, "2", day(24)).duels.candidates[0].owner, undefined);
  apply(s, "1", { op: "removeCandidate", owner: "1", id }, day(25));
  assert.equal(s.candidates.length, 0);
  apply(s, "1", nomination("1"), day(26));
  assert.throws(() => apply(s, "1", nomination("3"), day(1, 7)));
  assert.equal(view(s, "1", day(1, 7)).duels.champion, undefined);
  assert.equal(view(s, "1", day(4, 7)).duels.champion, s.candidates[0].id);
});
function bracket(n) {
  const s = initial(true);
  s.closed = true;
  s.candidates = Array.from({ length: n }, (_, i) => ({
    id: "c" + i,
    owner: String(i + 1),
    name: "C" + i,
    image: photo,
  }));
  return s;
}
test("Los cuadros de 2 a 36 personajes se resuelven en 72 horas, sin duplicados y con desempate persistente", () => {
  for (let n = 2; n <= 36; n++) {
    const s = bracket(n);
    advanceDuels(s, new Date(duelStart - 1), () => true);
    assert.equal(s.tournament, undefined);
    advanceDuels(s, new Date(duelStart), () => true);
    const first = s.tournament.rounds[0];
    assert.equal(
      new Set([...first.bye, ...first.matches.flatMap((m) => m.pair)]).size,
      n,
    );
    advanceDuels(s, new Date(duelEnd - 1), () => true);
    assert.equal(s.tournament.champion, undefined);
    assert.equal(s.tournament.rounds.at(-1).end, duelEnd);
    advanceDuels(s, new Date(duelEnd), () => true);
    const winner = s.tournament.champion;
    assert.ok(winner);
    assert.equal(s.tournament.rounds.flatMap((r) => r.matches).length, n - 1);
    assert.ok(
      s.tournament.rounds.every((r) =>
        r.matches.every((m) => m.draw && m.pair.includes(m.winner)),
      ),
    );
    advanceDuels(s, day(7, 7), () => true);
    assert.equal(s.tournament.champion, winner);
  }
});
test("Un voto por duelo y el resultado final del 4 sigue siendo privado después del 7", () => {
  const s = bracket(4),
    start = day(1, 7);
  const matches = view(s, "2", start).duels.rounds[0].matches;
  const vote = (m) => ({ op: "duelVote", match: m.id, choice: m.pair[0] });
  assert.throws(() =>
    apply(s, "2", { ...vote(matches[0]), choice: matches[1].pair[0] }, start),
  );
  for (const m of matches) apply(s, "2", vote(m), start);
  assert.throws(() => apply(s, "2", vote(matches[0]), start));
  const last = view(s, "2", day(3, 7)).duels.rounds[1].matches[0];
  assert.deepEqual(
    last.pair,
    matches.map((m) => m.pair[0]),
  );
  assert.throws(() => apply(s, "3", vote(matches[1]), day(3, 7)));
  apply(s, "2", vote(last), day(3, 7));
  assert.throws(() => apply(s, "3", vote(last), day(4, 7)));
  assert.equal(view(s, "1", day(4, 7)).duels.champion, last.pair[0]);
  for (const d of [4, 7, 31]) {
    const v = view(s, "3", day(d, 7)).duels;
    assert.equal(v.champion, undefined);
    assert.equal(v.rounds[1].matches[0].winner, undefined);
    assert.equal(v.rounds[1].matches[0].draw, undefined);
    assert.equal(v.rounds[1].matches[0].choice, undefined);
  }
});
test("Seis insignias por seis meses de voto, sin incluir los duelos", () => {
  const s = bracket(2);
  for (let m = 1; m <= 6; m++) {
    s.ballots[m + ":2"] = ["a", "b", "c"];
    const v = view(s, "2", day(2, 7)).personal;
    assert.equal(v.badges.length, m);
    assert.equal(v.participationXP, m === 6 ? 3996 : 0);
  }
  assert.equal(view(s, "3", day(2, 7)).personal.badges.length, 0);
});

import { rehearse } from "./src/rehearsal.ts";
test("Ensayo compartido con seis insignias, calendario del staff y reinicio aislado", () => {
  const root = initial(),
    admin = "100000000000000001",
    member = "100000000000000002";
  root.members[admin] = { name: "Staff real", admin: true, blocked: false };
  root.members[member] = { name: "Luna", admin: false, blocked: false };
  root.tickets.test = { uid: member, until: 999, kind: "session" };
  const before = structuredClone(root);
  const call = (op, user = admin, args = {}) =>
    rehearse(root, user, { op, ...args });
  const move = (at) => call("simulate", admin, { at });
  assert.equal(call("read").p, "Envíos");
  assert.throws(() => call("simulate", member, { at: +day(22) }));
  assert.throws(() => call("reset", member));
  assert.throws(() => call("block", admin, { uid: member }));
  for (let m = 1; m <= 6; m++) {
    const v = move(+day(22, m));
    assert.equal(v.p, "Votación");
    const ids = [0, 1, 2].map(
      (d) => v.entries.find((x) => !x.won && x.d === d).id,
    );
    const ballot = call("vote", member, { ids });
    assert.equal(ballot.personal.badges.length, m);
    assert.equal(call("read", member).personal.badges.length, m);
    assert.equal(root.rehearsal.badges[member].length, m);
  }
  const june = move(+day(29, 6));
  assert.equal(june.winnerTotal, 36);
  assert.equal(call("read", member).personal.participationXP, 3996);
  for (const { uid } of june.duels.owners.slice(0, 4))
    call("candidate", admin, nomination(uid));
  const july = move(duelStart);
  assert.equal(july.duels.rounds.length, 1);
  const final = move(july.steps[0].at);
  assert.equal(final.duels.rounds.length, 2);
  assert.ok(move(duelEnd).duels.champion);
  assert.equal(call("read", member).duels.champion, undefined);
  const { rehearsal, ...unaffected } = root;
  assert.deepEqual(unaffected, before);
  call("reset");
  assert.deepEqual(call("read", member).personal.badges, []);
  assert.deepEqual(root.tickets, before.tickets);
});

import { prepareBotAvatar } from "./src/firebase-avatar.ts";
import { readFileSync } from "node:fs";
const firebasePhoto =
  "https://firebasestorage.googleapis.com/v0/b/ejemplo.firebasestorage.app/o/avatares%2Fperfil.png?alt=media&token=solo-pruebas";
test("Firebase por avatar o avatarUrl guarda una miniatura y congela la foto al ganar", async () => {
  const s = initial(true);
  s.entries.length = 6;
  s.entries[0].author = uid;
  const data = { ...link, avatar: firebasePhoto };
  const result = await prepareBotAvatar(data, guild, async (url, options) => {
    assert.equal(String(url), firebasePhoto);
    assert.equal(options.redirect, "error");
    assert.equal(options.credentials, "omit");
    return new Response(readFileSync("public/anilist.png"));
  });
  assert.equal(result, undefined);
  assert.match(data.avatar, /^data:image\/png;base64,/);
  const bytes = Buffer.from(data.avatar.slice(22), "base64");
  assert.equal(bytes.readUInt32BE(16), 96);
  assert.ok(bytes.length <= 16384);
  syncMember(s, data, guild, role, 1);
  advance(s, day(22));
  const change = {
    ...event("member_update", 2),
    avatarUrl: "https://storage.googleapis.com/ejemplo/otra.png",
  };
  assert.equal(
    await prepareBotAvatar(
      change,
      guild,
      async () => new Response(readFileSync("public/kitasan.png")),
    ),
    undefined,
  );
  syncMember(s, change, guild, role);
  assert.notEqual(s.members[uid].avatar, data.avatar);
  assert.equal(change.avatarUrl, undefined);
  apply(s, "2", { op: "reveal", month: 1, slot: 1 }, day(22));
  const v = view(s, "2", day(22)),
    winner = v.entries[0];
  assert.equal(winner.avatar, data.avatar);
  assert.equal(v.profiles[winner.profileKey].avatar, change.avatar);
  assert.ok(!JSON.stringify([s, v]).includes("solo-pruebas"));
});
test("La descarga fallida conserva la foto, admite el PNG anterior y no bloquea el acceso", async () => {
  const s = initial(),
    data = { ...link, avatar };
  await prepareBotAvatar(data, guild);
  syncMember(s, data, guild, role, 1);
  for (const download of [
    async () => new Response(null, { status: 404 }),
    async () => new Response("no es imagen"),
    async () => new Response(new Uint8Array(4 * 1024 * 1024 + 1)),
    async () => {
      throw Error("sin conexión");
    },
  ]) {
    const input = { ...link, avatarUrl: firebasePhoto };
    assert.ok(await prepareBotAvatar(input, guild, download));
    syncMember(s, input, guild, role);
    assert.equal(s.members[uid].avatar, avatar);
    assert.ok(active(s, uid));
  }
  const clear = { ...link, avatarUrl: null };
  await prepareBotAvatar(clear, guild);
  syncMember(s, clear, guild, role);
  assert.equal(s.members[uid].avatar, undefined);
});
test("Solo permite las descargas configuradas para el servidor correcto", async () => {
  let calls = 0;
  const download = async () => {
    calls++;
    return new Response();
  };
  for (const url of [
    "https://example.org/abc",
    "http://storage.googleapis.com/a",
    "https://firebasestorage.googleapis.com.example.org/a",
    "https://ejemplo.web.app:444/a",
  ]) {
    const data = { ...link, avatar: url };
    assert.ok(await prepareBotAvatar(data, guild, download));
  }
  await assert.rejects(
    prepareBotAvatar({ ...link, avatarUrl: firebasePhoto }, "otro", download),
  );
  assert.equal(calls, 0);
});

test("Los textos de Inicio son del staff y conservan párrafos, incluso al reiniciar el ensayo", () => {
  const root = initial(),
    admin = "100000000000000001",
    member = "100000000000000002";
  root.members[admin] = { name: "Staff", admin: true, blocked: false };
  root.members[member] = { name: "Miembro", admin: false, blocked: false };
  const before = rehearse(root, member, { op: "read" });
  const edit = {
    op: "editHome",
    revision: 0,
    calendar: " Enero\r\nFebrero ",
    rules: "Solo anime\n\nSin spoilers.",
    rewards: "Por ganar\n• 2222 XP",
  };
  assert.throws(() => rehearse(root, member, edit));
  assert.equal(root.home, undefined);
  const saved = rehearse(root, admin, edit);
  assert.equal(saved.home.calendar, "Enero\nFebrero");
  assert.equal(saved.home.rules, edit.rules);
  assert.equal(saved.home.rewards, edit.rewards);
  assert.equal(saved.end, before.end);
  assert.equal(saved.home.revision, 1);
  assert.equal(root.rehearsal.home, undefined);
  assert.throws(() => rehearse(root, admin, edit), /Otro administrador/);
  const copy = JSON.parse(JSON.stringify(root));
  rehearse(copy, admin, { op: "reset" });
  assert.deepEqual(rehearse(copy, member, { op: "read" }).home, saved.home);
  assert.deepEqual(view(copy, member, day(1)).home, saved.home);
});
test("Edición de Inicio en archivo y validación del texto completo", () => {
  const s = initial(true),
    now = day(7, 7);
  const edit = { ...view(s, "1", now).home, op: "editHome" };
  assert.throws(() => apply(s, "2", edit, now));
  for (const field of ["calendar", "rules", "rewards"])
    for (const bad of ["  ", false, null, "x".repeat(5001)])
      assert.throws(() => apply(s, "1", { ...edit, [field]: bad }, now));
  assert.equal(s.home, undefined);
  apply(s, "1", { ...edit, rewards: "Texto nuevo" }, now);
  assert.equal(view(s, "2", now).home.rewards, "Texto nuevo");
});
