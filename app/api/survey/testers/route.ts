import { env } from "cloudflare:workers";
import { z } from "zod";
import { getChatGPTUser } from "@/app/chatgpt-auth";

const testerSchema = z
  .object({
    email: z.string().trim().email().max(160),
    interest: z.enum(["yes", "maybe"]),
    consent: z.literal(true),
    consentAt: z.string().datetime(),
  })
  .strict();

type StoredTesterRow = {
  id: number;
  email: string;
  interest: "yes" | "maybe";
  consent_at: string;
  created_at: string;
  updated_at: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > 8 * 1024) {
      return Response.json({ error: "La solicitud es demasiado grande." }, { status: 413 });
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(body);
    } catch {
      return Response.json({ error: "Los datos de contacto no tienen un formato válido." }, { status: 400 });
    }

    const result = testerSchema.safeParse(parsedBody);
    if (!result.success) {
      return Response.json(
        { error: "Introduce un correo válido y confirma que podemos usarlo para las pruebas." },
        { status: 400 },
      );
    }

    if (!env.DB) {
      return Response.json({ error: "El registro para las pruebas no está disponible ahora mismo." }, { status: 503 });
    }

    const email = result.data.email.toLocaleLowerCase("en");
    const row = await env.DB.prepare(
      `INSERT INTO survey_testers (email, interest, consent_at)
      VALUES (?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        interest = excluded.interest,
        consent_at = excluded.consent_at,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id`,
    )
      .bind(email, result.data.interest, result.data.consentAt)
      .first<{ id: number }>();

    if (!row) throw new Error("Tester insert did not return an id");
    return Response.json({ saved: true }, { status: 201 });
  } catch (error) {
    console.error("Unable to save survey tester", error);
    return Response.json(
      { error: "No hemos podido guardar el correo. Inténtalo de nuevo." },
      { status: 503 },
    );
  }
}

export async function GET() {
  const reviewer = await getChatGPTUser();
  if (!reviewer) {
    return Response.json({ error: "Inicia sesión para consultar los contactos." }, { status: 401 });
  }

  try {
    if (!env.DB) {
      return Response.json({ error: "Los contactos no están disponibles ahora mismo." }, { status: 503 });
    }

    const query = await env.DB.prepare(
      `SELECT id, email, interest, consent_at, created_at, updated_at
      FROM survey_testers
      ORDER BY id DESC
      LIMIT 500`,
    ).all<StoredTesterRow>();

    return Response.json(
      {
        testers: query.results.map((row) => ({
          id: row.id,
          email: row.email,
          interest: row.interest,
          consentAt: row.consent_at,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Unable to load survey testers", error);
    return Response.json({ error: "No se han podido cargar los contactos." }, { status: 503 });
  }
}
