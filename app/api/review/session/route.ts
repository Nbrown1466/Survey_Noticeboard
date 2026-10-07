import { z } from "zod";
import { isValidReviewKey, REVIEW_COOKIE, reviewSessionToken } from "@/lib/review-auth";

const loginSchema = z.object({ key: z.string().min(1).max(500) });

export async function POST(request: Request) {
  if (!process.env.REVIEW_KEY) {
    return Response.json({ error: "El acceso de revisión no está configurado." }, { status: 503 });
  }
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isValidReviewKey(parsed.data.key.trim())) {
    return Response.json({ error: "Clave de revisión no válida." }, { status: 401 });
  }
  const response = Response.json({ ok: true });
  response.headers.append(
    "set-cookie",
    `${REVIEW_COOKIE}=${reviewSessionToken()}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 12}`,
  );
  return response;
}

export async function DELETE() {
  const response = Response.json({ ok: true });
  response.headers.append("set-cookie", `${REVIEW_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return response;
}

export const dynamic = "force-dynamic";
