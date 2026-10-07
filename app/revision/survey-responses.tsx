"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Inbox, Loader2, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

type SurveyResponse = {
  id: number;
  responseId: string;
  surveyVersion: number;
  answers: Record<string, unknown>;
  otherText: Record<string, unknown>;
  startedAt: string | null;
  completedAt: string;
  receivedAt: string;
};

type SurveyTester = {
  id: number;
  email: string;
  interest: "yes" | "maybe";
  consentAt: string;
  createdAt: string;
  updatedAt: string;
};

const answerOrder = [
  "q1_year",
  "q2_activity",
  "q3_channels",
  "q4_too_late",
  "q5_find_easy",
  "q6_check",
  "q7_attend",
  "q8_access",
  "q9_scope",
  "q10_types",
  "q11_information",
  "q12_features",
  "q13_barriers",
  "q14_impact",
  "q15_submit",
  "p1_contact",
  "p2_submission_help",
  "p3_review_time",
  "p4_reviewer",
  "q16_pilot",
  "q17_testing",
  "q18_comment",
];

function parseServerDate(value: string) {
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-ES");
}

function displayValue(value: unknown) {
  if (Array.isArray(value)) return value.join(" | ");
  if (value && typeof value === "object") return JSON.stringify(value);
  if (value === undefined || value === null || value === "") return "Sin respuesta";
  return String(value);
}

function csvCell(value: unknown) {
  return `"${displayValue(value).replaceAll('"', '""')}"`;
}

