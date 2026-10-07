import {
  ensureSchema,
  getSql,
  json,
  readJson,
  RequestError,
  requireReviewKey,
  testerPayloadSchema,
} from "../_survey";

const handler = {
  async fetch(request: Request) {
    if (request.method === "POST") return saveTester(request);
    if (request.method === "GET") return listTesters(request);
    return json({ error: "Método no permitido." }, 405, { allow: "GET, POST" });
  },
};

export default handler;

async function saveTester(request: Request) {
  try {
    const payload = testerPayloadSchema.safeParse(await readJson(request, 8 * 1024));
    if (!payload.success) {
      return json(
        { error: "Introduce un correo válido y confirma que podemos usarlo para las pruebas." },
        400,
      );
    }
    await ensureSchema();
    const sql = getSql();
    const email = payload.data.email.toLocaleLowerCase("en");
    await sql`
      INSERT INTO survey_testers (email, interest, consent_at)
      VALUES (${email}, ${payload.data.interest}, ${payload.data.consentAt})
      ON CONFLICT (email)
      DO UPDATE SET
        interest = EXCLUDED.interest,
        consent_at = EXCLUDED.consent_at,
        updated_at = NOW()
    `;
    return json({ saved: true }, 201);
  } catch (error) {
    if (error instanceof RequestError) {
      return json(
        { error: error.message === "too_large" ? "La solicitud es demasiado grande." : "Los datos de contacto no tienen un formato válido." },
        error.status,
      );
    }
    console.error("Unable to save Vercel survey tester", error);
    return json({ error: "No hemos podido guardar el correo. Inténtalo de nuevo." }, 503);
  }
}

async function listTesters(request: Request) {
  const authorizationError = requireReviewKey(request);
  if (authorizationError) return authorizationError;
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, email, interest, consent_at, created_at, updated_at
      FROM survey_testers
      ORDER BY id DESC
      LIMIT 500
    `) as Array<{
      id: number | string | bigint;
      email: string;
      interest: "yes" | "maybe";
      consent_at: string;
      created_at: string;
      updated_at: string;
    }>;
    return json({
      testers: rows.map((row) => ({
        id: Number(row.id),
        email: row.email,
        interest: row.interest,
        consentAt: row.consent_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  } catch (error) {
    console.error("Unable to list Vercel survey testers", error);
    return json({ error: "No se han podido cargar los contactos." }, 503);
  }
}
