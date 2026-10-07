"use client";

import { FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Euro,
  Loader2,
  Mail,
  MapPin,
  Music2,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { currentValenciaDate } from "@/lib/date";
import {
  opportunityCategories,
  opportunityCategoryLabels,
  type OpportunityCategory,
  type OpportunityItem,
} from "@/lib/opportunities";

type CategoryFilter = OpportunityCategory | "all";

const categoryStyles: Record<OpportunityCategory, { card: string; label: string; mark: string }> = {
  se_busca_musico: {
    card: "bg-[#e9edff]",
    label: "bg-[#4f6dff] text-white",
    mark: "BUSCO",
  },
  ofrezco_servicios: {
    card: "bg-[#dcfff8]",
    label: "bg-[#38d9c4] text-black",
    mark: "OFREZCO",
  },
  clases: {
    card: "bg-[#efffc7]",
    label: "bg-[#b9f227] text-black",
    mark: "CLASES",
  },
  trabajo: {
    card: "bg-[#fff1bd]",
    label: "bg-[#f5bd24] text-black",
    mark: "TRABAJO",
  },
  proyecto: {
    card: "bg-[#ffe1e6]",
    label: "bg-[#ff5b72] text-black",
    mark: "PROYECTO",
  },
};

function fold(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatPublishedDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(date);
}

function contactHref(contact: string) {
  const value = contact.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `mailto:${value}`;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^\+?[\d\s().-]{7,}$/.test(value)) return `tel:${value.replace(/[^+\d]/g, "")}`;
  return undefined;
}

function cleanSkills(value: string) {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => {
      const key = item.toLocaleLowerCase("es");
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 12);
}

