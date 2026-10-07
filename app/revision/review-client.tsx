"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Clock3, Inbox, Loader2, Mail, MapPin, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { presetThumbnailUrl } from "@/lib/events-v2";
import { OpportunityReviewQueue } from "./opportunity-review";

type ReviewStatus = "pending" | "approved" | "rejected";
type Submission = {
  id: number;
  title: string;
  description: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  city: string;
  genre: string;
  tags: string;
  eventUrl: string | null;
  thumbnailType: "preset" | "custom";
  thumbnailValue: string;
  submitterName: string;
  submitterEmail: string;
  status: ReviewStatus;
  createdAt: string;
  reviewedAt: string | null;
};

export function ReviewClient() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [view, setView] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadQueue() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/review", { cache: "no-store" });
      const result = (await response.json()) as { submissions?: Submission[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se ha podido cargar la cola.");
      setSubmissions(result.submissions ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se ha podido cargar la cola.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/review", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { submissions?: Submission[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "No se ha podido cargar la cola.");
        if (active) setSubmissions(result.submissions ?? []);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "No se ha podido cargar la cola.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(
    () => (view === "pending" ? submissions.filter((item) => item.status === "pending") : submissions),
    [submissions, view],
  );
  const pendingCount = submissions.filter((item) => item.status === "pending").length;

  async function review(id: number, status: "approved" | "rejected") {
    setUpdating(id);
    try {
      const response = await fetch("/api/review", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = (await response.json()) as { submission?: Submission; error?: string };
      if (!response.ok || !result.submission) throw new Error(result.error ?? "No se ha podido guardar la revisión.");
      setSubmissions((current) => current.map((item) => (item.id === id ? result.submission! : item)));
      toast.success(status === "approved" ? "Evento aprobado y publicado" : "Propuesta rechazada");
    } catch (reviewError) {
      toast.error(reviewError instanceof Error ? reviewError.message : "No se ha podido guardar la revisión.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <main id="event-review" className="mx-auto max-w-[1240px] px-4 py-9 sm:px-7 lg:px-10 lg:py-12">
      <div className="flex flex-col gap-6 border-b-2 border-black pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#6c4b00]">Equipo de revisión</p>
          <h1 className="text-3xl font-black uppercase tracking-[-0.045em] sm:text-5xl">Cola de carteles</h1>
          <p className="mt-3 max-w-2xl leading-7 text-black/60">
            Comprueba la información y la imagen. Solo los bolos aprobados aparecen en Próximas actuaciones.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="border-2 border-black bg-[#f5bd24] px-5 py-3 text-black poster-shadow-sm">
            <span className="block text-3xl font-black leading-none">{pendingCount}</span>
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-white/60">pendientes</span>
          </div>
          <Button variant="outline" size="icon" onClick={() => void loadQueue()} aria-label="Actualizar cola" disabled={loading}>
            <RotateCcw aria-hidden="true" className={loading ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      <Tabs value={view} onValueChange={(value) => setView(value as "pending" | "all")} className="mt-7">
        <TabsList className="h-auto gap-1 bg-transparent p-0">
          <TabsTrigger className="min-h-10 border-2 border-black px-5 data-[state=active]:bg-black data-[state=active]:text-white" value="pending">Pendientes</TabsTrigger>
          <TabsTrigger className="min-h-10 border-2 border-black px-5 data-[state=active]:bg-[#4f6dff] data-[state=active]:text-white" value="all">Historial</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-black/55">
          <Loader2 aria-hidden="true" className="animate-spin" /> Cargando propuestas…
        </div>
      ) : error ? (
        <div className="my-8 border-2 border-black bg-[#ffd6dc] p-7 poster-shadow-sm">
          <h2 className="font-black">No se ha podido abrir la cola</h2>
          <p className="mt-2 text-black/65">{error}</p>
          <Button className="mt-5 bg-black text-white" onClick={() => void loadQueue()}>Intentar de nuevo</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="my-12 border-2 border-black bg-white p-9 text-center poster-shadow-sm">
          <Inbox aria-hidden="true" className="mx-auto size-10 text-[#8a7445]" />
          <h2 className="mt-4 text-xl font-black">No hay propuestas {view === "pending" ? "pendientes" : "todavía"}</h2>
          <p className="mt-2 text-black/60">Las nuevas propuestas del alumnado aparecerán aquí.</p>
        </div>
      ) : (
        <div className="mt-7 grid gap-6">
          {visible.map((submission) => (
            <article key={submission.id} className="grid gap-0 border-2 border-black bg-white poster-shadow-sm md:grid-cols-[220px_1fr] lg:grid-cols-[220px_1fr_auto] lg:items-stretch">
              <div className="relative aspect-square border-b-2 border-black bg-[#f5bd24] md:aspect-auto md:min-h-full md:border-b-0 md:border-r-2">
                <img
                  src={submission.thumbnailType === "custom" ? `/api/media/${submission.id}` : presetThumbnailUrl(submission.thumbnailValue)}
                  alt={`Cartel de ${submission.title}`}
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
                <span className="absolute bottom-3 left-3 border-2 border-black bg-white px-2 py-1 text-[0.65rem] font-black uppercase">{submission.thumbnailType === "custom" ? "Cartel propio" : "Cartel genérico"}</span>
              </div>
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.09em]">
                  <StatusBadge status={submission.status} />
                  <span className="text-[#4f6dff]">{submission.genre}</span>
                  <span className="text-black/40">Enviado {new Date(`${submission.createdAt}Z`).toLocaleDateString("es-ES")}</span>
                </div>
                <h2 className="mt-3 text-2xl font-black tracking-[-0.025em]">{submission.title}</h2>
                <p className="mt-2 max-w-3xl leading-7 text-black/65">{submission.description}</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-black/75">
                  <span className="inline-flex items-center gap-2"><Clock3 aria-hidden="true" className="size-4 text-[#4f6dff]" />{formatDate(submission.eventDate)} · {submission.eventTime}</span>
                  <span className="inline-flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 text-[#4f6dff]" />{submission.venue}, {submission.city}</span>
                  <a className="inline-flex items-center gap-2 hover:text-[#4f6dff]" href={`mailto:${submission.submitterEmail}`}><Mail aria-hidden="true" className="size-4" />{submission.submitterName}</a>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {parseTags(submission.tags).map((tag) => <span key={tag} className="border border-black bg-[#b9f227] px-2 py-1 text-[0.68rem] font-black uppercase">#{tag}</span>)}
                </div>
                {submission.eventUrl && (
                  <a className="mt-3 inline-block text-sm font-semibold text-[#4f6dff] underline underline-offset-4" href={submission.eventUrl} target="_blank" rel="noreferrer">Abrir enlace del evento</a>
                )}
              </div>

              {submission.status === "pending" ? (
                <div className="flex gap-2 border-t-2 border-black p-4 md:col-span-2 lg:col-span-1 lg:min-w-[180px] lg:flex-col lg:justify-center lg:border-l-2 lg:border-t-0">
                  <Button className="flex-1 border-2 border-black bg-[#b9f227] text-black hover:bg-black hover:text-white lg:flex-none" onClick={() => void review(submission.id, "approved")} disabled={updating === submission.id}>
                    {updating === submission.id ? <Loader2 className="animate-spin" /> : <Check />} Aprobar
                  </Button>
                  <Button className="flex-1 border-2 border-black text-black hover:bg-[#ff5b72] lg:flex-none" variant="outline" onClick={() => void review(submission.id, "rejected")} disabled={updating === submission.id}>
                    <X /> Rechazar
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
      <OpportunityReviewQueue />
    </main>
  );
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  const styles = {
    pending: "bg-[#f5bd24] text-black",
    approved: "bg-black text-white",
    rejected: "bg-[#ff5b72] text-black",
  };
  const labels = { pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado" };
  return <span className={`px-2.5 py-1 ${styles[status]}`}>{labels[status]}</span>;
}

function parseTags(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((tag): tag is string => typeof tag === "string") : [];
  } catch {
    return [];
  }
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${date}T12:00:00`),
  );
}
