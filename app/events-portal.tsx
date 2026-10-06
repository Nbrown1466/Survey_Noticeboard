"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { currentValenciaDate } from "@/lib/date";
import {
  tagOptions,
  thumbnailPresets,
  type EventItem,
  type EventTag,
  type ThumbnailPresetId,
} from "@/lib/events-v2";

type OriginFilter = "all" | "student" | "community";
type TagFilter = "Todos" | EventTag;
type ThumbnailChoice = ThumbnailPresetId | "custom";

type BrowserModelContext = {
  registerTool: (
    tool: {
      name: string;
      title: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: { readOnlyHint?: boolean; untrustedContentHint?: boolean };
      execute: (input: unknown) => unknown | Promise<unknown>;
    },
    options?: { signal?: AbortSignal },
  ) => void | Promise<void>;
};

type ModelContextDocument = Document & { modelContext?: BrowserModelContext };

const monthNames = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const styleOptions = ["Jazz", "Clásica", "Pop", "Rock", "Electrónica", "Experimental", "Folk", "Otro"];
const cardAccents = ["#4f6dff", "#ff5b72", "#b9f227", "#f5bd24", "#9a69ff", "#38d9c4"];

function fold(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

function compareEvents(a: EventItem, b: EventItem) {
  return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) || a.id.localeCompare(b.id);
}

async function postJsonSubmission(payload: Record<string, unknown>) {
  const response = await fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...payload, thumbnailMode: "preset" }),
  });
  const result = (await response.json()) as { error?: string; submission?: { id: number } };
  if (!response.ok) throw new Error(result.error ?? "No se ha podido enviar la propuesta.");
  return result.submission;
}

