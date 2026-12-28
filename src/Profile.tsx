import { useEffect, useRef, useState } from "react";
import type { view } from "./event";

type Data = ReturnType<typeof view> & { local: boolean };
const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio"];
const levels = ["Fácil", "Medio", "Difícil"];

export function Avatar({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState("");
  return src && failed !== src ? (
    <img className="portrait" src={src} alt="" onError={() => setFailed(src)} />
  ) : (
    <span className="portrait fallback" aria-hidden="true">
      {Array.from(name.trim())[0]?.toUpperCase() || "✦"}
    </span>
  );
}

export default function Profile({
  data,
  profileKey,
  opened,
  close,
  logout,
  error,
  busy,
}: {
  data: Data;
  profileKey: string;
  opened: string[];
  close: () => void;
  logout: (all: boolean) => void;
  error: string;
  busy: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, select] = useState(0);
  const own = profileKey === "self";
  const person = own ? data : data.profiles[profileKey];
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  if (!person) return null;
  const wins = data.entries
    .filter(
      (x) =>
        x.won &&
        opened.includes(x.won + "-" + x.slot) &&
        (own ? x.mine : x.profileKey === profileKey),
    )
    .sort((a, b) => b.won! - a.won!);
  const { history, proposals, monthUsed } = data.personal;
  return (
    <dialog
      ref={dialog}
      className="profile"
      aria-label={own ? "Mi perfil" : "Perfil de " + person.name}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="profileBody">
        <div className="profileHeader">
          <Avatar name={person.name} src={person.avatar} />
          <div>
            <small>{own ? "Mi perfil" : "Miembro de Añilist"}</small>
            <h2>{person.name}</h2>
          </div>
          <button
            className="exitProfile"
            aria-label="Cerrar perfil"
            onClick={close}
          >
            ×
          </button>
        </div>
        {own && (
          <div className="profileTabs">
            {["Requisitos", "Votos", "Victorias"].map((label, i) => (
              <button
                key={label}
                aria-pressed={i === tab}
                onClick={() => select(i)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="profileContent">
          {own && tab === 0 && (
            <>
              <h3>Mis requisitos</h3>
              <p className="allowance">
                {months[data.m - 1]} · {monthUsed} de 3 enviados <br />
                Añiversario · {proposals.length} de 6 enviados
              </p>
              {!proposals.length && (
                <p>Todavía no enviaste ningún requisito.</p>
              )}
              {proposals.map((x) => {
                const revealed = wins.find((w) => w.id === x.id);
                const status = revealed
                  ? "★ Ganó en " + months[revealed.won! - 1].toLowerCase()
                  : data.p === "Archivo" || data.p === "Resultados"
                    ? "Enviada"
                    : !data.levels.includes(x.d)
                      ? "En pausa"
                      : data.entries.some((e) => e.id === x.id && !e.won)
                        ? "En ronda"
                        : "Enviada";
                return (
                  <div className="profileRow" key={x.id}>
                    <small>
                      {months[x.m - 1]} · {levels[x.d]} · {status}
                    </small>
                    {x.t}
                  </div>
                );
              })}
            </>
          )}
          {own && tab === 1 && (
            <>
              <h3>Insignias de participación</h3>
              <div className="monthBadges">
                {months.map((month, i) => (
                  <span
                    key={month}
                    title={month}
                    className={
                      data.personal.badges.includes(i + 1) ? "earned" : ""
                    }
                  >
                    <b>{data.personal.badges.includes(i + 1) ? "★" : "☆"}</b>
                    {month.slice(0, 3)}
                  </span>
                ))}
              </div>
              <p>
                {data.personal.participationXP
                  ? "¡Seis insignias! Recompensa de 3996 XP."
                  : "Reúne las seis insignias para ganar 3996 XP."}
              </p>
              <h3>Mis votos</h3>
              {!history.some((h) => h.month === data.m) && (
                <p>
                  No hay votos confirmados en {months[data.m - 1].toLowerCase()}
                  .
                </p>
              )}
              {history.map((h) => (
                <div key={h.month} className="profileRow">
                  <small>{months[h.month - 1]} · Votos confirmados</small>
                  <ul>
                    {h.texts.map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          )}
          {(!own || tab === 2) && (
            <>
              <h3>Victorias reveladas</h3>
              {wins.length === 0 && (
                <p>
                  Abre los farolillos en Resultados para descubrir los retos
                  ganadores.
                </p>
              )}
              {wins.map((x) => (
                <div className="profileRow memory" key={x.id}>
                  <Avatar name={x.author!} src={x.avatar} />
                  <div>
                    <small>
                      {months[x.won! - 1]} · {x.author}
                    </small>
                    {x.t}
                    {own && <small>2222 XP</small>}
                  </div>
                </div>
              ))}
            </>
          )}
          {own && (
            <details className="sessions">
              <summary>Sesiones y privacidad</summary>
              <p>
                Solo tú puedes consultar tus envíos y votos desde este perfil.
                Los demás miembros ven tu nombre, avatar y las victorias que
                hayan descubierto.
              </p>
              {data.local ? (
                <p>
                  La prueba local usa un miembro ficticio. Al recargar volverás
                  a entrar.
                </p>
              ) : (
                <p>
                  La sesión se renueva por siete días al entrar. Para volver a
                  iniciar sesión, usa /aniversario en Discord.
                </p>
              )}
              <button disabled={busy} onClick={() => logout(false)}>
                Cerrar sesión aquí
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "¿Cerrar todas tus sesiones e invalidar los enlaces de acceso pendientes?",
                    )
                  )
                    logout(true);
                }}
              >
                Cerrar en todos los dispositivos
              </button>
            </details>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
    </dialog>
  );
}
