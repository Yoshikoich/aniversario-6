import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, apply, view, advance, clock } from "./src/event.ts";
const day = (d, m = 1) => new Date(Date.UTC(2027, m - 1, d, 3));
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
