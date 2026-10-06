import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { getChatGPTUser } from "@/app/chatgpt-auth";

const reviewSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["approved", "rejected"]),
});

async function requireReviewer() {
  const user = await getChatGPTUser();
  if (!user) {
    return Response.json({ error: "Inicia sesión para revisar propuestas." }, { status: 401 });
  }
  return user;
}

export async function GET() {
  const reviewer = await requireReviewer();
  if (reviewer instanceof Response) return reviewer;

  try {
    const rows = await getDb()
      .select()
      .from(eventSubmissions)
      .orderBy(desc(eventSubmissions.createdAt), desc(eventSubmissions.id))
      .limit(100);
    return Response.json({ submissions: rows.map(safeSubmission) });
  } catch (error) {
    console.error("Unable to load moderation queue", error);
    return Response.json(
      { error: "No se ha podido cargar la cola de revisión." },
      { status: 503 },
    );
  }
}

export async function PATCH(request: Request) {
  const reviewer = await requireReviewer();
  if (reviewer instanceof Response) return reviewer;

  try {
    const result = reviewSchema.safeParse(await request.json());
    if (!result.success) {
      return Response.json({ error: "Acción no válida." }, { status: 400 });
    }

    const [updated] = await getDb()
      .update(eventSubmissions)
      .set({ status: result.data.status, reviewedAt: sql`CURRENT_TIMESTAMP` })
      .where(and(eq(eventSubmissions.id, result.data.id), eq(eventSubmissions.status, "pending")))
      .returning();

    if (!updated) {
      return Response.json({ error: "La propuesta ya se ha revisado o no existe." }, { status: 409 });
    }
    return Response.json({ submission: safeSubmission(updated) });
  } catch (error) {
    console.error("Unable to update moderation queue", error);
    return Response.json(
      { error: "No se ha podido guardar la revisión." },
      { status: 503 },
    );
  }
}

function safeSubmission<T extends { thumbnailType: "preset" | "custom"; thumbnailValue: string }>(row: T) {
  return {
    ...row,
    thumbnailValue: row.thumbnailType === "custom" ? "" : row.thumbnailValue,
  };
}
