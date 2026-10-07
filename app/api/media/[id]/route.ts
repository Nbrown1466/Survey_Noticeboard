import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { isReviewer } from "@/lib/review-auth";

export async function GET(request: Request) {
  const id = Number(new URL(request.url).pathname.split("/").pop());
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });

  const [submission] = await (await getDb())
    .select({
      status: eventSubmissions.status,
      thumbnailType: eventSubmissions.thumbnailType,
      thumbnailValue: eventSubmissions.thumbnailValue,
    })
    .from(eventSubmissions)
    .where(eq(eventSubmissions.id, id))
    .limit(1);

  if (!submission || submission.thumbnailType !== "custom") {
    return new Response("Not found", { status: 404 });
  }
  if (submission.status === "rejected") {
    return new Response("Not found", { status: 404 });
  }
  if (submission.status !== "approved" && !(await isReviewer(request))) {
    return new Response("Not found", { status: 404 });
  }
  const object = await fetch(submission.thumbnailValue, { cache: "no-store" });
  if (!object.ok || !object.body) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  headers.set("content-type", object.headers.get("content-type") ?? "application/octet-stream");
  headers.set("x-content-type-options", "nosniff");
  headers.set(
    "cache-control",
    submission.status === "approved" ? "public, max-age=3600" : "private, no-store",
  );
  return new Response(object.body, { headers });
}

export const dynamic = "force-dynamic";