export function EventsPortal({ initialEvents }: { initialEvents: EventItem[] }) {
  const [studentEvents, setStudentEvents] = useState<EventItem[]>([]);
  const [boardLoading, setBoardLoading] = useState(true);
  const [boardUnavailable, setBoardUnavailable] = useState(false);
  const [origin, setOrigin] = useState<OriginFilter>("all");
  const [activeTag, setActiveTag] = useState<TagFilter>("Todos");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formStyle, setFormStyle] = useState("Jazz");
  const [formTags, setFormTags] = useState<EventTag[]>([]);
  const [thumbnailChoice, setThumbnailChoice] = useState<ThumbnailChoice>("thumb-01");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const today = useMemo(() => currentValenciaDate(), []);

  useEffect(() => {
    let active = true;
    fetch("/api/events", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { events?: EventItem[]; unavailable?: boolean };
        if (!response.ok || result.unavailable) throw new Error("board unavailable");
        if (active && Array.isArray(result.events)) setStudentEvents(result.events);
      })
      .catch(() => {
        if (active) setBoardUnavailable(true);
      })
      .finally(() => {
        if (active) setBoardLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  const allEvents = useMemo(
    () => [...initialEvents, ...studentEvents].filter((event) => event.date >= today).sort(compareEvents),
    [initialEvents, studentEvents, today],
  );

  const visibleEvents = useMemo(() => {
    const foldedQuery = fold(query.trim());
    return allEvents.filter((event) => {
      if (origin !== "all" && event.origin !== origin) return false;
      if (activeTag !== "Todos" && event.genre !== activeTag && !event.tags.includes(activeTag)) return false;
      if (!foldedQuery) return true;
      return fold([
        event.title,
        event.description,
        event.venue,
        event.city,
        event.genre,
        ...event.tags,
      ].join(" ")).includes(foldedQuery);
    });
  }, [activeTag, allEvents, origin, query]);

  useEffect(() => {
    const context = (document as ModelContextDocument).modelContext;
    if (!context?.registerTool) return;

    const lifecycle = new AbortController();
    const register = async () => {
      await context.registerTool(
        {
          name: "list_upcoming_student_gigs",
          title: "Consultar próximos bolos",
          description: "Devuelve los próximos bolos del Gig Board en orden cronológico, sin recomendaciones algorítmicas.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          annotations: { readOnlyHint: true, untrustedContentHint: true },
          execute: () => ({
            count: allEvents.length,
            ordering: "date_ascending",
            events: allEvents.map(({ id, title, date, time, venue, genre, tags, origin }) => ({
              id, title, date, time, venue, genre, tags, origin,
            })),
          }),
        },
        { signal: lifecycle.signal },
      );

      await context.registerTool(
        {
          name: "submit_student_gig_for_review",
          title: "Proponer un bolo",
          description: "Envía un bolo o actuación estudiantil a revisión. No se publica automáticamente.",
          inputSchema: {
            type: "object",
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              date: { type: "string", format: "date" },
              time: { type: "string", pattern: "^\\d{2}:\\d{2}$" },
              venue: { type: "string" },
              city: { type: "string" },
              genre: { type: "string" },
              tags: { type: "array", items: { type: "string", enum: tagOptions }, maxItems: 5 },
              thumbnailPreset: { type: "string", enum: thumbnailPresets.map((item) => item.id) },
              url: { type: "string" },
              submitterName: { type: "string" },
              submitterEmail: { type: "string", format: "email" },
            },
            required: ["title", "description", "date", "time", "venue", "city", "genre", "submitterName", "submitterEmail"],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: false, untrustedContentHint: false },
          execute: async (input) => {
            const submission = await postJsonSubmission({
              ...(input as Record<string, unknown>),
              tags: (input as { tags?: EventTag[] }).tags ?? [],
              thumbnailPreset: (input as { thumbnailPreset?: ThumbnailPresetId }).thumbnailPreset ?? "thumb-01",
            });
            setSubmitted(true);
            setDialogOpen(true);
            return { id: submission?.id, status: "pending", published: false };
          },
        },
        { signal: lifecycle.signal },
      );
    };

    void register().catch(() => undefined);
    return () => lifecycle.abort();
  }, [allEvents]);

  function toggleFormTag(tag: EventTag, checked: boolean) {
    setFormTags((current) => {
      if (!checked) return current.filter((item) => item !== tag);
      if (current.includes(tag) || current.length >= 5) return current;
      return [...current, tag];
    });
  }

  function handleThumbnailFile(file: File | undefined) {
    setThumbnailChoice("custom");
    setThumbnailPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("genre", formStyle);
    data.set("tags", JSON.stringify(formTags));
    data.set("thumbnailMode", thumbnailChoice === "custom" ? "custom" : "preset");
    data.set("thumbnailPreset", thumbnailChoice === "custom" ? "thumb-01" : thumbnailChoice);

    try {
      const response = await fetch("/api/events", { method: "POST", body: data });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se ha podido enviar la propuesta.");
      form.reset();
      setFormStyle("Jazz");
      setFormTags([]);
      setThumbnailChoice("thumb-01");
      setThumbnailPreview(null);
      setSubmitted(true);
      toast.success("Bolo enviado a revisión");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se ha podido enviar la propuesta.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetFilters() {
    setOrigin("all");
    setActiveTag("Todos");
    setQuery("");
  }

  function changeDialog(open: boolean) {
    setDialogOpen(open);
    if (!open) window.setTimeout(() => setSubmitted(false), 150);
  }

  const nextEvent = visibleEvents[0];
  const remainingEvents = visibleEvents.slice(1);

  return (
    <Dialog open={dialogOpen} onOpenChange={changeDialog}>
      <div className="min-h-screen bg-[#fff8e8] text-[#0a0a0a]">
        <SiteHeader />

        <section className="board-grid border-b-2 border-black">
          <div className="mx-auto grid max-w-[1240px] gap-7 px-4 py-8 sm:px-7 lg:grid-cols-[1fr_360px] lg:items-center lg:px-10 lg:py-10">
            <div>
              <p className="mb-4 inline-flex -rotate-1 items-center gap-2 border-2 border-black bg-[#b9f227] px-3 py-1.5 text-xs font-black uppercase tracking-[0.12em] poster-shadow-sm">
                <Sparkles aria-hidden="true" className="size-4" /> De estudiantes para estudiantes
              </p>
              <h1 className="max-w-4xl text-[clamp(2.35rem,6vw,5.2rem)] font-black uppercase leading-[0.88] tracking-[-0.065em]">
                Tu próximo escenario está <span className="text-[#4f6dff]">fuera del aula.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base font-medium leading-7 sm:text-lg">
                Bolos, jams, recitales y proyectos del alumnado por toda València. Publica el tuyo y encuentra qué suena después.
              </p>
            </div>

            <div id="proponer" className="poster-shadow border-2 border-black bg-[#f5bd24] p-6 lg:rotate-1">
              <p className="text-xs font-black uppercase tracking-[0.14em]">¿Tienes fecha?</p>
              <h2 className="mt-2 text-3xl font-black uppercase leading-[0.95] tracking-[-0.045em]">Pega tu cartel en el board.</h2>
              <p className="mt-4 text-sm font-semibold leading-6">Tú lo envías. El equipo de revisión comprueba que todo esté bien antes de publicarlo.</p>
              <DialogTrigger asChild>
                <Button className="mt-5 min-h-12 w-full border-2 border-black bg-black text-sm font-black uppercase tracking-[0.06em] text-white hover:bg-[#4f6dff]">
                  <Plus aria-hidden="true" /> Publicar un bolo
                </Button>
              </DialogTrigger>
            </div>
          </div>
        </section>

        <main id="gig-board" className="mx-auto max-w-[1240px] px-4 py-9 sm:px-7 lg:px-10 lg:py-12">
          <div className="grid gap-6 border-b-2 border-black pb-7 lg:grid-cols-[1fr_minmax(320px,520px)] lg:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#7c4d00]">Ordenado por fecha · sin algoritmo</p>
              <h2 className="mt-1 text-4xl font-black uppercase tracking-[-0.055em] sm:text-6xl">Gig Board</h2>
            </div>
            <div className="relative">
              <Label className="sr-only" htmlFor="event-search">Buscar bolos</Label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2" />
              <Input
                id="event-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Busca artista, sala, ciudad o etiqueta…"
                className="h-13 border-2 border-black bg-white pl-12 text-base font-semibold shadow-none focus-visible:ring-[#4f6dff]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-5">
            <Tabs value={origin} onValueChange={(value) => setOrigin(value as OriginFilter)}>
              <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0" aria-label="Filtrar por procedencia">
                <TabsTrigger className="min-h-11 shrink-0 border-2 border-black px-4 font-black uppercase data-[state=active]:bg-black data-[state=active]:text-white" value="all">Todo</TabsTrigger>
                <TabsTrigger className="min-h-11 shrink-0 border-2 border-black px-4 font-black uppercase data-[state=active]:bg-[#4f6dff] data-[state=active]:text-white" value="student">Bolos de estudiantes</TabsTrigger>
                <TabsTrigger className="min-h-11 shrink-0 border-2 border-black px-4 font-black uppercase data-[state=active]:bg-[#f5bd24] data-[state=active]:text-black" value="community">Radar local</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap gap-2" aria-label="Filtrar por etiqueta">
              {(["Todos", ...tagOptions] as TagFilter[]).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={activeTag === tag}
                  onClick={() => setActiveTag(tag)}
                  className={`min-h-9 border-2 border-black px-3 text-xs font-black uppercase tracking-[0.04em] transition-transform hover:-translate-y-0.5 ${
                    activeTag === tag ? "bg-[#ff5b72] text-black poster-shadow-sm" : "bg-white"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {boardUnavailable ? (
            <div className="mt-7 border-2 border-black bg-[#f5bd24] px-5 py-4 text-sm font-semibold">
              Los bolos enviados están descansando un momento. Mientras tanto puedes explorar el Radar local.
            </div>
          ) : null}

          {boardLoading ? (
            <div className="mt-8 grid min-h-80 place-items-center border-2 border-black bg-white" role="status">
              <span className="inline-flex items-center gap-3 font-bold"><Loader2 aria-hidden="true" className="animate-spin" /> Montando el board…</span>
            </div>
          ) : nextEvent ? (
            <>
              <NextGig event={nextEvent} />
              {remainingEvents.length ? (
                <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {remainingEvents.map((event, index) => (
                    <GigCard key={event.id} event={event} accent={cardAccents[index % cardAccents.length]} />
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <div className="mt-9 border-2 border-black bg-white p-8 text-center poster-shadow">
              <h3 className="text-2xl font-black uppercase">Nada por aquí… todavía</h3>
              <p className="mt-2 text-black/65">Prueba otra búsqueda o limpia los filtros.</p>
              <Button variant="outline" className="mt-5 border-2 border-black bg-[#b9f227] font-black" onClick={resetFilters}>
                <RotateCcw aria-hidden="true" /> Limpiar filtros
              </Button>
            </div>
          )}

          <section className="mt-14 grid border-2 border-black bg-[#4f6dff] text-white poster-shadow lg:grid-cols-[1fr_auto]">
            <div className="p-7 sm:p-9">
              <p className="text-xs font-black uppercase tracking-[0.15em] text-[#b9f227]">Tu proyecto también cuenta</p>
              <h2 className="mt-2 max-w-2xl text-3xl font-black uppercase leading-[0.95] tracking-[-0.045em] sm:text-4xl">
                Del ensayo al escenario. Cuéntaselo a todo el mundo.
              </h2>
              <p className="mt-4 max-w-2xl text-white/80">Añade los datos, elige uno de 10 carteles o sube el tuyo. Cada propuesta se revisa antes de salir.</p>
            </div>
            <DialogTrigger asChild>
              <Button className="h-auto min-h-24 border-0 border-t-2 border-black bg-[#f5bd24] px-8 text-base font-black uppercase text-black hover:bg-[#b9f227] lg:min-h-full lg:min-w-64 lg:border-l-2 lg:border-t-0">
                <ImagePlus aria-hidden="true" /> Subir mi bolo
              </Button>
            </DialogTrigger>
          </section>
        </main>

        <footer className="mt-10 border-t-2 border-black bg-black text-white">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-4 py-8 sm:px-7 md:flex-row md:items-center md:justify-between lg:px-10">
            <div>
              <p className="text-lg font-black uppercase tracking-[-0.03em]">Gig Board València</p>
              <p className="mt-1 text-sm text-white/55">Carteles, fechas y ruido. De estudiantes para estudiantes.</p>
            </div>
            <a className="text-xs font-bold uppercase tracking-[0.08em] text-white/45 hover:text-[#f5bd24]" href="/revision">Acceso de revisión</a>
          </div>
        </footer>
      </div>

      <DialogContent className="max-h-[94vh] overflow-y-auto border-2 border-black p-0 sm:max-w-4xl">
        {submitted ? (
          <div className="board-grid p-8 text-center sm:p-12">
            <CheckCircle2 aria-hidden="true" className="mx-auto size-16 text-[#4f6dff]" />
            <DialogHeader className="mt-6 text-center sm:text-center">
              <DialogTitle className="text-3xl font-black uppercase tracking-[-0.045em]">¡Ya está en la cola!</DialogTitle>
              <DialogDescription className="mx-auto mt-2 max-w-lg text-base leading-7 text-black/65">
                Revisaremos que la información y el cartel sean apropiados. Cuando se apruebe, aparecerá en el Gig Board por orden de fecha.
              </DialogDescription>
            </DialogHeader>
            <DialogClose asChild>
              <Button className="mt-7 h-12 border-2 border-black bg-black px-7 font-black uppercase text-white">Volver al board</Button>
            </DialogClose>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="bg-black px-6 py-6 text-white sm:px-8">
              <DialogHeader>
                <p className="text-xs font-black uppercase tracking-[0.15em] text-[#f5bd24]">Pega tu cartel</p>
                <DialogTitle className="text-2xl font-black uppercase tracking-[-0.04em] sm:text-4xl">Publica un bolo</DialogTitle>
                <DialogDescription className="text-white/65">Actuaciones del alumnado fuera del aula. Todo se revisa antes de publicar.</DialogDescription>
              </DialogHeader>
            </div>

            <div className="grid gap-5 bg-white p-6 sm:grid-cols-2 sm:p-8">
              <Field className="sm:col-span-2" label="Nombre del bolo" htmlFor="title">
                <Input id="title" name="title" required minLength={3} maxLength={120} placeholder="Ej. Jam de trompetas y sintes" className="border-2 border-black" />
              </Field>
              <Field label="Fecha" htmlFor="date"><Input id="date" name="date" type="date" min={today} required className="border-2 border-black" /></Field>
              <Field label="Hora" htmlFor="time"><Input id="time" name="time" type="time" required className="border-2 border-black" /></Field>
              <Field label="Sala o espacio" htmlFor="venue"><Input id="venue" name="venue" required maxLength={120} placeholder="Sala, bar, plaza…" className="border-2 border-black" /></Field>
              <Field label="Ciudad" htmlFor="city"><Input id="city" name="city" required defaultValue="València" maxLength={80} className="border-2 border-black" /></Field>

              <div className="grid content-start gap-2">
                <Label htmlFor="genre" className="font-bold">Estilo principal</Label>
                <Select value={formStyle} onValueChange={setFormStyle}>
                  <SelectTrigger id="genre" className="h-10 w-full border-2 border-black"><SelectValue /></SelectTrigger>
                  <SelectContent className="border-2 border-black">
                    {styleOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Field label="Enlace (opcional)" htmlFor="url"><Input id="url" name="url" type="url" maxLength={500} placeholder="https://entradas…" className="border-2 border-black" /></Field>

              <fieldset className="sm:col-span-2">
                <legend className="font-bold">Etiquetas <span className="font-normal text-black/50">· hasta 5</span></legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tagOptions.map((tag) => {
                    const checked = formTags.includes(tag);
                    const disabled = !checked && formTags.length >= 5;
                    return (
                      <label key={tag} className={`inline-flex min-h-10 cursor-pointer items-center gap-2 border-2 border-black px-3 text-sm font-bold ${checked ? "bg-[#ff5b72]" : "bg-white"} ${disabled ? "cursor-not-allowed opacity-45" : ""}`}>
                        <Checkbox checked={checked} disabled={disabled} onCheckedChange={(value) => toggleFormTag(tag, value === true)} className="border-black" />
                        {tag}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <Field className="sm:col-span-2" label="Descripción" htmlFor="description">
                <Textarea id="description" name="description" required minLength={10} maxLength={800} className="min-h-28 border-2 border-black" placeholder="Quién toca, qué vas a escuchar y cualquier información útil." />
              </Field>

              <fieldset className="sm:col-span-2">
                <legend className="font-bold">Cartel del bolo</legend>
                <p className="mt-1 text-sm text-black/55">Elige uno de los 10 carteles o sube una imagen propia.</p>
                <RadioGroup value={thumbnailChoice} onValueChange={(value) => setThumbnailChoice(value as ThumbnailChoice)} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                  {thumbnailPresets.map((preset, index) => (
                    <label key={preset.id} className={`relative cursor-pointer border-2 border-black bg-white p-1 transition-transform hover:-translate-y-1 ${thumbnailChoice === preset.id ? "poster-shadow-sm" : ""}`}>
                      <RadioGroupItem value={preset.id} aria-label={`Cartel ${index + 1}: ${preset.alt}`} className="absolute right-2 top-2 z-10 size-5 border-2 border-black bg-white" />
                      <img src={preset.src} alt={preset.alt} className="aspect-square w-full object-cover" />
                      <span className="block px-1 py-1.5 text-xs font-black uppercase">Opción {String(index + 1).padStart(2, "0")}</span>
                    </label>
                  ))}
                  <label className={`relative col-span-2 cursor-pointer border-2 border-black bg-[#b9f227] p-3 sm:col-span-2 ${thumbnailChoice === "custom" ? "poster-shadow-sm" : ""}`}>
                    <RadioGroupItem value="custom" aria-label="Subir un cartel propio" className="absolute right-3 top-3 size-5 border-2 border-black bg-white" />
                    <div className="flex min-h-36 items-center gap-4">
                      {thumbnailPreview ? (
                        <img src={thumbnailPreview} alt="Vista previa de tu cartel" className="aspect-square h-28 border-2 border-black object-cover" />
                      ) : (
                        <div className="grid aspect-square h-28 place-items-center border-2 border-dashed border-black bg-white"><ImagePlus aria-hidden="true" className="size-8" /></div>
                      )}
                      <div>
                        <span className="block text-base font-black uppercase">Sube tu cartel</span>
                        <span className="mt-1 block text-xs font-semibold leading-5">JPG, PNG o WebP<br />Máximo 5 MB</span>
                      </div>
                    </div>
                    <Input
                      name="thumbnailFile"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required={thumbnailChoice === "custom"}
                      onChange={(event) => handleThumbnailFile(event.target.files?.[0])}
                      className="mt-3 border-2 border-black bg-white file:font-bold"
                    />
                  </label>
                </RadioGroup>
              </fieldset>

              <Field label="Tu nombre" htmlFor="submitterName"><Input id="submitterName" name="submitterName" required maxLength={100} className="border-2 border-black" /></Field>
              <Field label="Tu correo" htmlFor="submitterEmail"><Input id="submitterEmail" name="submitterEmail" type="email" required maxLength={160} className="border-2 border-black" /></Field>
            </div>

            <DialogFooter className="border-t-2 border-black bg-[#fff8e8] px-6 py-5 sm:px-8">
              <DialogClose asChild><Button type="button" variant="outline" className="border-2 border-black" disabled={submitting}>Cancelar</Button></DialogClose>
              <Button type="submit" disabled={submitting} className="border-2 border-black bg-black text-white hover:bg-[#4f6dff]">
                {submitting ? <Loader2 aria-hidden="true" className="animate-spin" /> : <ShieldCheck aria-hidden="true" />}
                {submitting ? "Enviando…" : "Enviar a revisión"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NextGig({ event }: { event: EventItem }) {
  const date = new Date(`${event.date}T12:00:00`);
  return (
    <article className="mt-9 grid overflow-hidden border-2 border-black bg-[#f5bd24] poster-shadow lg:grid-cols-[minmax(280px,0.75fr)_1fr]">
      <div className="relative min-h-72 border-b-2 border-black lg:border-b-0 lg:border-r-2">
        <img src={event.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute left-4 top-4 -rotate-2 border-2 border-black bg-[#b9f227] px-3 py-2 text-xs font-black uppercase tracking-[0.1em] poster-shadow-sm">El próximo</span>
      </div>
      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="border-2 border-black bg-white px-4 py-3 text-center poster-shadow-sm">
            <span className="block text-4xl font-black leading-none">{String(date.getDate()).padStart(2, "0")}</span>
            <span className="mt-1 block text-xs font-black tracking-[0.15em]">{monthNames[date.getMonth()]}</span>
          </div>
          <span className={`border-2 border-black px-3 py-2 text-xs font-black uppercase tracking-[0.08em] ${event.origin === "student" ? "bg-[#4f6dff] text-white" : "bg-white"}`}>
            {event.sourceLabel}
          </span>
        </div>
        <h3 className="mt-7 text-3xl font-black uppercase leading-[0.95] tracking-[-0.045em] sm:text-5xl">{event.title}</h3>
        <p className="mt-4 max-w-2xl font-medium leading-7 text-black/70">{event.description}</p>
        <EventTags event={event} />
        <div className="mt-5 grid gap-2 text-sm font-bold sm:grid-cols-2">
          <span className="inline-flex items-center gap-2"><Clock3 aria-hidden="true" className="size-4" /> {event.time}</span>
          <span className="inline-flex items-center gap-2"><MapPin aria-hidden="true" className="size-4" /> {event.venue}, {event.city}</span>
        </div>
        {event.url ? (
          <a href={event.url} target="_blank" rel="noreferrer" className="mt-7 inline-flex min-h-12 w-fit items-center gap-2 border-2 border-black bg-black px-5 text-sm font-black uppercase tracking-[0.05em] text-white hover:bg-[#4f6dff]">
            Ver detalles <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        ) : null}
      </div>
    </article>
  );
}

function GigCard({ event, accent }: { event: EventItem; accent: string }) {
  const date = new Date(`${event.date}T12:00:00`);
  return (
    <article className="group flex h-full flex-col border-2 border-black bg-white poster-shadow-sm transition-transform hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden border-b-2 border-black" style={{ backgroundColor: accent }}>
        <img src={event.thumbnailUrl} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        <span className={`absolute left-3 top-3 border-2 border-black px-2.5 py-1.5 text-[0.68rem] font-black uppercase tracking-[0.07em] ${event.origin === "student" ? "bg-[#4f6dff] text-white" : "bg-[#f5bd24]"}`}>
          {event.sourceLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-black uppercase tracking-[0.08em]" style={{ color: accent === "#f5bd24" || accent === "#b9f227" ? "#6b4100" : accent }}>
            {String(date.getDate()).padStart(2, "0")} {monthNames[date.getMonth()]} · {event.time}
          </span>
          <span className="text-xs font-bold text-black/45">{event.genre}</span>
        </div>
        <h3 className="mt-3 text-2xl font-black uppercase leading-[1] tracking-[-0.035em]">{event.title}</h3>
        <p className="mt-3 line-clamp-3 text-sm leading-6 text-black/62">{event.description}</p>
        <EventTags event={event} compact />
        <p className="mt-auto flex items-start gap-2 pt-5 text-sm font-bold"><MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> {event.venue}, {event.city}</p>
        {event.url ? (
          <a href={event.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 border-2 border-black px-4 text-xs font-black uppercase tracking-[0.05em] hover:bg-black hover:text-white">
            Ver detalles <ExternalLink aria-hidden="true" className="size-4" />
          </a>
        ) : null}
      </div>
    </article>
  );
}

function EventTags({ event, compact = false }: { event: EventItem; compact?: boolean }) {
  const tags = Array.from(new Set([event.genre, ...event.tags])).slice(0, compact ? 3 : 5);
  return (
    <div className="mt-4 flex flex-wrap gap-1.5">
      {tags.map((tag) => <span key={tag} className="border border-black bg-white px-2 py-1 text-[0.68rem] font-black uppercase">#{tag}</span>)}
    </div>
  );
}

function Field({ label, htmlFor, className = "", children }: { label: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <Label htmlFor={htmlFor} className="font-bold">{label}</Label>
      {children}
    </div>
  );
}
