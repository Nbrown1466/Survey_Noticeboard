import { del, put } from "@vercel/blob";
import { and, asc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { eventSubmissions } from "@/db/schema";
import { eventSubmissionSchema, type EventSubmissionInput } from "@/lib/event-validation";
import { currentValenciaDate } from "@/lib/date";
import { presetThumbnailUrl, type EventTag } from "@/lib/events-v2";

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
const allowedImageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function storageMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Error desconocido";
  return message.includes("does not exist")
    ? "La cartelera todavía se está preparando. Inténtalo de nuevo en unos minutos."
    : "No hemos podido guardar el bolo. Inténtalo de nuevo.";
}

function parseStoredTags(value: string): EventTag[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? (parsed.filter((tag) => typeof tag === "string") as EventTag[]) : [];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    const today = currentValenciaDate();
    const rows = await (await getDb())
      .select()
      .from(eventSubmissions)
      .where(and(eq(eventSubmissions.status, "approved"), gte(eventSubmissions.eventDate, today)))
      .orderBy(
        asc(eventSubmissions.eventDate),
        asc(eventSubmissions.eventTime),
        asc(eventSubmissions.id),
      );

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
        tags: parseStoredTags(row.tags),
        origin: "student",
        url: row.eventUrl ?? undefined,
        sourceLabel: "Bolo estudiantil",
        thumbnailUrl:
          row.thumbnailType === "custom"
            ? `/api/media/${row.id}`
            : presetThumbnailUrl(row.thumbnailValue),
      })),
    });
  } catch (error) {
    console.error("Unable to load approved event submissions", error);
    return Response.json({ events: [], unavailable: true }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let uploadedObjectKey: string | null = null;
  try {
    const { payload, thumbnailFile, thumbnailMode } = await readSubmission(request);
    const result = eventSubmissionSchema.safeParse(payload);
    if (!result.success) {
      return Response.json(
        { error: "Revisa los campos marcados y vuelve a intentarlo." },
        { status: 400 },
      );
    }

    const today = currentValenciaDate();
    if (result.data.date < today) {
      return Response.json({ error: "La fecha del evento debe ser futura." }, { status: 400 });
    }

    let thumbnailType: "preset" | "custom" = "preset";
    let thumbnailValue: string = result.data.thumbnailPreset;
    if (thumbnailMode === "custom") {
      if (!thumbnailFile || thumbnailFile.size === 0) {
        return Response.json({ error: "Selecciona una imagen para el cartel." }, { status: 400 });
      }
      const extension = allowedImageTypes.get(thumbnailFile.type);
      if (!extension) {
        return Response.json({ error: "La imagen debe ser JPG, PNG o WebP." }, { status: 400 });
      }
      if (thumbnailFile.size > MAX_THUMBNAIL_BYTES) {
        return Response.json({ error: "La imagen no puede superar 5 MB." }, { status: 413 });
      }
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return Response.json(
          { error: "La subida de carteles no está disponible ahora mismo." },
          { status: 503 },
        );
      }

      const imageBytes = new Uint8Array(await thumbnailFile.arrayBuffer());
      if (!matchesImageSignature(imageBytes, thumbnailFile.type)) {
        return Response.json({ error: "El archivo no coincide con un JPG, PNG o WebP válido." }, { status: 400 });
      }

      const blob = await put(`event-thumbnails/${crypto.randomUUID()}.${extension}`, Buffer.from(imageBytes), {
        access: "public",
        addRandomSuffix: true,
        contentType: thumbnailFile.type,
      });
      uploadedObjectKey = blob.url;
      thumbnailType = "custom";
      thumbnailValue = uploadedObjectKey;
    }

    const [submission] = await (await getDb())
      .insert(eventSubmissions)
      .values({
        title: result.data.title,
        description: result.data.description,
        eventDate: result.data.date,
        eventTime: result.data.time,
        venue: result.data.venue,
        city: result.data.city,
        genre: result.data.genre,
        tags: JSON.stringify(result.data.tags),
        eventUrl: result.data.url || null,
        thumbnailType,
        thumbnailValue,
        submitterName: result.data.submitterName,
        submitterEmail: result.data.submitterEmail,
      })
      .returning({ id: eventSubmissions.id, status: eventSubmissions.status });

    return Response.json({ submission }, { status: 201 });
  } catch (error) {
    if (uploadedObjectKey) {
      await del(uploadedObjectKey).catch(() => undefined);
    }
    console.error("Unable to save event submission", error);
    return Response.json({ error: storageMessage(error) }, { status: 503 });
  }
}

function matchesImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return bytes.length >= png.length && png.every((value, index) => bytes[index] === value);
  }
  if (mimeType === "image/webp") {
    return bytes.length >= 12
      && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

async function readSubmission(request: Request): Promise<{
  payload: EventSubmissionInput | Record<string, unknown>;
  thumbnailFile: File | null;
  thumbnailMode: "preset" | "custom";
}> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    const payload = (await request.json()) as Record<string, unknown>;
    return {
      payload,
      thumbnailFile: null,
      thumbnailMode: payload.thumbnailMode === "custom" ? "custom" : "preset",
    };
  }

  const form = await request.formData();
  let tags: unknown = [];
  try {
    tags = JSON.parse(String(form.get("tags") ?? "[]"));
  } catch {
    tags = [];
  }
  const thumbnailEntry = form.get("thumbnailFile");
  return {
    payload: {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      date: String(form.get("date") ?? ""),
      time: String(form.get("time") ?? ""),
      venue: String(form.get("venue") ?? ""),
      city: String(form.get("city") ?? "València"),
      genre: String(form.get("genre") ?? "Otros"),
      tags,
      url: String(form.get("url") ?? ""),
      thumbnailPreset: String(form.get("thumbnailPreset") ?? "thumb-01"),
      submitterName: String(form.get("submitterName") ?? ""),
      submitterEmail: String(form.get("submitterEmail") ?? ""),
    },
    thumbnailFile: thumbnailEntry instanceof File ? thumbnailEntry : null,
    thumbnailMode: form.get("thumbnailMode") === "custom" ? "custom" : "preset",
  };
}

export const dynamic = "force-dynamic";
