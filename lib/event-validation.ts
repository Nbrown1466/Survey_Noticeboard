import { z } from "zod";
import { tagOptions, thumbnailPresets } from "@/lib/events-v2";

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), {
    message: "El enlace debe empezar por http:// o https://",
  });

export const eventSubmissionSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(800),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  venue: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80).default("València"),
  genre: z.string().trim().min(2).max(40),
  tags: z.array(z.enum(tagOptions)).max(5).default([]),
  thumbnailPreset: z.enum(thumbnailPresets.map((preset) => preset.id) as [
    (typeof thumbnailPresets)[number]["id"],
    ...(typeof thumbnailPresets)[number]["id"][],
  ]).default("thumb-01"),
  url: optionalUrl.optional().default(""),
  submitterName: z.string().trim().min(2).max(100),
  submitterEmail: z.string().trim().email().max(160),
});

export type EventSubmissionInput = z.infer<typeof eventSubmissionSchema>;
