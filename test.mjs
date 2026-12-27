import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, apply, view, advance, clock } from "./src/event.ts";
const day = (d, m = 1) => new Date(Date.UTC(2027, m - 1, d));
test("Participantes sin acceso a identidades, resultados o administración", () => {
  const s = initial(true),
    v = view(s, "2", day(18));
  assert(
    !v.members &&
      v.entries.every((x) => !x.author && !x.uid && x.count === undefined),
  );
  assert.throws(() => apply(s, "2", { op: "close", extra: [] }, day(18)));
});
test("Límite mensual, devolución de cupo y bloqueo de edición", () => {
  const s = initial(true),
    a = { op: "save", t: "Anime", c: 0, d: 1 };
  for (let i = 0; i < 2; i++) apply(s, "2", a, day(17));
  assert.throws(() => apply(s, "2", a, day(17)));
  apply(s, "2", { op: "remove", id: s.entries.at(-1).id }, day(17));
  apply(s, "2", a, day(17));
  assert.throws(() => apply(s, "2", a, day(18)));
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
    assert.throws(() => apply(s, "2", { op: "vote", ids: invalid }, day(18)));
  let a = { op: "vote", ids: ids.slice(0, 3) };
  apply(s, "2", a, day(24));
  assert.throws(() => apply(s, "2", a, day(24)));
  assert.deepEqual(view(s, "2", day(18, 2)).votes, []);
});
test("Desempate estable, finalistas y ganadores", () => {
  const s = initial(true);
  advance(s, day(25));
  let ids = s.finals[1].map((x) => x.id);
  assert.equal(ids.length, 12);
  advance(s, day(26));
  assert.deepEqual(
    s.finals[1].map((x) => x.id),
    ids,
  );
  apply(s, "1", { op: "winners", ids: ids.slice(0, 6) }, day(28));
  assert.equal(view(s, "2", day(28)).entries.filter((x) => x.author).length, 6);
});
test("Poca participación y cierre anticipado", () => {
  const s = initial(true);
  s.entries.length = 9;
  assert.equal(advance(s, day(18)).p, "Pase directo");
  s.entries.length = 4;
  assert.equal(advance(s, day(18)).p, "Faltan propuestas");
  apply(
    s,
    "1",
    { op: "close", extra: Array.from({ length: 36 }, (_, i) => "Reto " + i) },
    day(18),
  );
  assert.equal(view(s, "1", day(18)).entries.filter((x) => x.won).length, 36);
  assert.equal(clock(s, day(1, 2)).p, "Archivo");
});
test("Dificultad ausente", () => {
  let s = initial(true);
  s.entries.forEach((x) => (x.d = 1));
  assert.equal(advance(s, day(18)).p, "Falta una dificultad");
});
