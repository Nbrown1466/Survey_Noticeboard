import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const REVIEW_COOKIE = "agenda_review";

function reviewKey() {
  return process.env.REVIEW_KEY || "";
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Value stored in the session cookie: derived from REVIEW_KEY, never the key itself. */
export function reviewSessionToken() {
  return createHmac("sha256", reviewKey()).update("agenda-review-session-v1").digest("hex");
}

export function isValidReviewKey(supplied: string) {
  const expected = reviewKey();
  return Boolean(expected) && safeEqual(supplied, expected);
}

/** True when the request carries the review password (Bearer header) or a valid review cookie. */
export async function isReviewer(request?: Request) {
  if (!reviewKey()) return false;
  const authorization = request?.headers.get("authorization") ?? "";
  if (authorization.startsWith("Bearer ") && isValidReviewKey(authorization.slice(7))) return true;
  const cookie = (await cookies()).get(REVIEW_COOKIE)?.value ?? "";
  return Boolean(cookie) && safeEqual(cookie, reviewSessionToken());
}

export async function requireReviewer(request: Request, message = "Introduce la clave de revisión.") {
  if (!reviewKey()) {
    return Response.json({ error: "El acceso de revisión no está configurado." }, { status: 503 });
  }
  if (!(await isReviewer(request))) {
    return Response.json({ error: message }, { status: 401 });
  }
  return null;
}
