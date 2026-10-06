"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  Music2,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { genreOptions, type EventGenre, type EventItem } from "@/lib/events";
import { currentValenciaDate } from "@/lib/date";

type OriginFilter = "all" | "school" | "community";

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

async function postSubmission(payload: Record<string, string>) {
  const response = await fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as { error?: string; submission?: { id: number } };
  if (!response.ok) throw new Error(result.error ?? "No se ha podido enviar la propuesta.");
  return result.submission;
}

export function EventsPortal({ initialEvents }: { initialEvents: EventItem[] }) {
  const [studentEvents, setStudentEvents] = useState<EventItem[]>([]);
  const [origin, setOrigin] = useState<OriginFilter>("all");
  const [genre, setGenre] = useState<"Todos" | EventGenre>("Todos");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formGenre, setFormGenre] = useState<EventGenre>("CSMV");
  const today = useMemo(() => currentValenciaDate(), []);

  useEffect(() => {
    let active = true;
    fetch("/api/events")
      .then(async (response) => (await response.json()) as { events?: EventItem[] })
      .then((result) => {
        if (active && Array.isArray(result.events)) setStudentEvents(result.events);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const allEvents = useMemo(
    () =>
      [...initialEvents, ...studentEvents]
        .filter((event) => event.date >= today)
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)),
    [initialEvents, studentEvents, today],
  );

  const visibleEvents = useMemo(
    () =>
      allEvents.filter((event) => {
        const originMatches =
          origin === "all" ||
          (origin === "school" && (event.origin === "student" || event.origin === "csmv")) ||
          (origin === "community" && event.origin === "community");
        return originMatches && (genre === "Todos" || event.genre === genre);
      }),
    [allEvents, origin, genre],
  );

  useEffect(() => {
    const context = (document as ModelContextDocument).modelContext;
    if (!context?.registerTool) return;

    const lifecycle = new AbortController();
    const register = async () => {
      await context.registerTool(
        {
          name: "list_upcoming_music_events",
          title: "Consultar próximos eventos",
          description: "Devuelve los conciertos y actividades musicales que aparecen actualmente en la agenda.",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          annotations: { readOnlyHint: true, untrustedContentHint: true },
          execute: () => ({
            count: allEvents.length,
            events: allEvents.map(({ id, title, date, time, venue, genre, origin }) => ({
              id,
              title,
              date,
              time,
              venue,
              genre,
              origin,
            })),
          }),
        },
        { signal: lifecycle.signal },
      );

      await context.registerTool(
        {
          name: "submit_music_event_for_review",
          title: "Proponer un evento musical",
          description: "Envía una propuesta a la cola de revisión; no la publica directamente.",
          inputSchema: {
            type: "object",
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              date: { type: "string", format: "date" },
              time: { type: "string", pattern: "^\\d{2}:\\d{2}$" },
              venue: { type: "string" },
              city: { type: "string" },
              genre: { type: "string", enum: genreOptions },
              url: { type: "string" },
              submitterName: { type: "string" },
              submitterEmail: { type: "string", format: "email" },
            },
            required: ["title", "description", "date", "time", "venue", "city", "genre", "submitterName", "submitterEmail"],
            additionalProperties: false,
          },
          annotations: { readOnlyHint: false, untrustedContentHint: false },
          execute: async (input) => {
            const submission = await postSubmission(input as Record<string, string>);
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(
      ["title", "description", "date", "time", "venue", "city", "url", "submitterName", "submitterEmail"].map(
        (key) => [key, String(formData.get(key) ?? "")],
      ),
    );

    try {
      await postSubmission({ ...payload, genre: formGenre });
      form.reset();
      setFormGenre("CSMV");
      setSubmitted(true);
      toast.success("Propuesta enviada a revisión");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se ha podido enviar la propuesta.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetDialog(open: boolean) {
    setDialogOpen(open);
    if (!open) window.setTimeout(() => setSubmitted(false), 150);
  }

  return (
    <Dialog open={dialogOpen} onOpenChange={resetDialog}>
      <div className="min-h-screen bg-white text-[#151515]">
        <SiteHeader />

        <section className="border-y border-white/12 bg-[#050505] text-white">
          <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_280px] lg:px-10 lg:py-12">
            <div className="max-w-3xl">
              <div className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-[#f7a812]">
                <Music2 aria-hidden="true" className="size-4" />
                Conservatorio y ciudad
              </div>
              <h1 className="max-w-2xl text-[clamp(2.5rem,6vw,5.4rem)] font-black uppercase leading-[0.92] tracking-[-0.055em]">
                La música que viene
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-white/70 sm:text-lg">
                Conciertos, recitales y encuentros del alumnado del CSMV, junto con una selección de la programación musical de València.
              </p>
            </div>

            <div className="flex min-h-[170px] flex-col justify-between border-l-4 border-[#f7a812] bg-white/[0.055] p-6">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">Próximas fechas</span>
              <div>
                <div className="text-5xl font-black tracking-[-0.04em] text-[#f7a812]">OCT—NOV</div>
                <div className="mt-1 text-sm font-semibold uppercase tracking-[0.12em] text-white/80">Temporada 2026–27</div>
              </div>
              <DialogTrigger asChild>
                <Button className="mt-5 h-11 w-full bg-white text-black hover:bg-[#f7a812]">
                  <Plus aria-hidden="true" /> Proponer evento
                </Button>
              </DialogTrigger>
            </div>
          </div>
        </section>

        <main id="agenda" className="mx-auto max-w-[1180px] px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
          <div className="border-b border-black/15 pb-7">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8b0000]">Agenda</p>
                <h2 className="text-3xl font-black uppercase tracking-[-0.035em] sm:text-4xl">Próximos eventos</h2>
              </div>
              <Tabs value={origin} onValueChange={(value) => setOrigin(value as OriginFilter)}>
                <TabsList className="h-auto w-full gap-0 bg-[#efefed] p-1 sm:w-auto" aria-label="Filtrar por procedencia">
                  <TabsTrigger className="min-h-10 px-4 data-[state=active]:bg-black data-[state=active]:text-white" value="all">Todos</TabsTrigger>
                  <TabsTrigger className="min-h-10 px-4 data-[state=active]:bg-black data-[state=active]:text-white" value="school">CSMV</TabsTrigger>
                  <TabsTrigger className="min-h-10 px-4 data-[state=active]:bg-black data-[state=active]:text-white" value="community">Ciudad</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Filtrar por estilo">
              <span className="mr-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-black/55">
                <SlidersHorizontal aria-hidden="true" className="size-4" /> Estilo
              </span>
              {["Todos", ...genreOptions].map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={genre === option}
                  onClick={() => setGenre(option as "Todos" | EventGenre)}
                  className={`min-h-10 border px-3 text-sm font-bold transition-colors ${
                    genre === option
                      ? "border-[#8b0000] bg-[#8b0000] text-white"
                      : "border-black/20 bg-white hover:border-[#8b0000] hover:text-[#8b0000]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {visibleEvents.length ? (
            <div className="divide-y divide-[#eeeeee]">
              {visibleEvents.map((event, index) => (
                <EventRow key={event.id} event={event} featured={index === 0} />
              ))}
            </div>
          ) : (
            <div className="my-12 border-l-4 border-[#b59a57] bg-[#f6f4ef] p-8">
              <h3 className="text-xl font-black">No hay eventos con estos filtros</h3>
              <p className="mt-2 text-black/60">Prueba otro estilo o consulta todos los eventos.</p>
            </div>
          )}

          <section id="proponer" className="mt-8 grid overflow-hidden bg-[#f7a812] lg:grid-cols-[1fr_auto]">
            <div className="p-7 sm:p-9">
              <div className="mb-4 flex items-center gap-3 text-xs font-black uppercase tracking-[0.15em]">
                <ShieldCheck aria-hidden="true" className="size-5" /> Publicación moderada
              </div>
              <h2 className="max-w-xl text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">Comparte tu próximo concierto</h2>
              <p className="mt-4 max-w-2xl leading-7 text-black/72">
                Envía los datos del evento. El equipo del centro revisará la propuesta antes de que aparezca en la agenda.
              </p>
            </div>
            <DialogTrigger asChild>
              <Button className="h-auto min-h-[88px] gap-3 bg-black px-8 text-base font-black uppercase tracking-[0.04em] text-white hover:bg-[#262626] lg:min-h-full lg:min-w-[250px]">
                <CalendarDays aria-hidden="true" className="text-[#f7a812]" /> Proponer evento
              </Button>
            </DialogTrigger>
          </section>
        </main>

        <footer className="mt-6 bg-black text-white">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
            <div>
              <p className="font-bold">Agenda musical CSMV</p>
              <p className="mt-1 text-sm text-white/55">C/ de Ricardo Muñoz Suay, 4 · 46013 València</p>
            </div>
            <div className="flex gap-6 text-sm font-semibold">
              <a className="text-white/70 hover:text-[#f7a812]" href="https://www.csmvalencia.es" target="_blank" rel="noreferrer">Web del CSMV</a>
              <a className="text-white/70 hover:text-[#f7a812]" href="/revision">Acceso de revisión</a>
            </div>
          </div>
        </footer>
      </div>

      <DialogContent className="max-h-[92vh] overflow-y-auto border-0 p-0 sm:max-w-2xl">
        {submitted ? (
          <div className="p-8 text-center sm:p-11">
            <CheckCircle2 aria-hidden="true" className="mx-auto size-14 text-[#8b0000]" />
            <DialogHeader className="mt-6 text-center sm:text-center">
              <DialogTitle className="text-3xl font-black uppercase tracking-[-0.035em]">Propuesta recibida</DialogTitle>
              <DialogDescription className="mx-auto mt-2 max-w-md text-base leading-7">
                El evento está en la cola de revisión. Solo aparecerá en la agenda cuando el equipo del centro lo apruebe.
              </DialogDescription>
            </DialogHeader>
            <DialogClose asChild>
              <Button className="mt-7 h-11 bg-black px-7 text-white">Volver a la agenda</Button>
            </DialogClose>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="bg-black px-6 py-6 text-white sm:px-8">
              <DialogHeader>
                <p className="text-xs font-black uppercase tracking-[0.15em] text-[#f7a812]">Propuesta del alumnado</p>
                <DialogTitle className="text-2xl font-black uppercase tracking-[-0.03em] sm:text-3xl">Comparte un evento</DialogTitle>
                <DialogDescription className="text-white/65">
                  Todos los campos se revisan antes de publicar. No incluyas datos personales en la descripción.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
              <Field className="sm:col-span-2" label="Título del evento" htmlFor="title">
                <Input id="title" name="title" required minLength={3} maxLength={120} placeholder="Ej. Recital de saxofón" />
              </Field>
              <Field label="Fecha" htmlFor="date"><Input id="date" name="date" type="date" min={today} required /></Field>
              <Field label="Hora" htmlFor="time"><Input id="time" name="time" type="time" required /></Field>
              <Field label="Espacio" htmlFor="venue"><Input id="venue" name="venue" required maxLength={120} placeholder="Auditorio, aula o sala" /></Field>
              <Field label="Ciudad" htmlFor="city"><Input id="city" name="city" required defaultValue="València" maxLength={80} /></Field>

              <div className="grid content-start gap-2">
                <Label htmlFor="genre">Estilo</Label>
                <Select value={formGenre} onValueChange={(value) => setFormGenre(value as EventGenre)}>
                  <SelectTrigger id="genre" className="h-9 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {genreOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Field label="Enlace (opcional)" htmlFor="url"><Input id="url" name="url" type="url" maxLength={500} placeholder="https://..." /></Field>
              <Field className="sm:col-span-2" label="Descripción" htmlFor="description">
                <Textarea id="description" name="description" required minLength={10} maxLength={800} className="min-h-28" placeholder="Programa, intérpretes y cualquier información relevante." />
              </Field>
              <Field label="Tu nombre" htmlFor="submitterName"><Input id="submitterName" name="submitterName" required maxLength={100} /></Field>
              <Field label="Correo de contacto" htmlFor="submitterEmail"><Input id="submitterEmail" name="submitterEmail" type="email" required maxLength={160} /></Field>
            </div>

            <DialogFooter className="border-t bg-[#f6f4ef] px-6 py-5 sm:px-8">
              <DialogClose asChild><Button type="button" variant="outline" disabled={submitting}>Cancelar</Button></DialogClose>
              <Button type="submit" disabled={submitting} className="bg-black text-white">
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

function Field({ label, htmlFor, className = "", children }: { label: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function EventRow({ event, featured }: { event: EventItem; featured: boolean }) {
  const date = new Date(`${event.date}T12:00:00`);
  const isSchool = event.origin !== "community";
  return (
    <article className="group grid gap-5 py-7 sm:grid-cols-[112px_1fr_auto] sm:items-center lg:py-8">
      <div className={`flex w-[112px] items-stretch border-l-[5px] ${featured ? "border-[#8b0000] bg-[#f7a812]" : isSchool ? "border-[#8b0000] bg-[#f4ecec]" : "border-[#b59a57] bg-[#efefed]"}`}>
        <div className="flex min-h-[92px] flex-1 flex-col justify-center px-4">
          <span className="text-4xl font-black leading-none tracking-[-0.055em]">{String(date.getDate()).padStart(2, "0")}</span>
          <span className="mt-1 text-xs font-black tracking-[0.12em]">{monthNames[date.getMonth()]}</span>
        </div>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold uppercase tracking-[0.1em] text-[#8b0000]">
          <span>{event.genre}</span>
          <span className="inline-flex items-center gap-1.5 text-black/45"><Clock3 aria-hidden="true" className="size-3.5" /> {event.time}</span>
          <span className="text-[#8a7445]">{event.sourceLabel}</span>
        </div>
        <h3 className="text-xl font-black tracking-[-0.025em] sm:text-2xl">{event.title}</h3>
        <p className="mt-2 max-w-2xl text-[0.95rem] leading-6 text-black/60">{event.description}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-black/80">
          <MapPin aria-hidden="true" className="size-4 text-[#8b0000]" /> {event.venue} <span className="text-black/35">· {event.city}</span>
        </p>
      </div>

      {event.url ? (
        <a href={event.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 border border-black px-5 text-sm font-bold uppercase tracking-[0.04em] transition-colors hover:bg-black hover:text-white sm:justify-self-end">
          Ver detalles <ExternalLink aria-hidden="true" className="size-4" />
        </a>
      ) : (
        <span className="inline-flex min-h-11 items-center justify-center border border-black/15 px-5 text-sm font-bold text-black/55 sm:justify-self-end">Información en el centro</span>
      )}
    </article>
  );
}
