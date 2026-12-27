import { useState } from "react";
import type { view } from "./event";
type Data = ReturnType<typeof view>;
type Candidate = Data["duels"]["candidates"][number];
const date = (time: number) =>
  new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(time);
async function portrait(file: File) {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error();
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = 230;
  canvas.height = 345;
  const scale = Math.max(230 / img.width, 345 / img.height),
    w = img.width * scale,
    h = img.height * scale;
  canvas.getContext("2d")!.drawImage(img, (230 - w) / 2, (345 - h) / 2, w, h);
  img.close();
  for (const quality of [0.9, 0.78, 0.62, 0.46, 0.3]) {
    const result = canvas.toDataURL("image/webp", quality);
    if (result.startsWith("data:image/webp;") && result.length <= 43690)
      return result;
  }
  throw Error();
}
function Portrait({ item }: { item: Candidate }) {
  const [failed, fail] = useState("");
  return (
    <figure className="character">
      {failed === item.image ? (
        <div className="noImage">Imagen no disponible</div>
      ) : (
        <img
          width="230"
          height="345"
          loading="lazy"
          referrerPolicy="no-referrer"
          src={item.image}
          alt={item.name}
          onError={() => fail(item.image)}
        />
      )}
      <figcaption>{item.name}</figcaption>
    </figure>
  );
}
type Send = (op: string, values: object) => Promise<boolean | undefined>;
function Editor({
  data,
  send,
  busy,
}: {
  data: Data;
  send: Send;
  busy: boolean;
}) {
  const { candidates, owners } = data.duels;
  const [owner, select] = useState(""),
    [name, setName] = useState(""),
    [image, setImage] = useState(""),
    [processing, process] = useState(false),
    [message, note] = useState("");
  const id = owners.find((o) => o.uid === owner)?.entry;
  function edit(uid: string) {
    const entry = candidates.find(
      (c) => c.id === owners.find((o) => o.uid === uid)?.entry,
    );
    select(uid);
    setName(entry?.name ?? "");
    setImage(entry?.image ?? "");
    note("");
  }
  const preview =
    image.startsWith("data:image/webp;") ||
    /^https:\/\/s\d+\.anilist\.co\/file\/anilistcdn\/character\//.test(image);
  return (
    <section className="panel candidateEditor">
      <h2>Administrar personajes</h2>
      {!owners.length ? (
        <p>
          Cuando se cierre la primera ronda, podrás elegir a una persona
          ganadora.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await send("candidate", { owner, id, name, image })) {
              edit("");
              note("Personaje guardado.");
            }
          }}
        >
          <fieldset disabled={busy || processing}>
            <label>
              Persona ganadora
              <select
                required
                value={owner}
                onChange={(e) => edit(e.target.value)}
              >
                <option value="">Seleccionar ganador</option>
                {owners.map((o) => (
                  <option key={o.uid} value={o.uid}>
                    {o.name} · {o.uid}
                    {o.entry ? " · Editar" : ""}
                  </option>
                ))}
              </select>
            </label>
            {owner && (
              <>
                <label>
                  Nombre del personaje
                  <input
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  Enlace de imagen de AniList
                  <input
                    type="url"
                    placeholder="https://s4.anilist.co/…"
                    value={image.startsWith("data:") ? "" : image}
                    onChange={(e) => {
                      note("");
                      setImage(e.target.value.trim());
                    }}
                  />
                </label>
                <label>
                  O subir una imagen
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      e.target.value = "";
                      process(true);
                      note("");
                      try {
                        setImage(await portrait(f));
                      } catch {
                        setImage("");
                        note("Prueba con un PNG, JPG o WebP de hasta 8 MB.");
                      } finally {
                        process(false);
                      }
                    }}
                  />
                </label>
                <small>El retrato se centra y recorta a 230 × 345 px.</small>
                {preview && <Portrait item={{ id: "preview", image, name }} />}
                <div className="candidateActions">
                  <button
                    className="primary"
                    disabled={!preview || !name.trim()}
                  >
                    {id ? "Guardar cambios" : "Añadir personaje"}
                  </button>
                  {id && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          confirm("¿Quitar este personaje?") &&
                          (await send("removeCandidate", { owner, id }))
                        )
                          edit("");
                      }}
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </>
            )}
          </fieldset>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
export default function Characters({
  data,
  staff,
  busy,
  send,
}: {
  data: Data;
  staff: boolean;
  busy: boolean;
  send: Send;
}) {
  const { candidates, registration, rounds, total, champion, end, reveal } =
    data.duels;
  const candidate = (id: string) => candidates.find((x) => x.id === id)!;
  const current = rounds.at(-1);
  const closed = data.now >= end;
  return (
    <section className="characters">
      <h1>Personajes propuestos</h1>
      <p>
        {closed
          ? data.now < reveal
            ? "La votación terminó. Descubre el resultado el 7 de julio en Añilist."
            : "La votación terminó. Consulta el anuncio del Añiversario en Añilist."
          : "Una candidatura por persona ganadora. Del 1 al 3 de julio elegimos el personaje de la badge por eliminación directa."}
      </p>
      {staff && registration && <Editor data={data} send={send} busy={busy} />}
      {staff && champion && (
        <details className="panel privateBadge">
          <summary>Solo staff · Ver ganador para preparar la badge</summary>
          <Portrait item={candidate(champion)} />
          <p>
            Propuesto por{" "}
            {data.duels.owners.find((o) => o.entry === champion)?.name}.
            Publicación manual en Añilist.
          </p>
        </details>
      )}
      {current && !closed ? (
        <>
          <h2>
            {rounds.length === total
              ? "Final"
              : "Ronda " + rounds.length + " de " + total}
          </h2>
          <p>
            Hasta el {date(current.end)} (Argentina). Confirma un voto por
            duelo. Los empates se resuelven por sorteo.
          </p>
          {current.matches.map((match, i) => (
            <section className="duel" key={match.id}>
              <h3>Duelo {i + 1}</h3>
              <div className="pairing">
                {match.pair.map((id, j) => (
                  <div key={id}>
                    <Portrait item={candidate(id)} />
                    <button
                      className={match.choice === id ? "primary" : ""}
                      disabled={busy || !!match.choice}
                      aria-label={"Votar por " + candidate(id).name}
                      onClick={() => {
                        if (
                          confirm(
                            "¿Votar por " +
                              candidate(id).name +
                              "? No podrás cambiar tu voto en este duelo.",
                          )
                        )
                          send("duelVote", { match: match.id, choice: id });
                      }}
                    >
                      {match.choice === id
                        ? "✓ Tu voto"
                        : match.choice
                          ? "—"
                          : "Votar"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
          {current.bye.length > 0 && (
            <p>
              Pasan directamente a la siguiente ronda por sorteo ·{" "}
              {current.bye.map((id) => candidate(id).name).join(", ")}.
            </p>
          )}
        </>
      ) : (
        <>
          {!candidates.length ? (
            <p>Aún no hay personajes propuestos.</p>
          ) : (
            <div className="characterGrid">
              {candidates.map((item) => (
                <Portrait key={item.id} item={item} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
