import { useState } from "react";
import type { view } from "./event";
type Data = ReturnType<typeof view> & {
  trial?: boolean;
  steps?: { at: number; title: string }[];
};
const format = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
  hourCycle: "h23",
});
export default function AdminPanel({
  data,
  busy,
  show,
  send,
}: {
  data: Data;
  busy: boolean;
  show: (mode: string) => void;
  send: (op: string, fields?: object) => Promise<boolean | undefined>;
}) {
  const [chosen, setChosen] = useState(0);
  const [confirming, confirmStep] = useState(false);
  const [resetText, setReset] = useState("");
  const steps = data.steps ?? [];
  const next = steps.find((x) => x.at === chosen) ?? steps[0];
  const archive = data.p === "Archivo";
  const phase =
    data.now < data.duels.start
      ? data.p
      : data.now >= data.duels.end
        ? "Duelos cerrados"
        : "Duelos de julio";
  return (
    <section className="controlRoom" aria-label="Panel de administración">
      <div className="panelTitle">
        <h1>Administración</h1>
        <span>{data.trial ? "Prueba compartida" : "Evento"}</span>
      </div>
      <div className="adminGrid">
        <section className="phaseCard">
          <h2>{data.trial ? "Calendario de prueba" : "Ronda actual"}</h2>
          <div className="phaseNow">
            <span>Fase actual</span>
            <strong>{phase}</strong>
            <small>{format.format(data.now)} · Argentina</small>
          </div>
          {data.trial ? (
            <>
              {next ? (
                <>
                  <label htmlFor="step">Avanzar hasta</label>
                  <select
                    id="step"
                    value={next.at}
                    disabled={busy || confirming}
                    onChange={(e) => setChosen(+e.target.value)}
                  >
                    {steps.map((s) => (
                      <option value={s.at} key={s.at}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  {confirming ? (
                    <div
                      className="advanceCheck"
                      role="group"
                      aria-label="Confirmación"
                    >
                      <p>
                        ¿Avanzar al {format.format(next.at)} para todo el
                        equipo? Se cerrarán las fases anteriores. Para volver
                        atrás tendrás que reiniciar el ensayo.
                      </p>
                      <button
                        disabled={busy}
                        onClick={() => confirmStep(false)}
                      >
                        Cancelar
                      </button>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={async () => {
                          if (await send("simulate", { at: next.at })) {
                            setChosen(0);
                            confirmStep(false);
                          }
                        }}
                      >
                        Confirmar avance
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        className="primary movePhase"
                        disabled={busy}
                        onClick={() => confirmStep(true)}
                      >
                        Avanzar prueba →
                      </button>
                      <p>
                        El reloj está pausado. Al avanzar, pide al equipo que
                        pulse Actualizar.
                      </p>
                    </>
                  )}
                </>
              ) : (
                <p>
                  El ensayo llegó al 7 de julio. Puedes consultar el ganador en
                  Personajes.
                </p>
              )}
            </>
          ) : (
            <p>
              Las fases cambian automáticamente según el horario de Argentina.
            </p>
          )}
        </section>
        <section className="adminTools">
          <h2>Gestión del evento</h2>
          {!archive && (
            <button
              onClick={() => show("settings")}
              disabled={!data.rounds.some((r) => r.editable)}
            >
              <strong>Dificultades por mes</strong>
              <small>Elige los niveles habilitados en cada ronda.</small>
            </button>
          )}
          {!archive && data.p !== "Resultados" && (
            <a href="#admin-requisitos">
              <strong>Moderar requisitos</strong>
              <small>
                Consulta autores y revisa los requisitos de la ronda.
              </small>
            </a>
          )}
          <a href="#admin-personajes">
            <strong>Personajes</strong>
            <small>
              {data.duels.registration
                ? "Carga o corrige el personaje de cada ganador."
                : data.duels.champion
                  ? "Consulta el ganador privado de la badge."
                  : "Revisa los duelos de julio."}
            </small>
          </a>
          {!data.trial && (
            <button onClick={() => show("users")}>
              <strong>Miembros</strong>
              <small>Gestiona los accesos al evento.</small>
            </button>
          )}
        </section>
      </div>
      {(!archive || data.trial) && (
        <details
          className="critical"
          onToggle={(e) => {
            if (!e.currentTarget.open) setReset("");
          }}
        >
          <summary>
            {archive
              ? "Reiniciar ensayo"
              : data.trial
                ? "Cierre anticipado y reinicio"
                : "Cierre anticipado"}
          </summary>
          {!archive && (
            <div>
              <h3>Finalizar las rondas de requisitos</h3>
              <p>
                El staff deberá completar los {36 - data.winnerTotal} retos que
                faltan. Se cancelarán las votaciones mensuales restantes.
              </p>
              <button disabled={busy} onClick={() => show("close")}>
                Revisar cierre anticipado
              </button>
            </div>
          )}
          {data.trial && (
            <div>
              <h3>Reiniciar ensayo</h3>
              <p>
                Vuelve a enero y borra los envíos, votos, insignias y personajes
                de prueba de todo el equipo. Las cuentas se conservan.
              </p>
              <label>
                Escribe REINICIAR para confirmar
                <input
                  autoComplete="off"
                  value={resetText}
                  onChange={(e) => setReset(e.target.value)}
                />
              </label>
              <button
                disabled={busy || resetText !== "REINICIAR"}
                onClick={async () => {
                  if (await send("reset")) {
                    setReset("");
                    setChosen(0);
                    confirmStep(false);
                  }
                }}
              >
                Reiniciar ensayo
              </button>
            </div>
          )}
        </details>
      )}
    </section>
  );
}
