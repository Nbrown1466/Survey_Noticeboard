import { timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";

const allowedAnswerIds = new Set([
  "q1_year", "q2_activity", "q3_channels", "q4_too_late", "q5_find_easy",
  "q6_check", "q7_attend", "q8_access", "q9_scope", "q10_types",
  "q11_information", "q12_features", "q13_barriers", "q14_impact", "q15_submit",
  "p1_contact", "p2_submission_help", "p3_review_time", "p4_reviewer",
  "q16_pilot", "q17_testing", "q18_comment",
]);

const requiredAnswerIds = [
  "q1_year", "q2_activity", "q3_channels", "q4_too_late", "q5_find_easy",
  "q6_check", "q7_attend", "q8_access", "q9_scope", "q10_types",
  "q11_information", "q12_features", "q13_barriers", "q14_impact", "q15_submit",
  "q16_pilot", "q17_testing",
] as const;

const promoterAnswerIds = ["p1_contact", "p2_submission_help", "p3_review_time", "p4_reviewer"] as const;

const answerValueSchema = z.union([
  z.string().max(600),
  z.array(z.string().max(100)).max(12),
  z.record(z.string().max(60), z.string().max(60)),
]);

export const surveyPayloadSchema = z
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
    for (const id of Object.keys(value.answers)) {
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

export const testerPayloadSchema = z
  .object({
    email: z.string().trim().email().max(160),
    interest: z.enum(["yes", "maybe"]),
    consent: z.literal(true),
    consentAt: z.string().datetime(),
  })
  .strict();

let sqlClient: ReturnType<typeof neon> | null = null;
let schemaPromise: Promise<void> | null = null;

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not configured");
  sqlClient ??= neon(databaseUrl);
  return sqlClient;
}

export function ensureSchema() {
  schemaPromise ??= (async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS survey_responses (
        id BIGSERIAL PRIMARY KEY,
        submission_token UUID NOT NULL UNIQUE,
        survey_version INTEGER NOT NULL DEFAULT 1,
        answers JSONB NOT NULL,
        other_text JSONB NOT NULL DEFAULT '{}'::jsonb,
        started_at TEXT,
        completed_at TEXT NOT NULL,
        received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS survey_testers (
        id BIGSERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        interest TEXT NOT NULL CHECK (interest IN ('yes', 'maybe')),
        consent_at TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  })();
  return schemaPromise;
}

export function anonymousResponseId(id: number | string | bigint) {
  return `CSMV-${String(id).padStart(6, "0")}`;
}

export function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store", ...extraHeaders },
  });
}

export async function readJson(request: Request, maximumBytes: number) {
  const body = await request.text();
  if (body.length > maximumBytes) throw new RequestError("too_large", 413);
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new RequestError("invalid_json", 400);
  }
}

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function requireReviewKey(request: Request) {
  const expected = process.env.REVIEW_KEY;
  if (!expected) return json({ error: "El acceso de revisión no está configurado." }, 503);
  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  if (
    expectedBuffer.length !== suppliedBuffer.length ||
    !timingSafeEqual(expectedBuffer, suppliedBuffer)
  ) {
    return json({ error: "Clave de revisión no válida." }, 401);
  }
  return null;
}

