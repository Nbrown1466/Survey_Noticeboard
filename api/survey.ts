import {
  anonymousResponseId,
  ensureSchema,
  getSql,
  json,
  readJson,
  RequestError,
  requireReviewKey,
  surveyPayloadSchema,
} from "./_survey";

const handler = {
  async fetch(request: Request) {
    if (request.method === "POST") return saveResponse(request);
    if (request.method === "GET") return listResponses(request);
    return json({ error: "Método no permitido." }, 405, { allow: "GET, POST" });
  },
};

export default handler;

async function saveResponse(request: Request) {
  try {
    const payload = surveyPayloadSchema.safeParse(await readJson(request, 64 * 1024));
    if (!payload.success) {
      return json({ error: "Revisa las preguntas obligatorias e inténtalo de nuevo." }, 400);
    }
    await ensureSchema();
    const sql = getSql();
    const answers = JSON.stringify(payload.data.answers);
    const otherText = JSON.stringify(payload.data.otherText);
    const rows = (await sql`
      INSERT INTO survey_responses (
        submission_token, survey_version, answers, other_text, started_at, completed_at
      ) VALUES (
        ${payload.data.submissionToken}::uuid,
        ${payload.data.version},
        ${answers}::jsonb,
        ${otherText}::jsonb,
        ${payload.data.startedAt},
        ${payload.data.completedAt}
      )
      ON CONFLICT (submission_token)
      DO UPDATE SET submission_token = EXCLUDED.submission_token
      RETURNING id
    `) as Array<{ id: number | string | bigint }>;
    return json({ responseId: anonymousResponseId(rows[0].id) }, 201);
  } catch (error) {
    if (error instanceof RequestError) {
      return json(
        { error: error.message === "too_large" ? "La respuesta es demasiado grande." : "La respuesta no tiene un formato válido." },
        error.status,
      );
    }
    console.error("Unable to save Vercel survey response", error);
    return json({ error: "No hemos podido guardar la respuesta. Inténtalo de nuevo." }, 503);
  }
}

async function listResponses(request: Request) {
  const authorizationError = requireReviewKey(request);
  if (authorizationError) return authorizationError;
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, survey_version, answers, other_text, started_at, completed_at, received_at
      FROM survey_responses
      ORDER BY id DESC
      LIMIT 500
    `) as Array<{
      id: number | string | bigint;
      survey_version: number;
      answers: Record<string, unknown>;
      other_text: Record<string, unknown>;
      started_at: string | null;
      completed_at: string;
      received_at: string;
    }>;
    return json({
      responses: rows.map((row) => ({
        id: Number(row.id),
        responseId: anonymousResponseId(row.id),
        surveyVersion: row.survey_version,
        answers: row.answers,
        otherText: row.other_text,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        receivedAt: row.received_at,
      })),
    });
  } catch (error) {
    console.error("Unable to list Vercel survey responses", error);
    return json({ error: "No se han podido cargar las respuestas." }, 503);
  }
}
