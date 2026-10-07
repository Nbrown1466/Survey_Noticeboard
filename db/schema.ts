import { sql } from "drizzle-orm";
import { index, pgTable, serial, text } from "drizzle-orm/pg-core";
import { opportunityCategories } from "@/lib/opportunities";

export const eventSubmissions = pgTable(
  "event_submissions",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    eventDate: text("event_date").notNull(),
    eventTime: text("event_time").notNull(),
    venue: text("venue").notNull(),
    city: text("city").notNull().default("València"),
    genre: text("genre").notNull(),
    tags: text("tags").notNull().default("[]"),
    eventUrl: text("event_url"),
    thumbnailType: text("thumbnail_type", { enum: ["preset", "custom"] })
      .notNull()
      .default("preset"),
    thumbnailValue: text("thumbnail_value").notNull().default("thumb-01"),
    submitterName: text("submitter_name").notNull(),
    submitterEmail: text("submitter_email").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),
    createdAt: text("created_at").notNull().default(sql`(now() AT TIME ZONE 'utc')::text`),
    reviewedAt: text("reviewed_at"),
  },
  (table) => [
    index("idx_event_submissions_status_date_time").on(
      table.status,
      table.eventDate,
      table.eventTime,
    ),
  ],
);

export const opportunitySubmissions = pgTable(
  "opportunity_submissions",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    category: text("category", { enum: opportunityCategories }).notNull(),
    skills: text("skills").notNull().default("[]"),
    description: text("description").notNull(),
    contact: text("contact").notNull(),
    compensation: text("compensation"),
    location: text("location").notNull().default("València"),
    availability: text("availability"),
    deadline: text("deadline"),
    submitterName: text("submitter_name").notNull(),
    submitterEmail: text("submitter_email").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),
    createdAt: text("created_at").notNull().default(sql`(now() AT TIME ZONE 'utc')::text`),
    reviewedAt: text("reviewed_at"),
  },
  (table) => [
    index("idx_opportunity_submissions_status_created_at").on(
      table.status,
      table.createdAt,
      table.id,
    ),
  ],
);
