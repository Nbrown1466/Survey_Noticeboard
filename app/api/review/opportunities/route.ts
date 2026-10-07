import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireReviewer as requireReviewKey } from "@/lib/review-auth";
import { getDb } from "@/db";
import { opportunitySubmissions } from "@/db/schema";
import { parseOpportunitySkills } from "@/lib/opportunities";

const reviewSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["approved", "rejected"]),
});

const deleteSchema = z.object({ id: z.number().int().positive() });


export async function GET(request: Request) {
  const denied = await requireReviewKey(request);
  if (denied) return denied;

  try {
    const rows = await (await getDb())
      .select()
      .from(opportunitySubmissions)
      .orderBy(desc(opportunitySubmissions.createdAt), desc(opportunitySubmissions.id))
      .limit(200);
    return Response.json({ submissions: rows.map(safeSubmission) });
  } catch (error) {
    console.error("Unable to load opportunity moderation queue", error);
    return Response.json(
      { error: "No se ha podido cargar la cola de anuncios." },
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
      .update(opportunitySubmissions)
      .set({ status: result.data.status, reviewedAt: sql`(now() AT TIME ZONE 'utc')::text` })
      .where(
        and(
          eq(opportunitySubmissions.id, result.data.id),
          eq(opportunitySubmissions.status, "pending"),
        ),
      )
      .returning();

    if (!updated) {
      return Response.json({ error: "El anuncio ya se ha revisado o no existe." }, { status: 409 });
    }
    return Response.json({ submission: safeSubmission(updated) });
  } catch (error) {
    console.error("Unable to update opportunity moderation queue", error);
    return Response.json(
      { error: "No se ha podido guardar la revisión." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: Request) {
  const denied = await requireReviewKey(request);
  if (denied) return denied;

  try {
    const result = deleteSchema.safeParse(await request.json());
    if (!result.success) {
      return Response.json({ error: "Acción no válida." }, { status: 400 });
    }

    const [deleted] = await (await getDb())
      .delete(opportunitySubmissions)
      .where(eq(opportunitySubmissions.id, result.data.id))
      .returning({ id: opportunitySubmissions.id });

    if (!deleted) {
      return Response.json({ error: "El anuncio no existe." }, { status: 404 });
    }
    return Response.json({ deleted });
  } catch (error) {
    console.error("Unable to delete opportunity submission", error);
    return Response.json({ error: "No se ha podido borrar el anuncio." }, { status: 503 });
  }
}

function safeSubmission<T extends { skills: string }>(row: T) {
  return { ...row, skills: parseOpportunitySkills(row.skills) };
}

export const dynamic = "force-dynamic";
