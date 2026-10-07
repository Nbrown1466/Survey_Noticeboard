import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { requireReviewer as requireReviewKey } from "@/lib/review-auth";

const reviewSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["approved", "rejected"]),
});


export async function GET(request: Request) {
  const denied = await requireReviewKey(request);
  if (denied) return denied;

  try {
    const rows = await (await getDb())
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
  const denied = await requireReviewKey(request);
  if (denied) return denied;

  try {
    const result = reviewSchema.safeParse(await request.json());
    if (!result.success) {
      return Response.json({ error: "Acción no válida." }, { status: 400 });
    }

    const [updated] = await (await getDb())
      .update(eventSubmissions)
      .set({ status: result.data.status, reviewedAt: sql`(now() AT TIME ZONE 'utc')::text` })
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

export const dynamic = "force-dynamic";
