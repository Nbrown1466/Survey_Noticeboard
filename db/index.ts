import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const NOW_TEXT = "((now() AT TIME ZONE 'utc')::text)";

let client: ReturnType<typeof neon> | null = null;
let schemaReady: Promise<void> | null = null;

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured. Connect a Neon database to the Vercel project.");
  }
  client ??= neon(databaseUrl);
  return client;
}

/** Creates every table the site needs the first time it is used. Safe to run repeatedly. */
export function ensureSchema() {
  schemaReady ??= (async () => {
    const sql = getSql();
    await sql.query(`
      CREATE TABLE IF NOT EXISTS event_submissions (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        event_date TEXT NOT NULL,
        event_time TEXT NOT NULL,
        venue TEXT NOT NULL,
        city TEXT NOT NULL DEFAULT 'València',
        genre TEXT NOT NULL,
        tags TEXT NOT NULL DEFAULT '[]',
        event_url TEXT,
        thumbnail_type TEXT NOT NULL DEFAULT 'preset',
        thumbnail_value TEXT NOT NULL DEFAULT 'thumb-01',
        submitter_name TEXT NOT NULL,
        submitter_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT ${NOW_TEXT},
        reviewed_at TEXT
      )`);
    await sql.query(`
      CREATE INDEX IF NOT EXISTS idx_event_submissions_status_date_time
      ON event_submissions (status, event_date, event_time)`);
    await sql.query(`
      CREATE TABLE IF NOT EXISTS opportunity_submissions (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        skills TEXT NOT NULL DEFAULT '[]',
        description TEXT NOT NULL,
        contact TEXT NOT NULL,
        compensation TEXT,
        location TEXT NOT NULL DEFAULT 'València',
        availability TEXT,
        deadline TEXT,
        submitter_name TEXT NOT NULL,
        submitter_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT ${NOW_TEXT},
        reviewed_at TEXT
      )`);
    await sql.query(`
      CREATE INDEX IF NOT EXISTS idx_opportunity_submissions_status_created_at
      ON opportunity_submissions (status, created_at, id)`);
    await sql.query(`
      CREATE TABLE IF NOT EXISTS survey_responses (
        id BIGSERIAL PRIMARY KEY,
        submission_token UUID NOT NULL UNIQUE,
        survey_version INTEGER NOT NULL DEFAULT 1,
        answers JSONB NOT NULL,
        other_text JSONB NOT NULL DEFAULT '{}'::jsonb,
        started_at TEXT,
        completed_at TEXT NOT NULL,
        received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    await sql.query(`
      CREATE TABLE IF NOT EXISTS survey_testers (
        id BIGSERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        interest TEXT NOT NULL CHECK (interest IN ('yes', 'maybe')),
        consent_at TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
  })().catch((error) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

export async function getDb() {
  await ensureSchema();
  return drizzle({ client: getSql(), schema });
}
