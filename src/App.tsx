import { useState, useEffect, useRef } from "react";
import type { view } from "./event";
type Data = ReturnType<typeof view> & { local: boolean; day: number };
const levels = ["Fácil", "Medio", "Difícil"],
  colors = ["#81f9ae", "#ffda72", "#ff858f", "#ffe1b2"],
  months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio"];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const options = (a: string[]) =>
  a.map((v, i) => (
    <option key={i} value={i}>
      {v}
    </option>
  ));
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement("span");
    piece.style.cssText =
      "position:fixed;z-index:30;top:-12px;pointer-events:none;width:7px;height:12px;left:" +
      Math.random() * 100 +
      "%;background:" +
      ["#e52c44", "#ffca55", "#fff8ed"][i % 3];
    document.body.append(piece);
    piece.animate(
      [
        { transform: "rotate(0)" },
        { transform: "translate(30px,105vh) rotate(680deg)" },
      ],
      { duration: 1600 + Math.random() * 1500, delay: Math.random() * 500 },
    ).onfinish = () => piece.remove();
  }
}
export default function App() {
  const [data, set] = useState<Data>(),
    [err, error] = useState(""),
    [q, search] = useState(""),
    [d, dif] = useState(-1),
    [f, filter] = useState(-1),
    [ids, pick] = useState<string[]>([]),
    [admin, manage] = useState(false),
    [mode, open] = useState(""),
    [text, write] = useState(""),
    [busy, wait] = useState(false),
    [seconds, tick] = useState(0);
  const [round, setRound] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null),
    started = useRef(false),
    order = useRef(new Map<string, number>());
  async function send(op: string, fields: object = {}) {
    error("");
    wait(true);
    try {
      const res = await fetch("/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, ...fields }),
      });
      const a = await res.json();
      if (!res.ok) {
        if (res.status === 401) set(undefined);
        error(a.error);
        return;
      }
      for (const x of a.entries)
        if (!order.current.has(x.id)) order.current.set(x.id, Math.random());
      a.entries.sort(
        (x: any, y: any) => order.current.get(x.id)! - order.current.get(y.id)!,
      );
      set(a);
      if (op === "reveal") {
        search("");
        dif(-1);
        filter(3);
        celebrate();
      }
      pick(a.votes);
      tick(Math.ceil((a.end - a.now) / 1000));
      open("");
      dialog.current?.close();
      if (op !== "read" && op !== "reveal") {
        search("");
        filter(-1);
        dif(-1);
      }
    } catch {
      error("No se pudo conectar al servidor.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(location.hash.slice(1)).get("login");
    if (token) history.replaceState(null, "", "/");
    send(token ? "login" : "read", { token });
  }, []);
  useEffect(() => {
    if (!data?.end || data.local) return;
    const t = setInterval(() => tick((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [data]);
  useEffect(() => {
    if (seconds === 0 && data?.end && !data.local) send("read");
  }, [seconds]);
  const banner = (
    <header aria-label="Añilist · 6.º Añiversario">
      {Array.from({ length: 24 }, (_, i) => (
        <span
          key={i}
          className={i % 2 ? "spark" : "star"}
          style={{
            left: ((i * 37) % 99) + "%",
            top: i % 2 ? 0 : ((i * 19) % 78) + "%",
            animationDelay: -i * 0.42 + "s",
          }}
        >
          ✦
        </span>
      ))}
      <div id="clock">
        {data &&
          months[data.m - 1] +
            " · " +
            (data.p === "Votación" ? "Votación" : "Añiversario")}
        {seconds > 0 && (
          <time>
            {Math.floor(seconds / 86400)} d {Math.floor(seconds / 3600) % 24} h{" "}
            {Math.floor(seconds / 60) % 60} min
          </time>
        )}
      </div>
    </header>
  );
  if (!data)
    return (
      <>
        {banner}
        <main>
          <h1>Añiversario</h1>
          <p>{err || "Abriendo Añilist…"}</p>
        </main>
      </>
    );
  const { entries, p, m } = data,
    staff = admin && data.admin,
    voting = p === "Votación",
    locked = !!data.votes.length,
    editing = p === "Envíos",
    archive = p === "Archivo";
  const selected = entries.filter((x) => ids.includes(x.id)),
    missing = levels.filter(
      (_, i) => data.levels.includes(i) && !selected.some((x) => x.d === i),
    ),
    item = entries.find((x) => x.id === mode);
  const show = (v: string) => {
    error("");
    open(v);
    if (v === "settings")
      setRound(data.rounds.find((r) => r.editable)?.month ?? m);
    write(entries.find((x) => x.id === v)?.t || "");
    dialog.current?.showModal();
  };
  const match = entries.find(
    (x) =>
      x.id !== mode &&
      norm(text)
        .split(/\W+/)
        .some((w) => w.length > 3 && norm(x.t).includes(w)),
  );
  const list = entries.filter(
    (x) =>
      (archive || !x.won || f === 3) &&
      (d < 0 || d === x.d) &&
      norm(x.t).includes(norm(q)) &&
      (f < 0 || [x.mine, data.votes.includes(x.id), x.m === m, !!x.won][f]),
  );
  const choose = (id: string) => {
    error("");
    if (ids.includes(id)) pick(ids.filter((x) => x !== id));
    else if (ids.length < 6) pick([...ids, id]);
    else error("Retira un voto antes de elegir otro.");
  };
  return (
    <>
      {banner}
      <div className="stage">
        <img alt="" className="companion left" src="/kitasan.png" />
        <main>
          {" "}
          <div className="toolbar">
            <strong>Hola, {data.name}</strong>
            {data.admin && (
              <button onClick={() => manage(!admin)}>
                {admin ? "Cerrar panel" : "Administración"}
              </button>
            )}
            <button onClick={() => send("read")}>Actualizar</button>
            {data.local && (
              <>
                <span>Prueba local · Enero</span>
                <select
                  aria-label="Fase de prueba"
                  value={data.day}
                  onChange={(e) => send("simulate", { day: +e.target.value })}
                >
                  {[1, 22, 29].map((day, i) => (
                    <option key={day} value={day} disabled={day < data.day}>
                      {["Envíos", "Votación", "Resultados"][i]}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    confirm("¿Reiniciar los datos locales?") && send("reset")
                  }
                >
                  Reiniciar prueba
                </button>
              </>
            )}
          </div>
          {staff && !archive && (
            <section className="panel">
              <h2>Administración</h2>
              <button
                disabled={!data.rounds.some((r) => r.editable)}
                onClick={() => show("settings")}
              >
                Dificultades por mes
              </button>
              <button onClick={() => show("users")}>Miembros</button>
              <button onClick={() => show("close")}>Finalizar evento</button>
            </section>
          )}
          <div id="mobile">
            {months[m - 1]} · {p}{" "}
            {seconds > 0 &&
              "· " +
                Math.floor(seconds / 86400) +
                " d " +
                (Math.floor(seconds / 3600) % 24) +
                " h " +
                (Math.floor(seconds / 60) % 60) +
                " min"}
          </div>
          <div className="row">
            <h1>{archive ? "¡Gracias por participar!" : "Propuestas"}</h1>
            {(editing || (staff && p === "Falta una dificultad")) && (
              <button className="primary" onClick={() => show("new")}>
                ＋ Proponer
              </button>
            )}
            {voting && (
              <aside>
                <div>
                  <div id="hearts">
                    {[
                      ...data.levels,
                      ...Array(6 - data.levels.length).fill(3),
                    ].map((n, i) => (
                      <i
                        key={i}
                        style={{ "--c": colors[n] } as any}
                        className={
                          (
                            i < data.levels.length
                              ? missing.includes(levels[n])
                              : i >= ids.length + missing.length
                          )
                            ? "empty"
                            : ""
                        }
                      />
                    ))}
                  </div>
                  <small id="hint">
                    {locked
                      ? "Votación definitiva"
                      : missing.length
                        ? "Falta " + missing.join(" · ")
                        : ids.length < 3
                          ? "Elige al menos 3"
                          : 6 - ids.length + " votos libres"}
                  </small>
                </div>
                <button
                  className="primary"
                  disabled={locked || busy}
                  onClick={() =>
                    missing.length
                      ? error("Falta " + missing.join(" · "))
                      : ids.length < 3
                        ? error("Selecciona al menos tres requisitos.")
                        : show("vote")
                  }
                >
                  {locked ? "Votos enviados" : "Confirmar votos"}
                </button>
              </aside>
            )}
          </div>
          {(editing || voting) && (
            <p className="my-3">
              Dificultades del mes ·{" "}
              {data.levels.map((n) => levels[n]).join(" · ")}
            </p>
          )}
          {!voting && (
            <p className="mt-3 text-amber-100">
              {archive
                ? "Retos ganadores y archivo del Añiversario"
                : editing
                  ? "Envíos abiertos · Votación del 22 al 28 (Argentina)"
                  : p === "Cierre pendiente"
                    ? "No hay seis plazas elegibles. El staff completará los retos pendientes."
                    : p}
            </p>
          )}
          {data.pending.map((month) => (
            <div className="panel" key={month}>
              <strong>
                ¡Resultados de {months[month - 1].toLowerCase()} disponibles!
              </strong>
              <button
                className="primary"
                disabled={busy}
                onClick={() => send("reveal", { month })}
              >
                Revelar ganadores
              </button>
            </div>
          ))}
          {archive && (
            <ol className="panel">
              {entries
                .filter((x) => x.won)
                .sort((a, b) => a.won! - b.won!)
                .map((x) => (
                  <li key={x.id}>
                    {months[x.won! - 1]} · {x.t} — {x.author}
                  </li>
                ))}
            </ol>
          )}
          <nav>
            <input
              type="search"
              aria-label="Buscar requisito"
              placeholder="⌕  Buscar requisito"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {[
              levels,
              ["Mis propuestas", "Mis votos", "Este mes", "Ganadoras"],
            ].map((a, i) => (
              <select
                key={i}
                aria-label={["Dificultad", "Filtros"][i]}
                value={[d, f][i]}
                onChange={(e) => [dif, filter][i](+e.target.value)}
              >
                <option value="-1">{["Dificultad", "Filtros"][i]}</option>
                {options(a)}
              </select>
            ))}
          </nav>
          <section id="cards" className="list">
            {!list.length && (
              <p>
                {data.pending.length && (archive || p === "Resultados")
                  ? "Revela los resultados para ver los retos."
                  : "Sin propuestas para esta selección."}
              </p>
            )}
            {list.map((x) => (
              <article
                key={x.id}
                className={ids.includes(x.id) ? "chosen" : ""}
              >
                <div>
                  {x.supplement ? (
                    <b>Staff</b>
                  ) : (
                    <>
                      <b style={{ background: colors[x.d] }}>{levels[x.d]}</b>
                    </>
                  )}
                </div>
                <p>
                  {x.t}
                  {x.won && (
                    <small>
                      ★ {x.author} · {months[x.won - 1]}
                    </small>
                  )}
                  {x.count !== undefined && (!x.won || x.won === m) && (
                    <small>{x.count} votos</small>
                  )}
                </p>
                <div className={editing && (x.mine || staff) ? "own" : ""}>
                  {x.won ? null : voting ? (
                    <button
                      className="vote"
                      disabled={locked}
                      aria-pressed={ids.includes(x.id)}
                      onClick={() => choose(x.id)}
                    >
                      {ids.includes(x.id) ? "✓ Elegido" : "♡ Votar"}
                    </button>
                  ) : editing && (x.mine || staff) ? (
                    <>
                      <button onClick={() => show(x.id)}>Editar</button>
                      <button
                        onClick={() => {
                          if (confirm("¿Retirar esta propuesta?"))
                            send("remove", { id: x.id });
                        }}
                      >
                        Retirar
                      </button>
                    </>
                  ) : null}
                </div>
                {staff && (
                  <small className="admin">
                    Autor · {x.author} ({x.uid})
                  </small>
                )}
              </article>
            ))}
          </section>
          <dialog ref={dialog} onCancel={() => open("")}>
            <form
              key={mode}
              onSubmit={(e) => {
                e.preventDefault();
                let v = new FormData(e.currentTarget);
                if (mode === "close") {
                  if (confirm("¿Cerrar definitivamente el evento?"))
                    send("close", {
                      extra: String(v.get("extra"))
                        .split("\n")
                        .map((t) => t.trim())
                        .filter(Boolean),
                    });
                } else if (mode === "vote") send("vote", { ids });
                else if (mode === "settings")
                  send(mode, {
                    month: Number(v.get("month")),
                    levels: v.getAll("levels").map(Number),
                  });
                else
                  send("save", {
                    staff: v.has("staff"),
                    id: item?.id,
                    t: text,
                    d: Number(v.get("d")),
                  });
              }}
            >
              {mode === "close" ? (
                <>
                  <h2>Completar el Añiversario</h2>Escribe los{" "}
                  {36 - data.winnerTotal} retos que faltan, uno por línea. Se
                  acreditarán al staff y el archivo quedará en modo lectura.
                  <textarea name="extra" rows={9} />
                </>
              ) : mode === "vote" ? (
                <>
                  <h2>¿Confirmas tus votos?</h2>
                  <ul>
                    {selected.map((x) => (
                      <li key={x.id}>{x.t}</li>
                    ))}
                  </ul>
                  Una vez enviados, no podrás cambiarlos ni añadir más este mes.
                </>
              ) : mode === "settings" ? (
                <>
                  <h2>Dificultades por mes</h2>
                  <p>
                    Los cambios se permiten hasta el día 21 de cada mes, hora
                    argentina.
                  </p>
                  <select
                    name="month"
                    aria-label="Ronda"
                    value={round}
                    onChange={(e) => setRound(+e.target.value)}
                  >
                    {data.rounds.map((r) => (
                      <option
                        key={r.month}
                        value={r.month}
                        disabled={!r.editable}
                      >
                        {months[r.month - 1]}
                      </option>
                    ))}
                  </select>
                  <div key={round}>
                    {levels.map((l, i) => (
                      <label className="block my-3" key={i}>
                        <input
                          type="checkbox"
                          name="levels"
                          value={i}
                          defaultChecked={data.rounds[
                            round - 1
                          ]?.levels.includes(i)}
                        />{" "}
                        {l}
                      </label>
                    ))}
                  </div>
                </>
              ) : mode === "users" ? (
                <>
                  <h2>Participantes</h2>
                  {Object.entries(data.members || {}).map(([uid, user]) => (
                    <p key={uid}>
                      {user.name} · {uid}{" "}
                      <button
                        type="button"
                        onClick={() => send("block", { uid })}
                      >
                        {user.blocked ? "Desbloquear" : "Bloquear"}
                      </button>
                    </p>
                  ))}
                </>
              ) : (
                <>
                  <h2>{item ? "Editar" : "Proponer un reto"}</h2>
                  <label>
                    Requisito de anime
                    <textarea
                      required
                      maxLength={250}
                      rows={4}
                      value={text}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                  {match && <p>Propuesta similar · {match.t}</p>}
                  <label>
                    Dificultad aproximada
                    <select name="d" defaultValue={item?.d}>
                      {data.levels
                        .filter(
                          (n) =>
                            p !== "Falta una dificultad" ||
                            !entries.some((x) => !x.won && x.d === n),
                        )
                        .map((n) => (
                          <option key={n} value={n}>
                            {levels[n]}
                          </option>
                        ))}
                    </select>
                  </label>
                  {staff && !item && editing && (
                    <label>
                      <input type="checkbox" name="staff" /> Requisito del staff
                    </label>
                  )}
                  <small>Tu nombre solo se publicará si ganas.</small>
                </>
              )}
              {err && <p role="alert">{err}</p>}
              <div className="actions">
                <button
                  type="button"
                  onClick={() => {
                    open("");
                    error("");
                    dialog.current?.close();
                  }}
                >
                  Cancelar
                </button>
                {mode !== "users" && (
                  <button disabled={busy} className="primary">
                    {mode === "vote"
                      ? "Enviar votos"
                      : mode === "new"
                        ? "Publicar"
                        : "Guardar"}
                  </button>
                )}
              </div>
            </form>
          </dialog>
          {err && !mode && (
            <div id="notice" role="alert">
              {err}
            </div>
          )}
        </main>
        <img alt="" className="companion right" src="/satono-diamond.png" />
      </div>
    </>
  );
}
