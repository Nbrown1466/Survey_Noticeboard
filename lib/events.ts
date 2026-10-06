export type EventGenre = "Jazz" | "Clásica" | "Pop" | "CSMV" | "Otros";
export type EventOrigin = "community" | "csmv" | "student";

export type EventItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  genre: EventGenre;
  origin: EventOrigin;
  url?: string;
  sourceLabel: string;
};

export const curatedEvents: EventItem[] = [
  {
    id: "community-jat-jazz-quintet",
    title: "JAT Jazz Quintet",
    description:
      "Originales y arreglos de standards con José Antonio Tello, Leandro Perpiñán, Jaime Serradilla y Will Martz.",
    date: "2026-10-09",
    time: "21:30",
    venue: "Jimmy Glass Jazz Bar",
    city: "València",
    genre: "Jazz",
    origin: "community",
    url: "https://www.jimmyglassjazz.net/programacion-3/",
    sourceLabel: "Programación verificada",
  },
  {
    id: "community-dani-martin",
    title: "Dani Martín · Gira 25 P*t*s Años",
    description:
      "Una celebración de 25 años de canciones, recuerdos y trayectoria sobre el escenario.",
    date: "2026-10-10",
    time: "21:00",
    venue: "Roig Arena",
    city: "València",
    genre: "Pop",
    origin: "community",
    url: "https://www.elcorteingles.es/entradas/conciertos/entradas-dani-martin-gira-25-p-t-s-anos-valencia/",
    sourceLabel: "Programación verificada",
  },
  {
    id: "community-jim-snidero",
    title: "Jim Snidero Quartet",
    description:
      "Jazz acústico y contemporáneo dentro del XV Festival Internacional de Jazz Contemporáneo.",
    date: "2026-10-14",
    time: "20:30",
    venue: "Jimmy Glass Jazz Bar",
    city: "València",
    genre: "Jazz",
    origin: "community",
    url: "https://www.jimmyglassjazz.net/programacion-3/",
    sourceLabel: "Programación verificada",
  },
  {
    id: "community-strauss-wagner",
    title: "Strauss, Wagner y Lachenmann",
    description:
      "La Orquestra de València, Alexander Liebreich y el percusionista Alexej Gerassimez.",
    date: "2026-10-17",
    time: "19:00",
    venue: "Palau de la Música · Sala Iturbi",
    city: "València",
    genre: "Clásica",
    origin: "community",
    url: "https://palauvalencia.com/event/?id=2630&mod=1789458941",
    sourceLabel: "Programación verificada",
  },
  {
    id: "csmv-recital-piano",
    title: "Recital de piano: Músicos italianos",
    description:
      "Recital de Paola Chiarion dentro de la programación académica del conservatorio.",
    date: "2026-10-19",
    time: "19:00",
    venue: "CSMV · Auditorio",
    city: "València",
    genre: "CSMV",
    origin: "csmv",
    url: "https://www.csmvalencia.es/agenda/",
    sourceLabel: "Agenda CSMV",
  },
  {
    id: "community-mahler-third",
    title: "Tercera Sinfonía de Mahler",
    description:
      "Catriona Morison, Coral Juan Bautista Comes, Orfeó Universitari y la Sinfónica de Düsseldorf.",
    date: "2026-10-20",
    time: "19:30",
    venue: "Palau de la Música · Sala Iturbi",
    city: "València",
    genre: "Clásica",
    origin: "community",
    url: "https://palauvalencia.com/event/?id=2639&mod=1790159658",
    sourceLabel: "Programación verificada",
  },
  {
    id: "csmv-masterclass-venetian",
    title: "Masterclass: Venetian and Polesan musicians",
    description:
      "Sesión formativa con la pianista Paola Chiarion para el alumnado del centro.",
    date: "2026-10-20",
    time: "16:30",
    venue: "CSMV · Aula 306",
    city: "València",
    genre: "CSMV",
    origin: "csmv",
    url: "https://www.csmvalencia.es/agenda/",
    sourceLabel: "Agenda CSMV",
  },
  {
    id: "community-jesse-joy",
    title: "Jesse & Joy · El Despecho Tour",
    description:
      "El dúo mexicano presenta sus grandes clásicos y nuevas canciones en su gira europea.",
    date: "2026-11-15",
    time: "20:00",
    venue: "Auditorio Roig Arena",
    city: "València",
    genre: "Pop",
    origin: "community",
    url: "https://www.notikumi.com/2026/11/15/jesse-and-joy?lang=en",
    sourceLabel: "Programación verificada",
  },
];

export const genreOptions: EventGenre[] = [
  "Jazz",
  "Clásica",
  "Pop",
  "CSMV",
  "Otros",
];