function downloadFile(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function SurveyResponses() {
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [testers, setTesters] = useState<SurveyTester[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [responseResult, testerResult] = await Promise.all([
        fetch("/api/survey", { cache: "no-store" }),
        fetch("/api/survey/testers", { cache: "no-store" }),
      ]);
      const responseBody = (await responseResult.json()) as { responses?: SurveyResponse[]; error?: string };
      const testerBody = (await testerResult.json()) as { testers?: SurveyTester[]; error?: string };
      if (!responseResult.ok) throw new Error(responseBody.error ?? "No se han podido cargar las respuestas.");
      if (!testerResult.ok) throw new Error(testerBody.error ?? "No se han podido cargar los contactos.");
      setResponses(responseBody.responses ?? []);
      setTesters(testerBody.testers ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se han podido cargar los datos de la encuesta.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/survey", { cache: "no-store" }),
      fetch("/api/survey/testers", { cache: "no-store" }),
    ])
      .then(async ([responseResult, testerResult]) => {
        const responseBody = (await responseResult.json()) as { responses?: SurveyResponse[]; error?: string };
        const testerBody = (await testerResult.json()) as { testers?: SurveyTester[]; error?: string };
        if (!responseResult.ok) throw new Error(responseBody.error ?? "No se han podido cargar las respuestas.");
        if (!testerResult.ok) throw new Error(testerBody.error ?? "No se han podido cargar los contactos.");
        if (active) {
          setResponses(responseBody.responses ?? []);
          setTesters(testerBody.testers ?? []);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "No se han podido cargar los datos de la encuesta.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function downloadResponses() {
    const extraKeys = Array.from(
      new Set(responses.flatMap((response) => Object.keys(response.answers).filter((key) => !answerOrder.includes(key)))),
    ).sort();
    const columns = [...answerOrder, ...extraKeys];
    const header = ["response_id", "survey_version", "received_at", "started_at", "completed_at", ...columns];
    const rows = responses.map((response) => [
      response.responseId,
      response.surveyVersion,
      response.receivedAt,
      response.startedAt ?? "",
      response.completedAt,
      ...columns.map((column) => response.answers[column]),
    ]);
    downloadFile(
      `csmv-notice-board-survey-raw-${new Date().toISOString().slice(0, 10)}.csv`,
      [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n"),
    );
  }

  function downloadTesters() {
    const header = ["email", "interest", "consent_at", "created_at", "updated_at"];
    const rows = testers.map((tester) => [
      tester.email,
      tester.interest,
      tester.consentAt,
      tester.createdAt,
      tester.updatedAt,
    ]);
    downloadFile(
      `csmv-notice-board-testers-${new Date().toISOString().slice(0, 10)}.csv`,
      [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n"),
    );
  }

  return (
    <section id="survey-responses" className="border-t-2 border-black bg-[#f2f4f8]">
      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-7 lg:px-10 lg:py-14">
        <div className="flex flex-col gap-6 border-b-2 border-black pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#4f6dff]">Datos para la propuesta</p>
            <h2 className="text-3xl font-black uppercase tracking-[-0.045em] sm:text-5xl">Respuestas de la encuesta</h2>
            <p className="mt-3 max-w-3xl leading-7 text-black/60">
              Cada respuesta tiene un identificador anónimo. Los correos de las personas voluntarias se guardan en una lista separada y no se vinculan con sus respuestas.
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={() => void loadData()} aria-label="Actualizar datos" disabled={loading}>
            <RefreshCw aria-hidden="true" className={loading ? "animate-spin" : ""} />
          </Button>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-black/55">
            <Loader2 aria-hidden="true" className="animate-spin" /> Cargando respuestas…
          </div>
        ) : error ? (
          <div className="my-8 border-2 border-black bg-[#ffd6dc] p-7 poster-shadow-sm">
            <h3 className="font-black">No se han podido abrir los datos</h3>
            <p className="mt-2 text-black/65">{error}</p>
            <Button className="mt-5 bg-black text-white" onClick={() => void loadData()}>Intentar de nuevo</Button>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-5 md:grid-cols-2">
              <article className="border-2 border-black bg-white p-6 poster-shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <FileText aria-hidden="true" className="size-7 text-[#4f6dff]" />
                    <span className="mt-4 block text-4xl font-black">{responses.length}</span>
                    <h3 className="mt-1 font-black uppercase">Respuestas anónimas</h3>
                  </div>
                  <Button className="border-2 border-black bg-[#4f6dff] text-white" onClick={downloadResponses} disabled={!responses.length}>
                    <Download aria-hidden="true" /> Exportar datos brutos
                  </Button>
                </div>
              </article>
              <article className="border-2 border-black bg-[#b9f227] p-6 poster-shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Users aria-hidden="true" className="size-7" />
                    <span className="mt-4 block text-4xl font-black">{testers.length}</span>
                    <h3 className="mt-1 font-black uppercase">Voluntarios para pruebas</h3>
                  </div>
                  <Button className="border-2 border-black bg-black text-white" onClick={downloadTesters} disabled={!testers.length}>
                    <Download aria-hidden="true" /> Exportar correos
                  </Button>
                </div>
              </article>
            </div>

            <div className="mt-9">
              <h3 className="text-2xl font-black uppercase tracking-[-0.035em]">Datos brutos por identificador</h3>
              {responses.length === 0 ? (
                <div className="mt-5 border-2 border-black bg-white p-8 text-center poster-shadow-sm">
                  <Inbox aria-hidden="true" className="mx-auto size-9 text-[#8a7445]" />
                  <p className="mt-4 font-bold">Todavía no hay respuestas.</p>
                </div>
              ) : (
                <div className="mt-5 grid gap-4">
                  {responses.map((response) => (
                    <article key={response.id} className="border-2 border-black bg-white poster-shadow-sm">
                      <div className="grid gap-4 border-b-2 border-black p-5 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                        <div>
                          <span className="text-xs font-black uppercase tracking-[0.1em] text-[#4f6dff]">ID anónimo</span>
                          <strong className="mt-1 block text-xl">{response.responseId}</strong>
                        </div>
                        <div className="text-sm text-black/65">
                          <span className="block">Recibida: {parseServerDate(response.receivedAt)}</span>
                          <span className="block">Versión: {response.surveyVersion}</span>
                        </div>
                        <div className="grid gap-1 text-sm">
                          <span><strong>Año:</strong> {displayValue(response.answers.q1_year)}</span>
                          <span><strong>Uso semanal:</strong> {displayValue(response.answers.q6_check)}</span>
                          <span><strong>Piloto:</strong> {displayValue(response.answers.q16_pilot)}</span>
                        </div>
                      </div>
                      <details className="p-5">
                        <summary className="cursor-pointer font-black uppercase">Ver respuesta completa</summary>
                        <pre className="mt-4 max-h-[520px] overflow-auto border-2 border-black bg-[#111318] p-4 text-xs leading-6 text-white">{JSON.stringify(
                          {
                            responseId: response.responseId,
                            surveyVersion: response.surveyVersion,
                            receivedAt: response.receivedAt,
                            startedAt: response.startedAt,
                            completedAt: response.completedAt,
                            answers: response.answers,
                            otherText: response.otherText,
                          },
                          null,
                          2,
                        )}</pre>
                      </details>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-12">
              <h3 className="text-2xl font-black uppercase tracking-[-0.035em]">Lista separada de voluntarios</h3>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-black/60">
                Utiliza estos correos únicamente para invitar a pruebas de CSMV Notice Board, tal como se explica en el consentimiento de la encuesta.
              </p>
              {testers.length === 0 ? (
                <div className="mt-5 border-2 border-black bg-white p-7 text-black/55">Todavía no hay voluntarios.</div>
              ) : (
                <div className="mt-5 overflow-x-auto border-2 border-black bg-white poster-shadow-sm">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead className="bg-black text-white">
                      <tr>
                        <th className="p-4">Correo</th>
                        <th className="p-4">Interés</th>
                        <th className="p-4">Consentimiento</th>
                        <th className="p-4">Última actualización</th>
                      </tr>
                    </thead>
                    <tbody>
                      {testers.map((tester) => (
                        <tr key={tester.id} className="border-t border-black/20">
                          <td className="p-4 font-semibold">{tester.email}</td>
                          <td className="p-4">{tester.interest === "yes" ? "Sí" : "Quizá"}</td>
                          <td className="p-4">{parseServerDate(tester.consentAt)}</td>
                          <td className="p-4">{parseServerDate(tester.updatedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