export function OpportunityBoard() {
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formCategory, setFormCategory] = useState<OpportunityCategory>("se_busca_musico");
  const today = useMemo(() => currentValenciaDate(), []);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/opportunities", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = (await response.json()) as { opportunities?: OpportunityItem[]; unavailable?: boolean };
        if (!response.ok || result.unavailable) throw new Error("opportunity board unavailable");
        setOpportunities(Array.isArray(result.opportunities) ? result.opportunities : []);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setUnavailable(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const visibleOpportunities = useMemo(() => {
    const foldedQuery = fold(query.trim());
    return opportunities.filter((opportunity) => {
      if (category !== "all" && opportunity.category !== category) return false;
      if (!foldedQuery) return true;
      return fold([
        opportunity.title,
        opportunity.description,
        opportunity.location,
        opportunity.compensation ?? "",
        opportunity.availability ?? "",
        opportunityCategoryLabels[opportunity.category],
        ...opportunity.skills,
      ].join(" ")).includes(foldedQuery);
    });
  }, [category, opportunities, query]);

  function resetFilters() {
    setQuery("");
    setCategory("all");
  }

  function changeDialog(open: boolean) {
    setDialogOpen(open);
    if (!open) window.setTimeout(() => setSubmitted(false), 150);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const skills = cleanSkills(String(data.get("skills") ?? ""));

    if (skills.some((skill) => skill.length > 40)) {
      toast.error("Cada instrumento o habilidad puede tener hasta 40 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: String(data.get("title") ?? ""),
          category: formCategory,
          skills,
          description: String(data.get("description") ?? ""),
          contact: String(data.get("contact") ?? ""),
          compensation: String(data.get("compensation") ?? ""),
          location: String(data.get("location") ?? ""),
          availability: String(data.get("availability") ?? ""),
          deadline: String(data.get("deadline") ?? ""),
          submitterName: String(data.get("submitterName") ?? ""),
          submitterEmail: String(data.get("submitterEmail") ?? ""),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No hemos podido enviar el anuncio.");

      form.reset();
      setFormCategory("se_busca_musico");
      setSubmitted(true);
      toast.success("Anuncio enviado a moderación");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No hemos podido enviar el anuncio.");
    } finally {
      setSubmitting(false);
    }
  }

  const filtersActive = Boolean(query.trim() || category !== "all");

  return (
    <Dialog open={dialogOpen} onOpenChange={changeDialog}>
      <section id="tablon-musicos" className="border-y-2 border-black bg-[#0a0a0a] text-white">
        <div className="board-grid mx-auto max-w-[1240px] border-x-0 border-black bg-[#e9edff] text-black lg:border-x-2">
          <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
            <div className="relative overflow-hidden border-b-2 border-black bg-[#9a69ff] p-7 sm:p-10 lg:border-b-0 lg:border-r-2">
              <div aria-hidden="true" className="absolute -right-10 -top-10 grid size-40 rotate-12 place-items-center border-2 border-black bg-[#b9f227] text-7xl font-black">+</div>
              <p className="relative inline-flex -rotate-1 border-2 border-black bg-white px-3 py-1.5 text-xs font-black uppercase tracking-[0.14em] poster-shadow-sm">
                Conexiones entre músicos
              </p>
              <h2 className="relative mt-6 max-w-xl text-[clamp(2.5rem,5vw,4.6rem)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
                Tablón de músicos
              </h2>
              <p className="relative mt-5 max-w-xl text-base font-semibold leading-7 sm:text-lg">
                Encuentra a quien falta para el bolo, ofrece tus servicios, monta un proyecto o da clases. Hecho para que el alumnado se encuentre y toque.
              </p>
              <DialogTrigger asChild>
                <Button className="relative mt-7 min-h-12 border-2 border-black bg-black px-5 font-black uppercase text-white hover:bg-[#4f6dff]">
                  <Plus aria-hidden="true" /> Publicar un anuncio
                </Button>
              </DialogTrigger>
              <p className="relative mt-3 max-w-sm text-xs font-bold leading-5 text-black/65">
                Todos los anuncios pasan por moderación antes de aparecer aquí.
              </p>
            </div>

            <div className="bg-[#fff8e8] p-6 sm:p-9">
              <div className="grid gap-3 md:grid-cols-[1fr_230px]">
                <div className="relative">
                  <Label htmlFor="opportunity-search" className="sr-only">Buscar en el tablón</Label>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2" />
                  <Input
                    id="opportunity-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Instrumento, proyecto, zona…"
                    className="h-12 border-2 border-black bg-white pl-12 font-semibold shadow-none focus-visible:ring-[#9a69ff]"
                  />
                </div>
                <div>
                  <Label htmlFor="opportunity-category" className="sr-only">Filtrar por categoría</Label>
                  <Select value={category} onValueChange={(value) => setCategory(value as CategoryFilter)}>
                    <SelectTrigger id="opportunity-category" className="h-12 w-full border-2 border-black bg-white px-4 font-bold">
                      <SelectValue placeholder="Todas las categorías" />
                    </SelectTrigger>
                    <SelectContent className="border-2 border-black">
                      <SelectItem value="all">Todas las categorías</SelectItem>
                      {opportunityCategories.map((value) => (
                        <SelectItem key={value} value={value}>{opportunityCategoryLabels[value]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {unavailable ? (
                <div className="mt-5 border-2 border-black bg-[#f5bd24] px-4 py-3 text-sm font-semibold" role="status">
                  El tablón está descansando un momento. Puedes preparar tu anuncio y volver a intentarlo después.
                </div>
              ) : null}

              {loading ? (
                <div className="mt-6 grid min-h-64 place-items-center border-2 border-black bg-white" role="status">
                  <span className="inline-flex items-center gap-3 font-bold"><Loader2 aria-hidden="true" className="animate-spin" /> Cargando el tablón…</span>
                </div>
              ) : visibleOpportunities.length ? (
                <div className="mt-6 grid gap-4 xl:grid-cols-2" aria-live="polite">
                  {visibleOpportunities.map((opportunity) => (
                    <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                  ))}
                </div>
              ) : (
                <EmptyBoard filtered={filtersActive} onReset={resetFilters} onPublish={() => setDialogOpen(true)} />
              )}
            </div>
          </div>
        </div>
      </section>

      <DialogContent className="max-h-[94vh] overflow-y-auto border-2 border-black p-0 sm:max-w-3xl">
        {submitted ? (
          <div className="board-grid p-8 text-center sm:p-12">
            <CheckCircle2 aria-hidden="true" className="mx-auto size-16 text-[#4f6dff]" />
            <DialogHeader className="mt-6 text-center sm:text-center">
              <DialogTitle className="text-3xl font-black uppercase tracking-[-0.045em]">¡Anuncio recibido!</DialogTitle>
              <DialogDescription className="mx-auto mt-2 max-w-lg text-base leading-7 text-black/65">
                El equipo lo revisará antes de publicarlo. Tu correo de envío se usa para la moderación; solo aparecerá el contacto que has escrito para el anuncio.
              </DialogDescription>
            </DialogHeader>
            <DialogClose asChild>
              <Button className="mt-7 h-12 border-2 border-black bg-black px-7 font-black uppercase text-white hover:bg-[#4f6dff]">Volver al tablón</Button>
            </DialogClose>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="bg-[#9a69ff] px-6 py-6 text-black sm:px-8">
              <DialogHeader>
                <p className="text-xs font-black uppercase tracking-[0.15em]">Tablón de músicos</p>
                <DialogTitle className="text-3xl font-black uppercase tracking-[-0.045em] sm:text-4xl">Publicar un anuncio</DialogTitle>
                <DialogDescription className="font-semibold text-black/70">
                  Cuéntalo claro y añade una forma de contacto. Nada se publica automáticamente: todos los anuncios se moderan.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="grid gap-5 bg-white p-6 sm:grid-cols-2 sm:p-8">
              <OpportunityField className="sm:col-span-2" label="Título del anuncio" htmlFor="opportunity-title">
                <Input id="opportunity-title" name="title" required minLength={5} maxLength={120} placeholder="Ej. Busco batería para concierto de funk" className="border-2 border-black" />
              </OpportunityField>

              <div className="grid content-start gap-2 sm:col-span-2">
                <Label htmlFor="opportunity-form-category" className="font-bold">¿Qué quieres publicar?</Label>
                <Select value={formCategory} onValueChange={(value) => setFormCategory(value as OpportunityCategory)}>
                  <SelectTrigger id="opportunity-form-category" className="h-10 w-full border-2 border-black"><SelectValue /></SelectTrigger>
                  <SelectContent className="border-2 border-black">
                    {opportunityCategories.map((value) => (
                      <SelectItem key={value} value={value}>{opportunityCategoryLabels[value]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <OpportunityField className="sm:col-span-2" label="Instrumentos o habilidades" htmlFor="opportunity-skills" hint="Separados por comas · máximo 12">
                <Input id="opportunity-skills" name="skills" maxLength={500} placeholder="Trompeta, lectura a primera vista, producción…" className="border-2 border-black" />
              </OpportunityField>

              <OpportunityField className="sm:col-span-2" label="Descripción" htmlFor="opportunity-description">
                <Textarea id="opportunity-description" name="description" required minLength={15} maxLength={1200} className="min-h-32 border-2 border-black" placeholder="Qué propones, qué nivel buscas y cualquier detalle que ayude a responder." />
              </OpportunityField>

              <OpportunityField label="Lugar" htmlFor="opportunity-location">
                <Input id="opportunity-location" name="location" required minLength={2} maxLength={120} defaultValue="València" className="border-2 border-black" />
              </OpportunityField>
              <OpportunityField label="Disponibilidad" htmlFor="opportunity-availability" hint="Opcional">
                <Input id="opportunity-availability" name="availability" maxLength={180} placeholder="Tardes, fines de semana…" className="border-2 border-black" />
              </OpportunityField>
              <OpportunityField label="Compensación" htmlFor="opportunity-compensation" hint="Opcional">
                <Input id="opportunity-compensation" name="compensation" maxLength={180} placeholder="Caché, intercambio, a convenir…" className="border-2 border-black" />
              </OpportunityField>
              <OpportunityField label="Fecha límite" htmlFor="opportunity-deadline" hint="Opcional">
                <Input id="opportunity-deadline" name="deadline" type="date" min={today} className="border-2 border-black" />
              </OpportunityField>

              <OpportunityField className="sm:col-span-2" label="Contacto que se verá en el anuncio" htmlFor="opportunity-contact" hint="Correo, teléfono, Instagram o enlace">
                <Input id="opportunity-contact" name="contact" required minLength={3} maxLength={240} placeholder="tuusuario@correo.es o @tuusuario" className="border-2 border-black" />
              </OpportunityField>

              <div className="sm:col-span-2 border-2 border-black bg-[#e9edff] p-4">
                <p className="text-xs font-black uppercase tracking-[0.1em]">Datos para moderación</p>
                <p className="mt-1 text-sm text-black/65">No se publican en la tarjeta; sirven para que el equipo pueda hablar contigo sobre el anuncio.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <OpportunityField label="Tu nombre" htmlFor="opportunity-submitter-name">
                    <Input id="opportunity-submitter-name" name="submitterName" required minLength={2} maxLength={100} className="border-2 border-black bg-white" />
                  </OpportunityField>
                  <OpportunityField label="Tu correo" htmlFor="opportunity-submitter-email">
                    <Input id="opportunity-submitter-email" name="submitterEmail" type="email" required maxLength={160} className="border-2 border-black bg-white" />
                  </OpportunityField>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t-2 border-black bg-[#fff8e8] px-6 py-5 sm:px-8">
              <DialogClose asChild><Button type="button" variant="outline" className="border-2 border-black bg-white" disabled={submitting}>Cancelar</Button></DialogClose>
              <Button type="submit" disabled={submitting} className="border-2 border-black bg-black font-black uppercase text-white hover:bg-[#4f6dff]">
                {submitting ? <Loader2 aria-hidden="true" className="animate-spin" /> : <ShieldCheck aria-hidden="true" />}
                {submitting ? "Enviando…" : "Enviar a moderación"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function OpportunityCard({ opportunity }: { opportunity: OpportunityItem }) {
  const style = categoryStyles[opportunity.category];
  const href = contactHref(opportunity.contact);
  const published = formatPublishedDate(opportunity.createdAt);

  return (
    <article className={`flex min-h-full flex-col border-2 border-black ${style.card} poster-shadow-sm`}>
      <div className="flex items-start justify-between gap-3 border-b-2 border-black p-4">
        <span className={`border-2 border-black px-2.5 py-1 text-[0.68rem] font-black uppercase tracking-[0.08em] ${style.label}`}>
          {opportunityCategoryLabels[opportunity.category]}
        </span>
        <span aria-hidden="true" className="text-xs font-black tracking-[0.12em] text-black/40">{style.mark}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-black leading-tight tracking-[-0.03em]">{opportunity.title}</h3>
        <p className="mt-3 whitespace-pre-line text-sm font-medium leading-6 text-black/72">{opportunity.description}</p>

        {opportunity.skills.length ? (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Instrumentos y habilidades">
            {opportunity.skills.map((skill) => (
              <li key={skill} className="border-2 border-black bg-white px-2.5 py-1 text-xs font-bold">{skill}</li>
            ))}
          </ul>
        ) : null}

        <dl className="mt-5 grid gap-2 border-t-2 border-black/15 pt-4 text-sm">
          <Detail icon={<MapPin aria-hidden="true" />} label="Lugar">{opportunity.location}</Detail>
          {opportunity.compensation ? <Detail icon={<Euro aria-hidden="true" />} label="Compensación">{opportunity.compensation}</Detail> : null}
          {opportunity.availability ? <Detail icon={<Clock3 aria-hidden="true" />} label="Disponibilidad">{opportunity.availability}</Detail> : null}
          {opportunity.deadline ? <Detail icon={<CalendarClock aria-hidden="true" />} label="Fecha límite">{formatDate(opportunity.deadline)}</Detail> : null}
        </dl>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          {href ? (
            <Button asChild className="min-h-10 border-2 border-black bg-black font-black text-white hover:bg-[#4f6dff]">
              <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined}>
                <Mail aria-hidden="true" /> Contactar <ArrowUpRight aria-hidden="true" />
              </a>
            </Button>
          ) : (
            <div className="border-2 border-black bg-white px-3 py-2 text-sm font-bold">
              <span className="mr-2 text-black/50">Contacto:</span>{opportunity.contact}
            </div>
          )}
          {published ? <span className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-black/45">Publicado {published}</span> : null}
        </div>
      </div>
    </article>
  );
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_1fr] items-start gap-2">
      <span className="mt-0.5 [&_svg]:size-4">{icon}</span>
      <div><dt className="inline font-black">{label}: </dt><dd className="inline font-medium text-black/65">{children}</dd></div>
    </div>
  );
}

function EmptyBoard({ filtered, onReset, onPublish }: { filtered: boolean; onReset: () => void; onPublish: () => void }) {
  return (
    <div className="mt-6 border-2 border-black bg-white p-6 text-center poster-shadow-sm sm:p-8" role="status">
      <Music2 aria-hidden="true" className="mx-auto size-10 text-[#9a69ff]" />
      <h3 className="mt-4 text-2xl font-black uppercase tracking-[-0.035em]">
        {filtered ? "No hay coincidencias" : "Este tablón empieza contigo"}
      </h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-black/60">
        {filtered
          ? "Prueba otra búsqueda o vuelve a ver todas las categorías."
          : "Publica la conexión musical que necesitas. Por ejemplo: busca una violinista para un bolo, ofrece clases de piano o encuentra gente para arrancar un proyecto."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Ejemplos de anuncios">
        {["Busco bajista", "Doy clases de violín", "Cantante para proyecto"].map((example) => (
          <span key={example} className="border-2 border-black bg-[#e9edff] px-3 py-1.5 text-xs font-bold">{example}</span>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {filtered ? (
          <Button type="button" variant="outline" className="border-2 border-black bg-[#b9f227] font-black" onClick={onReset}>
            <RotateCcw aria-hidden="true" /> Limpiar búsqueda
          </Button>
        ) : null}
        <Button type="button" className="border-2 border-black bg-black font-black text-white hover:bg-[#4f6dff]" onClick={onPublish}>
          <Plus aria-hidden="true" /> Publicar un anuncio
        </Button>
      </div>
    </div>
  );
}

function OpportunityField({
  label,
  hint,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <Label htmlFor={htmlFor} className="font-bold">
        {label}{hint ? <span className="font-normal text-black/50">· {hint}</span> : null}
      </Label>
      {children}
    </div>
  );
}
