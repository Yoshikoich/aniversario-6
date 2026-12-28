import { sections, type HomeTexts } from "./home";

export function HomeDetails({ texts }: { texts: HomeTexts }) {
  return (
    <>
      {sections.map(({ key, label }) => (
        <details key={key}>
          <summary>{label}</summary>
          <div className="homeCopy">
            {texts[key].split("\n").map((line, i) => (
              <div
                key={i}
                className={
                  key === "rewards" &&
                  /^(Por ganar|Por participar):?$/i.test(line.trim())
                    ? "rewardHeading"
                    : undefined
                }
              >
                {line ? (
                  line
                    .split(/(\b\d+ XP\b)/gi)
                    .map((piece, j) =>
                      j % 2 ? <strong key={j}>{piece}</strong> : piece,
                    )
                ) : (
                  <br />
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </>
  );
}

export function HomeEditor({ texts }: { texts: HomeTexts }) {
  return (
    <>
      <h2>Textos de Inicio</h2>
      <p>
        Solo cambia el texto. Las fechas y las reglas del evento se mantienen.
      </p>
      {sections.map(({ key, label, rows }) => (
        <label key={key}>
          {label}
          <textarea
            name={key}
            defaultValue={texts[key]}
            rows={rows}
            required
            maxLength={5000}
          />
        </label>
      ))}
    </>
  );
}
