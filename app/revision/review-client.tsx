"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Clock3, Inbox, Loader2, Mail, MapPin, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  eventUrl: string | null;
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
    void loadQueue();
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
    <main className="mx-auto max-w-[1180px] px-5 py-9 sm:px-8 lg:px-10 lg:py-12">
      <div className="flex flex-col gap-6 border-b border-black/15 pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8b0000]">Equipo del centro</p>
          <h1 className="text-3xl font-black uppercase tracking-[-0.035em] sm:text-4xl">Cola de revisión</h1>
          <p className="mt-3 max-w-2xl leading-7 text-black/60">
            Comprueba la información antes de aprobar. Solo los eventos aprobados aparecen en la agenda pública.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="border-l-4 border-[#f7a812] bg-black px-5 py-3 text-white">
            <span className="block text-3xl font-black leading-none">{pendingCount}</span>
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-white/60">pendientes</span>
          </div>
          <Button variant="outline" size="icon" onClick={() => void loadQueue()} aria-label="Actualizar cola" disabled={loading}>
            <RotateCcw aria-hidden="true" className={loading ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      <Tabs value={view} onValueChange={(value) => setView(value as "pending" | "all")} className="mt-7">
        <TabsList className="h-auto gap-0 bg-[#efefed] p-1">
          <TabsTrigger className="min-h-10 px-5 data-[state=active]:bg-black data-[state=active]:text-white" value="pending">Pendientes</TabsTrigger>
          <TabsTrigger className="min-h-10 px-5 data-[state=active]:bg-black data-[state=active]:text-white" value="all">Historial</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-black/55">
          <Loader2 aria-hidden="true" className="animate-spin" /> Cargando propuestas…
        </div>
      ) : error ? (
        <div className="my-8 border-l-4 border-[#8b0000] bg-[#f4ecec] p-7">
          <h2 className="font-black">No se ha podido abrir la cola</h2>
          <p className="mt-2 text-black/65">{error}</p>
          <Button className="mt-5 bg-black text-white" onClick={() => void loadQueue()}>Intentar de nuevo</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="my-12 border-l-4 border-[#b59a57] bg-[#f6f4ef] p-9 text-center">
          <Inbox aria-hidden="true" className="mx-auto size-10 text-[#8a7445]" />
          <h2 className="mt-4 text-xl font-black">No hay propuestas {view === "pending" ? "pendientes" : "todavía"}</h2>
          <p className="mt-2 text-black/60">Las nuevas propuestas del alumnado aparecerán aquí.</p>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-[#eeeeee]">
          {visible.map((submission) => (
            <article key={submission.id} className="grid gap-6 py-7 lg:grid-cols-[1fr_auto] lg:items-start">
              <div className="border-l-4 border-[#b59a57] pl-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.09em]">
                  <StatusBadge status={submission.status} />
                  <span className="text-[#8b0000]">{submission.genre}</span>
                  <span className="text-black/40">Enviado {new Date(`${submission.createdAt}Z`).toLocaleDateString("es-ES")}</span>
                </div>
                <h2 className="mt-3 text-2xl font-black tracking-[-0.025em]">{submission.title}</h2>
                <p className="mt-2 max-w-3xl leading-7 text-black/65">{submission.description}</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-black/75">
                  <span className="inline-flex items-center gap-2"><Clock3 aria-hidden="true" className="size-4 text-[#8b0000]" />{formatDate(submission.eventDate)} · {submission.eventTime}</span>
                  <span className="inline-flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 text-[#8b0000]" />{submission.venue}, {submission.city}</span>
                  <a className="inline-flex items-center gap-2 hover:text-[#8b0000]" href={`mailto:${submission.submitterEmail}`}><Mail aria-hidden="true" className="size-4" />{submission.submitterName}</a>
                </div>
                {submission.eventUrl && (
                  <a className="mt-3 inline-block text-sm font-semibold text-[#8b0000] underline underline-offset-4" href={submission.eventUrl} target="_blank" rel="noreferrer">Abrir enlace del evento</a>
                )}
              </div>

              {submission.status === "pending" ? (
                <div className="flex gap-2 lg:flex-col lg:min-w-[170px]">
                  <Button className="flex-1 bg-black text-white lg:flex-none" onClick={() => void review(submission.id, "approved")} disabled={updating === submission.id}>
                    {updating === submission.id ? <Loader2 className="animate-spin" /> : <Check />} Aprobar
                  </Button>
                  <Button className="flex-1 border-[#8b0000] text-[#8b0000] hover:bg-[#8b0000] hover:text-white lg:flex-none" variant="outline" onClick={() => void review(submission.id, "rejected")} disabled={updating === submission.id}>
                    <X /> Rechazar
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  const styles = {
    pending: "bg-[#f7a812] text-black",
    approved: "bg-black text-white",
    rejected: "bg-[#8b0000] text-white",
  };
  const labels = { pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado" };
  return <span className={`px-2.5 py-1 ${styles[status]}`}>{labels[status]}</span>;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${date}T12:00:00`),
  );
}
