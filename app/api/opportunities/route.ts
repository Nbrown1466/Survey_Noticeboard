import { and, desc, eq, gte, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import { opportunitySubmissions } from "@/db/schema";
import { currentValenciaDate } from "@/lib/date";
import { parseOpportunitySkills } from "@/lib/opportunities";
import { opportunitySubmissionSchema } from "@/lib/opportunity-validation";

function storageMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Error desconocido";
  return message.includes("does not exist")
    ? "El Tablón de músicos todavía se está preparando. Inténtalo de nuevo en unos minutos."
    : "No hemos podido guardar el anuncio. Inténtalo de nuevo.";
}

export async function GET() {
  try {
    const today = currentValenciaDate();
    const rows = await (await getDb())
      .select({
        id: opportunitySubmissions.id,
        title: opportunitySubmissions.title,
        category: opportunitySubmissions.category,
        skills: opportunitySubmissions.skills,
        description: opportunitySubmissions.description,
        contact: opportunitySubmissions.contact,
        compensation: opportunitySubmissions.compensation,
        location: opportunitySubmissions.location,
        availability: opportunitySubmissions.availability,
        deadline: opportunitySubmissions.deadline,
        createdAt: opportunitySubmissions.createdAt,
      })
      .from(opportunitySubmissions)
      .where(
        and(
          eq(opportunitySubmissions.status, "approved"),
          or(isNull(opportunitySubmissions.deadline), gte(opportunitySubmissions.deadline, today)),
        ),
      )
      .orderBy(desc(opportunitySubmissions.createdAt), desc(opportunitySubmissions.id))
      .limit(200);

    return Response.json({
      opportunities: rows.map((row) => ({
        ...row,
        skills: parseOpportunitySkills(row.skills),
        compensation: row.compensation || undefined,
        availability: row.availability || undefined,
        deadline: row.deadline || undefined,
      })),
    });
  } catch (error) {
    console.error("Unable to load approved opportunity submissions", error);
    return Response.json({ opportunities: [], unavailable: true }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const result = opportunitySubmissionSchema.safeParse(await request.json());
    if (!result.success) {
      return Response.json(
        { error: "Revisa los campos marcados y vuelve a intentarlo." },
        { status: 400 },
      );
    }

    if (result.data.deadline && result.data.deadline < currentValenciaDate()) {
      return Response.json(
        { error: "La fecha límite no puede estar en el pasado." },
        { status: 400 },
      );
    }

    const [submission] = await (await getDb())
      .insert(opportunitySubmissions)
      .values({
        title: result.data.title,
        category: result.data.category,
        skills: JSON.stringify(result.data.skills),
        description: result.data.description,
        contact: result.data.contact,
        compensation: result.data.compensation || null,
        location: result.data.location,
        availability: result.data.availability || null,
        deadline: result.data.deadline || null,
        submitterName: result.data.submitterName,
        submitterEmail: result.data.submitterEmail,
      })
      .returning({ id: opportunitySubmissions.id, status: opportunitySubmissions.status });

    return Response.json({ submission }, { status: 201 });
  } catch (error) {
    console.error("Unable to save opportunity submission", error);
    return Response.json({ error: storageMessage(error) }, { status: 503 });
  }
}

export const dynamic = "force-dynamic";
