import Characters from "./Characters";
import Profile, { Avatar } from "./Profile";
import { useState, useEffect, useRef } from "react";
import type { view } from "./event";
type Data = ReturnType<typeof view> & {
  local: boolean;
  day: number;
  trial?: boolean;
  steps?: { at: number; title: string }[];
};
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
  const [chosenMonth, chooseMonth] = useState<number>();
  const [opened, setOpened] = useState<string[]>([]);
  const [profile, setProfile] = useState("");
  const [page, setPage] = useState("inicio");
  useEffect(() => {
    const sync = () => {
      setProfile("");
      setPage(
        location.hash === "#personajes"
          ? "personajes"
          : location.hash === "#resultados"
            ? "resultados"
            : location.hash === "#propuestas"
              ? "propuestas"
              : "inicio",
      );
      chooseMonth(undefined);
      setOpened([]);
      filter(-1);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [round, setRound] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null),
    started = useRef(false),
    order = useRef(new Map<string, number>());
  async function send(op: string, fields: object = {}) {
    error("");
    wait(true);
    try {
      const res = await fetch(
        import.meta.env.DEV && location.search.includes("practice=1")
          ? "/api/event?practice=1"
          : "/api/event",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            op,
            ...fields,
            ...(import.meta.env.DEV
              ? { asMember: location.search.includes("member=1") }
              : {}),
          }),
        },
      );
      const a = await res.json();
      if (a.signedOut || res.status === 401) {
        set(undefined);
        setProfile("");
        setOpened([]);
        manage(false);
        open("");
        pick([]);
        search("");
        filter(-1);
        dif(-1);
        order.current.clear();
        error(
          a.error ||
            "Sesión cerrada. Para entrar de nuevo, escribe /aniversario en Discord y pulsa «Participar».",
        );
        return;
      }
      if (!res.ok) {
        error(a.error);
        return;
      }
      for (const x of a.entries)
        if (!order.current.has(x.id)) order.current.set(x.id, Math.random());
      a.entries.sort(
        (x: any, y: any) => order.current.get(x.id)! - order.current.get(y.id)!,
      );
      set(a);
      if (op === "reset" || op === "simulate") {
        setOpened([]);
        chooseMonth(undefined);
      }
      if (op === "reveal") {
        const { month, slot } = fields as { month: number; slot: number };
        setOpened((old) => [...old, month + "-" + slot]);
        celebrate();
      }
      pick(a.votes);
      tick(
        Math.ceil(
          ((a.duels.rounds.at(-1)?.end > a.now
            ? a.duels.rounds.at(-1).end
            : a.end) -
            a.now) /
            1000,
        ),
      );
      open("");
      dialog.current?.close();
      if (op !== "read" && op !== "reveal") {
        search("");
        filter(-1);
        dif(-1);
      }
      return true;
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
    if (
      !data ||
      data.local ||
      data.trial ||
      (!data.end && !data.duels.rounds.length)
    )
      return;
    const t = setInterval(() => tick((n) => n - 1), 1000);
    return () => clearInterval(t);
  }, [data]);
  useEffect(() => {
    if (
      seconds === 0 &&
      data &&
      !data.local &&
      !data.trial &&
      (data.end || data.duels.rounds.length)
    )
      send("read");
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
          (data.now >= data.duels.start ? "Julio" : months[data.m - 1]) +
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
          <h1 className="loginBrand">
            <img src="/anilist.png" alt="Añilist" width="64" height="64" />
            Añiversario
          </h1>
          <p>{err || "Abriendo Añilist…"}</p>
        </main>
      </>
    );
  const { p, m } = data,
    resultsMonths = data.roundsWithResults,
    conceal = p === "Resultados" || p === "Archivo",
    entries = data.entries.filter((x) => !x.won && !conceal),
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
      (d < 0 || d === x.d) &&
      norm(x.t).includes(norm(q)) &&
      (f < 0 || [x.mine, data.votes.includes(x.id), x.m === m][f]),
  );
  const activeRound =
    resultsMonths.find((r) => r.month === chosenMonth) ?? resultsMonths.at(-1);
  const index = resultsMonths.findIndex((r) => r === activeRound);
  const month = activeRound?.month ?? 0;
  const resultBoard = activeRound && (
    <section className="prizes" aria-label="Retos ganadores">
      <div className="monthPicker">
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={index <= 0}
          onClick={() => chooseMonth(resultsMonths[index - 1].month)}
        >
          ‹
        </button>
        <select
          aria-label="Mes de resultados"
          value={month}
          onChange={(e) => chooseMonth(Number(e.target.value))}
        >
          {resultsMonths.map((r) => (
            <option key={r.month} value={r.month}>
              {months[r.month - 1]}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="Mes siguiente"
          disabled={index >= resultsMonths.length - 1}
          onClick={() => chooseMonth(resultsMonths[index + 1].month)}
        >
          ›
        </button>
      </div>
      <span aria-live="polite" className="sr-only">
        Retos ganadores de {months[month - 1]}
      </span>
      <div className="prizeGrid">
        {Array.from({ length: activeRound.size }, (_, i) => {
          const slot = i + 1,
            key = month + "-" + slot;
          const winner = data.entries.find(
            (x) => x.won === month && x.slot === slot,
          );
          const visible = opened.includes(key) && winner;
          return (
            <div key={key} className="prizeWrap">
              <button
                type="button"
                className="prize"
                aria-expanded={!!visible}
                aria-label={
                  (visible ? "Ocultar" : "Revelar") +
                  " reto " +
                  slot +
                  " de " +
                  months[month - 1].toLowerCase() +
                  (visible ? " · " + visible.author + " · " + visible.t : "")
                }
                aria-disabled={busy}
                onClick={() => {
                  if (busy) return;
                  if (visible) setOpened((old) => old.filter((k) => k !== key));
                  else if (winner) setOpened((old) => [...old, key]);
                  else send("reveal", { month, slot });
                }}
              >
                <span className="lantern" aria-hidden="true">
                  {slot}
                </span>
                {visible ? (
                  <span>
                    <strong>{visible.author}</strong>
                    {visible.t}
                  </span>
                ) : (
                  <span>Revelar reto</span>
                )}
              </button>
              {visible && visible.profileKey && (
                <button
                  className="winnerProfile"
                  aria-label={"Ver perfil de " + visible.author}
                  onClick={() => {
                    error("");
                    setProfile(visible.mine ? "self" : visible.profileKey!);
                  }}
                >
                  <Avatar name={visible.author!} src={visible.avatar} />
                  Ver perfil
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
  const monthName = months[m - 1].toLowerCase();
  const headline = editing
    ? "¡Envía tus propuestas de " + monthName + "!"
    : voting
      ? "¡Elige los retos de " + monthName + "!"
      : archive
        ? "¡Gracias por participar!"
        : p === "Resultados"
          ? "Terminó la ronda de " + monthName
          : p === "Próximamente"
            ? "¡Se acerca el Añiversario!"
            : "Ronda en pausa";
  const summary = editing
    ? "Envía hasta tres requisitos de anime este mes. Tienes hasta el 21 de " +
      monthName +
      "."
    : voting
      ? "Vota del 22 al 28 de " +
        monthName +
        ". Elige de tres a seis propuestas, al menos una de cada dificultad habilitada."
      : archive
        ? "El archivo reúne los retos elegidos durante el Añiversario."
        : p === "Resultados"
          ? "Los resultados ya están disponibles. Tú decides cuándo abrirlos."
          : p === "Próximamente"
            ? "Empezamos el 1 de enero de 2027. Seis meses para elegir 36 retos de anime."
            : "El equipo está revisando los requisitos disponibles.";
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
          <div className="siteTabs" role="navigation" aria-label="Principal">
            <a
              href="#inicio"
              aria-current={page === "inicio" ? "page" : undefined}
            >
              <img src="/anilist.png" alt="" width="52" height="52" />
              Inicio
            </a>
            <a
              href="#propuestas"
              aria-current={page === "propuestas" ? "page" : undefined}
            >
              Propuestas
            </a>
            <a
              href="#resultados"
              aria-current={page === "resultados" ? "page" : undefined}
            >
              Resultados
            </a>
            <a
              href="#personajes"
              aria-current={page === "personajes" ? "page" : undefined}
            >
              Personajes propuestos
            </a>
          </div>
          <div className="toolbar">
            <div className="memberGreeting">
              <Avatar name={data.name} src={data.avatar} />
              <strong>Hola, {data.name}</strong>
              <button
                onClick={() => {
                  error("");
                  setProfile("self");
                }}
              >
                Perfil
              </button>
            </div>
            {data.admin && (
              <button onClick={() => manage(!admin)}>
                {admin ? "Cerrar panel" : "Administración"}
              </button>
            )}
            <button onClick={() => send("read")}>Actualizar</button>
            {data.local && (
              <>
                <span>Prueba local</span>
                <select
                  aria-label="Fase de prueba"
                  value={data.day}
                  onChange={(e) => send("simulate", { day: +e.target.value })}
                >
                  {[1, 22, 29, 182, 183, 184, 185, 188].map((day, i) => (
                    <option key={day} value={day} disabled={day < data.day}>
                      {
                        [
                          "Envíos",
                          "Votación",
                          "Resultados",
                          "1 de julio",
                          "2 de julio",
                          "3 de julio",
                          "4 de julio",
                          "7 de julio",
                        ][i]
                      }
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
          {data.trial && (
            <div className="trialBar">
              <div>
                <strong>Prueba compartida</strong> ·{" "}
                {new Intl.DateTimeFormat("es-AR", {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "America/Argentina/Buenos_Aires",
                  hourCycle: "h23",
                }).format(data.now)}{" "}
                · Argentina
                <small>
                  El reloj está pausado. Los votos, las insignias y los premios
                  de prueba no cuentan para el evento real.
                </small>
              </div>
              {staff && (
                <div>
                  <select
                    disabled={busy || !data.steps?.length}
                    aria-label="Avanzar prueba"
                    value=""
                    onChange={(e) => {
                      const at = Number(e.target.value);
                      if (
                        at &&
                        confirm(
                          "¿Avanzar para todo el equipo a " +
                            e.target.selectedOptions[0].text +
                            "? Las rondas anteriores se cerrarán.",
                        )
                      )
                        send("simulate", { at });
                    }}
                  >
                    <option value="">Avanzar prueba…</option>
                    {data.steps?.map((step) => (
                      <option value={step.at} key={step.at}>
                        {step.title}
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        prompt(
                          "Esto borra los votos, las propuestas y las insignias de prueba de todo el equipo. Escribe REINICIAR para confirmar.",
                        ) === "REINICIAR"
                      )
                        send("reset");
                    }}
                  >
                    Reiniciar ensayo
                  </button>
                </div>
              )}
            </div>
          )}
          {staff && (
            <section className="panel">
              <h2>Administración</h2>
              {!archive && (
                <button
                  disabled={!data.rounds.some((r) => r.editable)}
                  onClick={() => show("settings")}
                >
                  Dificultades por mes
                </button>
              )}
              {!data.trial && (
                <button onClick={() => show("users")}>Miembros</button>
              )}
              {!archive && (
                <button onClick={() => show("close")}>Finalizar evento</button>
              )}
            </section>
          )}
          <div id="mobile">
            {data.now >= data.duels.start ? "Julio" : months[m - 1]} ·{" "}
            {data.now >= data.duels.start ? "Añiversario" : p}{" "}
            {seconds > 0 &&
              "· " +
                Math.floor(seconds / 86400) +
                " d " +
                (Math.floor(seconds / 3600) % 24) +
                " h " +
                (Math.floor(seconds / 60) % 60) +
                " min"}
          </div>
          {page === "inicio" ? (
            <div className="homepage">
              <div className="homegrid">
                <section>
                  <h1>Anuncios</h1>
                  <div className="festival">
                    <strong>✦ Añilist · 6.º Añiversario</strong>
                    <h2>
                      {data.now < data.duels.start
                        ? headline
                        : data.now < data.duels.end
                          ? "¡Elige el personaje de la badge!"
                          : "¡Gracias por participar!"}
                    </h2>
                    <p>
                      {data.now < data.duels.start
                        ? summary
                        : data.now < data.duels.end
                          ? "Vota una vez en cada duelo del 1 al 3 de julio."
                          : "El resultado del torneo se anuncia el 7 de julio en Añilist."}
                    </p>
                  </div>
                  {!conceal && resultsMonths.length > 0 && (
                    <a className="previousRound" href="#resultados">
                      Terminó la ronda de{" "}
                      {months[resultsMonths.at(-1)!.month - 1].toLowerCase()} ·
                      Ver resultados →
                    </a>
                  )}
                  <details>
                    <summary>Calendario del Añiversario</summary>De enero a
                    junio de 2027. Envíos del 1 al 21 y votación del 22 al 28,
                    en horario de Argentina.
                  </details>
                  <details>
                    <summary>Reglamento</summary>Solo anime. Puedes enviar tres
                    propuestas al mes y seis en total. Las propuestas son
                    anónimas hasta ganar. Cada mes se eligen seis retos y cada
                    participante puede ganar hasta tres veces en todo el evento.
                    Los empates se resuelven por sorteo.
                  </details>
                  <details className="rewards">
                    <summary>Recompensas</summary>
                    <h3>Por ganar</h3>
                    <ul>
                      <li>
                        Proponer un personaje para la badge del Añiversario.
                        Puedes proponer uno en total, aunque ganes varias veces.
                      </li>
                      <li>
                        <strong>2222 XP</strong> por requisito ganador, hasta{" "}
                        <strong>6666 XP</strong>.
                      </li>
                      <li>Participar en el sorteo especial del Añiversario.</li>
                    </ul>
                    <h3>Por participar</h3>
                    <p>
                      Ganas una insignia por cada mes en que votes, de enero a
                      junio. Al reunir las seis recibes <strong>3996 XP</strong>{" "}
                      (666 × 6).
                    </p>
                  </details>
                </section>
                {data.now >= data.duels.start ? (
                  <section className="roundInfo">
                    <strong>✦ Añiversario</strong>
                    <h2>Julio 2027</h2>
                    <p>
                      {data.now < data.duels.end
                        ? "Votación de personajes"
                        : "Votación terminada"}
                    </p>
                    <a className="primary" href="#personajes">
                      {data.now < data.duels.end
                        ? "Ir a los duelos"
                        : "Ver personajes"}{" "}
                      →
                    </a>
                  </section>
                ) : (
                  <section className="roundInfo">
                    <strong>✦ Ronda {m} de 6</strong>
                    <h2>{months[m - 1]} 2027</h2>
                    <p>{p}</p>
                    <div>
                      {data.levels.map((i) => (
                        <span key={i} style={{ color: colors[i] }}>
                          {levels[i]}
                        </span>
                      ))}
                    </div>
                    <a
                      className="primary"
                      href={conceal ? "#resultados" : "#propuestas"}
                    >
                      {conceal
                        ? "Ver resultados"
                        : voting && !locked
                          ? "Ir a votar"
                          : editing
                            ? "Ir a propuestas"
                            : "Ver propuestas"}{" "}
                      →
                    </a>
                  </section>
                )}
              </div>
            </div>
          ) : page === "personajes" ? (
            <Characters data={data} staff={staff} send={send} busy={busy} />
          ) : page === "resultados" ? (
            <div className="resultsPage">
              <h1>Resultados</h1>
              {resultBoard && (
                <p>
                  Elige un farolillo para descubrir el reto y quién lo propuso.
                </p>
              )}
              {resultBoard}
              {!resultBoard && (
                <p>
                  Aquí podrás revelar los seis retos cuando termine la primera
                  ronda.
                </p>
              )}
            </div>
          ) : (
            <>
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
                    ? "El Añiversario ha terminado"
                    : editing
                      ? "Envíos abiertos · Votación del 22 al 28 (Argentina)"
                      : p === "Cierre pendiente"
                        ? "No hay seis plazas elegibles. El staff completará los retos pendientes."
                        : p}
                </p>
              )}
              {conceal ? (
                <p className="resultLink">
                  La ronda está cerrada.{" "}
                  <a href="#resultados">Ver resultados →</a>
                </p>
              ) : (
                <>
                  <nav>
                    <input
                      type="search"
                      aria-label="Buscar requisito"
                      placeholder="⌕  Buscar requisito"
                      value={q}
                      onChange={(e) => search(e.target.value)}
                    />
                    {[levels, ["Mis propuestas", "Mis votos", "Este mes"]].map(
                      (a, i) => (
                        <select
                          key={i}
                          aria-label={["Dificultad", "Filtros"][i]}
                          value={[d, f][i]}
                          onChange={(e) => [dif, filter][i](+e.target.value)}
                        >
                          <option value="-1">
                            {["Dificultad", "Filtros"][i]}
                          </option>
                          {options(a)}
                        </select>
                      ),
                    )}
                  </nav>
                  <section id="cards" className="list">
                    {!list.length && <p>Sin propuestas para esta selección.</p>}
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
                              <b style={{ background: colors[x.d] }}>
                                {levels[x.d]}
                              </b>
                            </>
                          )}
                        </div>
                        <p>{x.t}</p>
                        <div
                          className={editing && (x.mine || staff) ? "own" : ""}
                        >
                          {voting ? (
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
                </>
              )}
            </>
          )}
          {profile && (
            <Profile
              data={data}
              profileKey={profile}
              opened={opened}
              close={() => {
                setProfile("");
                error("");
              }}
              logout={(all) => send(all ? "logoutAll" : "logout")}
              error={err}
              busy={busy}
            />
          )}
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
                      {user.away ? "· Fuera del servidor" : ""}{" "}
                      <button
                        type="button"
                        disabled={
                          user.self || user.banned || (archive && !user.blocked)
                        }
                        onClick={() => send("block", { uid })}
                      >
                        {user.self
                          ? "Tú"
                          : user.banned
                            ? "Baneado"
                            : user.blocked
                              ? "Reactivar"
                              : "Bloquear"}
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
