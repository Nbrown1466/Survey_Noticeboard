import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { opportunityCategories } from "@/lib/opportunities";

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

export const surveyResponses = sqliteTable("survey_responses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  submissionToken: text("submission_token").notNull().unique(),
  surveyVersion: integer("survey_version").notNull().default(1),
  answers: text("answers").notNull(),
  otherText: text("other_text").notNull().default("{}"),
  startedAt: text("started_at"),
  completedAt: text("completed_at").notNull(),
  receivedAt: text("received_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const surveyTesters = sqliteTable("survey_testers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  interest: text("interest", { enum: ["yes", "maybe"] }).notNull(),
  consentAt: text("consent_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const opportunitySubmissions = sqliteTable(
  "opportunity_submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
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
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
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
