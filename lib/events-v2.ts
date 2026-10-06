export const tagOptions = [
  "Jazz",
  "Clásica",
  "Pop",
  "Rock",
  "Electrónica",
  "Experimental",
  "Jam",
  "Recital",
  "Ensemble",
  "Gratis",
] as const;

export type EventTag = (typeof tagOptions)[number];
export type EventOrigin = "community" | "student";

export type EventItem = {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  genre: string;
  tags: EventTag[];
  origin: EventOrigin;
  url?: string;
  sourceLabel: string;
  thumbnailUrl: string;
};

export const thumbnailPresets = [
  { id: "thumb-01", src: "/thumbnails/thumb-01.png", alt: "Guitarra eléctrica y cable" },
  { id: "thumb-02", src: "/thumbnails/thumb-02.png", alt: "Saxofón bajo luz de club" },
  { id: "thumb-03", src: "/thumbnails/thumb-03.png", alt: "Instrumentos de cuerda y arco" },
  { id: "thumb-04", src: "/thumbnails/thumb-04.png", alt: "Batería vista desde arriba" },
  { id: "thumb-05", src: "/thumbnails/thumb-05.png", alt: "Micrófono y luces de escenario" },
  { id: "thumb-06", src: "/thumbnails/thumb-06.png", alt: "Teclas de piano en movimiento" },
  { id: "thumb-07", src: "/thumbnails/thumb-07.png", alt: "Sintetizador modular y cables" },
  { id: "thumb-08", src: "/thumbnails/thumb-08.png", alt: "Instrumentos de viento metal" },
  { id: "thumb-09", src: "/thumbnails/thumb-09.png", alt: "Guitarra acústica en un escenario pequeño" },
  { id: "thumb-10", src: "/thumbnails/thumb-10.png", alt: "Collage abstracto de ondas sonoras" },
] as const;

export type ThumbnailPresetId = (typeof thumbnailPresets)[number]["id"];

export function presetThumbnailUrl(value: string) {
  return thumbnailPresets.find((preset) => preset.id === value)?.src ?? thumbnailPresets[0].src;
}

export const cityListings: EventItem[] = [
  {
    id: "city-jat-jazz-quintet",
    title: "JAT Jazz Quintet",
    description: "Originales y arreglos de standards en una noche de jazz contemporáneo.",
    date: "2026-10-09",
    time: "21:30",
    venue: "Jimmy Glass Jazz Bar",
    city: "València",
    genre: "Jazz",
    tags: ["Jazz", "Ensemble"],
    origin: "community",
    url: "https://www.jimmyglassjazz.net/programacion-3/",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-02.png",
  },
  {
    id: "city-dani-martin",
    title: "Dani Martín · Gira 25 P*t*s Años",
    description: "Una celebración de 25 años de canciones y directo sobre el escenario.",
    date: "2026-10-10",
    time: "21:00",
    venue: "Roig Arena",
    city: "València",
    genre: "Pop",
    tags: ["Pop"],
    origin: "community",
    url: "https://www.elcorteingles.es/entradas/conciertos/entradas-dani-martin-gira-25-p-t-s-anos-valencia/",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-05.png",
  },
  {
    id: "city-jim-snidero",
    title: "Jim Snidero Quartet",
    description: "Jazz acústico dentro del XV Festival Internacional de Jazz Contemporáneo.",
    date: "2026-10-14",
    time: "20:30",
    venue: "Jimmy Glass Jazz Bar",
    city: "València",
    genre: "Jazz",
    tags: ["Jazz", "Ensemble"],
    origin: "community",
    url: "https://www.jimmyglassjazz.net/programacion-3/",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-08.png",
  },
  {
    id: "city-strauss-wagner",
    title: "Strauss, Wagner y Lachenmann",
    description: "La Orquestra de València, Alexander Liebreich y Alexej Gerassimez.",
    date: "2026-10-17",
    time: "19:00",
    venue: "Palau de la Música · Sala Iturbi",
    city: "València",
    genre: "Clásica",
    tags: ["Clásica", "Ensemble"],
    origin: "community",
    url: "https://palauvalencia.com/event/?id=2630&mod=1789458941",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-03.png",
  },
  {
    id: "city-mahler-third",
    title: "Tercera Sinfonía de Mahler",
    description: "Catriona Morison, coros universitarios y la Sinfónica de Düsseldorf.",
    date: "2026-10-20",
    time: "19:30",
    venue: "Palau de la Música · Sala Iturbi",
    city: "València",
    genre: "Clásica",
    tags: ["Clásica", "Ensemble"],
    origin: "community",
    url: "https://palauvalencia.com/event/?id=2639&mod=1790159658",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-06.png",
  },
  {
    id: "city-jesse-joy",
    title: "Jesse & Joy · El Despecho Tour",
    description: "El dúo mexicano presenta sus grandes clásicos y nuevas canciones.",
    date: "2026-11-15",
    time: "20:00",
    venue: "Auditorio Roig Arena",
    city: "València",
    genre: "Pop",
    tags: ["Pop"],
    origin: "community",
    url: "https://www.notikumi.com/2026/11/15/jesse-and-joy?lang=en",
    sourceLabel: "Radar local",
    thumbnailUrl: "/thumbnails/thumb-10.png",
  },
];
