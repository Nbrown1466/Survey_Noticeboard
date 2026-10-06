import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const eventSubmissions = sqliteTable(
  "event_submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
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
