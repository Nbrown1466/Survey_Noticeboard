import { z } from "zod";
import { opportunityCategories } from "@/lib/opportunities";

const optionalShortText = z.string().trim().max(180).optional().default("");

export const opportunitySubmissionSchema = z.object({
  title: z.string().trim().min(5).max(120),
  category: z.enum(opportunityCategories),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(12)
    .default([])
    .transform((skills) => [
      ...new Map(skills.map((skill) => [skill.toLocaleLowerCase("es"), skill])).values(),
    ]),
  description: z.string().trim().min(15).max(1200),
  contact: z.string().trim().min(3).max(240),
  compensation: optionalShortText,
  location: z.string().trim().min(2).max(120).default("València"),
  availability: optionalShortText,
  deadline: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
      message: "La fecha límite debe tener el formato AAAA-MM-DD.",
    })
    .optional()
    .default(""),
  submitterName: z.string().trim().min(2).max(100),
  submitterEmail: z.string().trim().email().max(160),
});

export type OpportunitySubmissionInput = z.infer<typeof opportunitySubmissionSchema>;
