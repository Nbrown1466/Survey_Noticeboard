import { and, asc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { eventSubmissionSchema } from "@/lib/event-validation";
import { currentValenciaDate } from "@/lib/date";

function storageMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Error desconocido";
  return message.includes("no such table")
    ? "La agenda todavía se está preparando. Inténtalo de nuevo en unos minutos."
    : "No hemos podido guardar la propuesta. Inténtalo de nuevo.";
}

export async function GET() {
  try {
    const today = currentValenciaDate();
    const rows = await getDb()
      .select()
      .from(eventSubmissions)
      .where(
        and(
          eq(eventSubmissions.status, "approved"),
          gte(eventSubmissions.eventDate, today),
        ),
      )
      .orderBy(asc(eventSubmissions.eventDate), asc(eventSubmissions.eventTime));

    return Response.json({
      events: rows.map((row) => ({
        id: `student-${row.id}`,
        title: row.title,
        description: row.description,
        date: row.eventDate,
        time: row.eventTime,
        venue: row.venue,
        city: row.city,
        genre: row.genre,
        origin: "student",
        url: row.eventUrl ?? undefined,
        sourceLabel: "Propuesta aprobada",
      })),
    });
  } catch (error) {
    console.error("Unable to load approved event submissions", error);
    return Response.json({ events: [], unavailable: true });
  }
}

export async function POST(request: Request) {
  try {
    const result = eventSubmissionSchema.safeParse(await request.json());
    if (!result.success) {
      return Response.json(
        { error: "Revisa los campos marcados y vuelve a intentarlo." },
        { status: 400 },
      );
    }

    const today = currentValenciaDate();
    if (result.data.date < today) {
      return Response.json(
        { error: "La fecha del evento debe ser futura." },
        { status: 400 },
      );
    }

    const [submission] = await getDb()
      .insert(eventSubmissions)
      .values({
        title: result.data.title,
        description: result.data.description,
        eventDate: result.data.date,
        eventTime: result.data.time,
        venue: result.data.venue,
        city: result.data.city,
        genre: result.data.genre,
        eventUrl: result.data.url || null,
        submitterName: result.data.submitterName,
        submitterEmail: result.data.submitterEmail,
      })
      .returning({ id: eventSubmissions.id, status: eventSubmissions.status });

    return Response.json({ submission }, { status: 201 });
  } catch (error) {
    console.error("Unable to save event submission", error);
    return Response.json({ error: storageMessage(error) }, { status: 503 });
  }
}
