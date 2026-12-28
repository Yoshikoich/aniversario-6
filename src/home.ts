export const sections = [
  { key: "calendar", label: "Calendario del Añiversario", rows: 3 },
  { key: "rules", label: "Reglamento", rows: 5 },
  { key: "rewards", label: "Recompensas", rows: 8 },
] as const;

export type HomeTexts = Record<(typeof sections)[number]["key"], string> & {
  revision: number;
};

export const defaultHome: HomeTexts = {
  revision: 0,
  calendar:
    "De enero a junio de 2027, en horario de Argentina.\nEnvíos del 1 al 21 de cada mes.\nVotación del 22 al 28.",
  rules:
    "Solo anime. Hasta tres requisitos al mes y seis en total por persona. La autoría solo se revela si el requisito gana.\nCada mes se eligen seis requisitos. Cada participante puede ganar hasta tres veces en todo el evento. Los empates se resuelven por sorteo.",
  rewards:
    "Por ganar\n• Proponer un personaje para la badge del Añiversario, uno por persona.\n• 2222 XP por requisito ganador, hasta 6666 XP.\n• Participar en el sorteo especial del Añiversario.\n\nPor participar\nUna insignia por cada mes que votes de enero a junio. Las seis juntas valen 3996 XP (666 × 6).",
};
