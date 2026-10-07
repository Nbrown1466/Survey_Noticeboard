"use client";

import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CalendarDays, Check, Inbox, Loader2, Mail, MapPin, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { opportunityCategoryLabels, type OpportunityCategory, type OpportunityStatus } from "@/lib/opportunities";

type OpportunitySubmission = {
  id: number;
  title: string;
  category: OpportunityCategory;
  skills: string[];
  description: string;
  contact: string;
  compensation: string | null;
  location: string;
  availability: string | null;
  deadline: string | null;
  submitterName: string;
  submitterEmail: string;
  status: OpportunityStatus;
  createdAt: string;
  reviewedAt: string | null;
};

export function OpportunityReviewQueue() {
  const [submissions, setSubmissions] = useState<OpportunitySubmission[]>([]);
  const [view, setView] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadQueue() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/review/opportunities", { cache: "no-store" });
      const result = (await response.json()) as { submissions?: OpportunitySubmission[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se ha podido cargar la cola de anuncios.");
      setSubmissions(result.submissions ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se ha podido cargar la cola de anuncios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/review/opportunities", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { submissions?: OpportunitySubmission[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "No se ha podido cargar la cola de anuncios.");
        if (active) setSubmissions(result.submissions ?? []);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "No se ha podido cargar la cola de anuncios.");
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
      const response = await fetch("/api/review/opportunities", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = (await response.json()) as { submission?: OpportunitySubmission; error?: string };
      if (!response.ok || !result.submission) throw new Error(result.error ?? "No se ha podido guardar la revisión.");
      setSubmissions((current) => current.map((item) => (item.id === id ? result.submission! : item)));
      toast.success(status === "approved" ? "Anuncio aprobado y publicado" : "Anuncio rechazado");
    } catch (reviewError) {
      toast.error(reviewError instanceof Error ? reviewError.message : "No se ha podido guardar la revisión.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <section id="opportunity-review" className="mt-14 scroll-mt-4 border-t-2 border-black pt-10" aria-labelledby="opportunity-review-heading">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#4f6dff]">Tablón de músicos</p>
          <h2 id="opportunity-review-heading" className="text-3xl font-black uppercase tracking-[-0.045em] sm:text-4xl">Anuncios por revisar</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-black/60">Comprueba que la búsqueda, los datos de contacto y las condiciones sean adecuados antes de publicar.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="border-2 border-black bg-[#4f6dff] px-5 py-3 text-white poster-shadow-sm">
            <span className="block text-3xl font-black leading-none">{pendingCount}</span>
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-white/70">pendientes</span>
          </div>
          <Button variant="outline" size="icon" onClick={() => void loadQueue()} aria-label="Actualizar anuncios" disabled={loading}>
            <RotateCcw aria-hidden="true" className={loading ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      <Tabs value={view} onValueChange={(value) => setView(value as "pending" | "all")} className="mt-6">
        <TabsList className="h-auto gap-1 bg-transparent p-0">
          <TabsTrigger className="min-h-10 border-2 border-black px-5 data-[state=active]:bg-black data-[state=active]:text-white" value="pending">Pendientes</TabsTrigger>
          <TabsTrigger className="min-h-10 border-2 border-black px-5 data-[state=active]:bg-[#4f6dff] data-[state=active]:text-white" value="all">Historial</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="flex min-h-52 items-center justify-center gap-3 text-black/55"><Loader2 aria-hidden="true" className="animate-spin" /> Cargando anuncios…</div>
      ) : error ? (
        <div className="my-8 border-2 border-black bg-[#ffd6dc] p-7 poster-shadow-sm">
          <h3 className="font-black">No se ha podido abrir la cola</h3>
          <p className="mt-2 text-black/65">{error}</p>
          <Button className="mt-5 bg-black text-white" onClick={() => void loadQueue()}>Intentar de nuevo</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="my-10 border-2 border-black bg-white p-8 text-center poster-shadow-sm">
          <Inbox aria-hidden="true" className="mx-auto size-9 text-[#4f6dff]" />
          <h3 className="mt-4 text-xl font-black">No hay anuncios {view === "pending" ? "pendientes" : "todavía"}</h3>
        </div>
      ) : (
        <div className="mt-7 grid gap-5">
          {visible.map((submission) => (
            <article key={submission.id} className="grid border-2 border-black bg-white poster-shadow-sm lg:grid-cols-[1fr_auto]">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.08em]">
                  <ReviewStatusBadge status={submission.status} />
                  <span className="bg-[#b9f227] px-2.5 py-1 text-black">{opportunityCategoryLabels[submission.category]}</span>
                  <span className="text-black/40">Enviado {formatCreatedAt(submission.createdAt)}</span>
                </div>
                <h3 className="mt-3 text-2xl font-black tracking-[-0.025em]">{submission.title}</h3>
                <p className="mt-2 max-w-3xl leading-7 text-black/65">{submission.description}</p>

                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-black/75">
                  <span className="inline-flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 text-[#4f6dff]" />{submission.location}</span>
                  {submission.deadline ? <span className="inline-flex items-center gap-2"><CalendarDays aria-hidden="true" className="size-4 text-[#4f6dff]" />Hasta {formatDeadline(submission.deadline)}</span> : null}
                  {submission.compensation ? <span className="inline-flex items-center gap-2"><BriefcaseBusiness aria-hidden="true" className="size-4 text-[#4f6dff]" />{submission.compensation}</span> : null}
                  <a className="inline-flex items-center gap-2 hover:text-[#4f6dff]" href={`mailto:${submission.submitterEmail}`}><Mail aria-hidden="true" className="size-4" />{submission.submitterName}</a>
                </div>

                <p className="mt-4 border-l-4 border-[#f5bd24] pl-3 text-sm"><span className="font-black">Contacto público:</span> {submission.contact}</p>
                {submission.availability ? <p className="mt-2 text-sm text-black/60"><span className="font-bold text-black">Disponibilidad:</span> {submission.availability}</p> : null}
                {submission.skills.length ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">{submission.skills.map((skill) => <span key={skill} className="border border-black bg-[#fff8e8] px-2 py-1 text-[0.68rem] font-black uppercase">#{skill}</span>)}</div>
                ) : null}
              </div>

              {submission.status === "pending" ? (
                <div className="flex gap-2 border-t-2 border-black p-4 lg:min-w-[190px] lg:flex-col lg:justify-center lg:border-l-2 lg:border-t-0">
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
    </section>
  );
}

function ReviewStatusBadge({ status }: { status: OpportunityStatus }) {
  const styles = { pending: "bg-[#f5bd24] text-black", approved: "bg-black text-white", rejected: "bg-[#ff5b72] text-black" };
  const labels = { pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado" };
  return <span className={`px-2.5 py-1 ${styles[status]}`}>{labels[status]}</span>;
}

function formatDeadline(date: string) {
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));
}

function formatCreatedAt(value: string) {
  const iso = value.includes("T") ? value : value.replace(" ", "T");
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}Z`));
}
