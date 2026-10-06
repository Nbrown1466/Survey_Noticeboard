import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export async function GET(request: Request) {
  const id = Number(new URL(request.url).pathname.split("/").pop());
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });

  const [submission] = await getDb()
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
  if (submission.status !== "approved" && !(await getChatGPTUser())) {
    return new Response("Not found", { status: 404 });
  }
  if (!env.BUCKET) return new Response("Media unavailable", { status: 503 });

  const object = await env.BUCKET.get(submission.thumbnailValue);
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("x-content-type-options", "nosniff");
  headers.set(
    "cache-control",
    submission.status === "approved" ? "public, max-age=3600" : "private, no-store",
  );
  return new Response(object.body, { headers });
}
