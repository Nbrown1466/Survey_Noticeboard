import { env } from "cloudflare:workers";
import { z } from "zod";
import { getChatGPTUser } from "@/app/chatgpt-auth";

const allowedAnswerIds = new Set([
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
]);

const requiredAnswerIds = [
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
  "q16_pilot",
  "q17_testing",
] as const;

const promoterAnswerIds = ["p1_contact", "p2_submission_help", "p3_review_time", "p4_reviewer"] as const;

const answerValueSchema = z.union([
  z.string().max(600),
  z.array(z.string().max(100)).max(12),
  z.record(z.string().max(60), z.string().max(60)),
]);

const payloadSchema = z
  .object({
    version: z.literal(1),
    submissionToken: z.string().uuid(),
    answers: z.record(z.string().max(60), answerValueSchema),
    otherText: z.record(z.string().max(60), z.string().trim().max(120)).default({}),
    startedAt: z.string().datetime().nullable(),
    completedAt: z.string().datetime(),
  })
  .strict()
  .superRefine((value, context) => {
    const answerIds = Object.keys(value.answers);
    for (const id of answerIds) {
      if (!allowedAnswerIds.has(id)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["answers", id], message: "Unknown answer." });
      }
    }

    for (const id of requiredAnswerIds) {
      if (!(id in value.answers)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["answers", id], message: "Required answer missing." });
      }
    }

    const promoterBranch = ["probably_not", "not_sure", "probably_would", "definitely_would"].includes(
      String(value.answers.q15_submit ?? ""),
    );
    if (promoterBranch) {
      for (const id of promoterAnswerIds) {
        if (!(id in value.answers)) {
          context.addIssue({ code: z.ZodIssueCode.custom, path: ["answers", id], message: "Required answer missing." });
        }
      }
    }

    const maximums: Record<string, number> = {
      q2_activity: 6,
      q3_channels: 3,
      q8_access: 2,
      q10_types: 4,
      q11_information: 5,
      q12_features: 4,
      q13_barriers: 3,
      p2_submission_help: 3,
    };
    for (const [id, maximum] of Object.entries(maximums)) {
      const answer = value.answers[id];
      if (Array.isArray(answer) && answer.length > maximum) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["answers", id],
          message: `Choose no more than ${maximum} answers.`,
        });
      }
    }

    const impact = value.answers.q14_impact;
    const impactRows = ["discover", "attendance", "audience", "school_awareness", "city_scene"];
    if (
      !impact ||
      Array.isArray(impact) ||
      typeof impact !== "object" ||
      impactRows.some((row) => !["1", "2", "3", "4", "5"].includes(String(impact[row] ?? "")))
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["answers", "q14_impact"],
        message: "Every impact statement needs an answer.",
      });
    }
  });

type StoredSurveyRow = {
  id: number;
  survey_version: number;
  answers: string;
  other_text: string;
  started_at: string | null;
  completed_at: string;
  received_at: string;
};

function responseId(id: number) {
  return `CSMV-${String(id).padStart(6, "0")}`;
}

function parseRecord(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > 64 * 1024) {
      return Response.json({ error: "La respuesta es demasiado grande." }, { status: 413 });
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(body);
    } catch {
      return Response.json({ error: "La respuesta no tiene un formato válido." }, { status: 400 });
    }

    const result = payloadSchema.safeParse(parsedBody);
    if (!result.success) {
      return Response.json({ error: "Revisa las preguntas obligatorias e inténtalo de nuevo." }, { status: 400 });
    }

    if (!env.DB) {
      return Response.json({ error: "El guardado de respuestas no está disponible ahora mismo." }, { status: 503 });
    }

    const row = await env.DB.prepare(
      `INSERT INTO survey_responses (
        submission_token,
        survey_version,
        answers,
        other_text,
        started_at,
        completed_at
      ) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(submission_token) DO UPDATE SET submission_token = excluded.submission_token
      RETURNING id`,
    )
      .bind(
        result.data.submissionToken,
        result.data.version,
        JSON.stringify(result.data.answers),
        JSON.stringify(result.data.otherText),
        result.data.startedAt,
        result.data.completedAt,
      )
      .first<{ id: number }>();

    if (!row) throw new Error("Survey insert did not return an id");

    return Response.json({ responseId: responseId(row.id) }, { status: 201 });
  } catch (error) {
    console.error("Unable to save survey response", error);
    return Response.json(
      { error: "No hemos podido guardar la respuesta. Inténtalo de nuevo." },
      { status: 503 },
    );
  }
}

export async function GET() {
  const reviewer = await getChatGPTUser();
  if (!reviewer) {
    return Response.json({ error: "Inicia sesión para consultar las respuestas." }, { status: 401 });
  }

  try {
    if (!env.DB) {
      return Response.json({ error: "Las respuestas no están disponibles ahora mismo." }, { status: 503 });
    }

    const query = await env.DB.prepare(
      `SELECT
        id,
        survey_version,
        answers,
        other_text,
        started_at,
        completed_at,
        received_at
      FROM survey_responses
      ORDER BY id DESC
      LIMIT 500`,
    ).all<StoredSurveyRow>();

    return Response.json(
      {
        responses: query.results.map((row) => ({
          id: row.id,
          responseId: responseId(row.id),
          surveyVersion: row.survey_version,
          answers: parseRecord(row.answers),
          otherText: parseRecord(row.other_text),
          startedAt: row.started_at,
          completedAt: row.completed_at,
          receivedAt: row.received_at,
        })),
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Unable to load survey responses", error);
    return Response.json({ error: "No se han podido cargar las respuestas." }, { status: 503 });
  }
}
