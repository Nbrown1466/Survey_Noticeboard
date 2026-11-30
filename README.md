# Agenda

Student gig listings and musicians' board for CSMV, plus the student survey. Runs on Vercel as a Next.js app.

## Routes

- `/` – Agenda: upcoming student gigs and the "Tablón de músicos".
- `/revision` – review area (approve gigs/ads, see survey data). Protected by `REVIEW_KEY`.
- `/encuesta` (or `/survey.html`) – the Spanish/Valencian student survey.
- `/adjudicators` – raw survey data for adjudicators. Protected by `REVIEW_KEY`.

## Vercel setup

1. **Storage → Create Database → Neon**, connect it to this project (adds `DATABASE_URL`).
2. **Storage → Create → Blob**, connect it to this project (adds `BLOB_READ_WRITE_TOKEN`; needed for custom poster uploads).
3. **Settings → Environment Variables**: add `REVIEW_KEY` (a long random password).
4. Redeploy. All tables are created automatically on first use.

Never commit real database credentials or the review key.

## Local development

```sh
npm install
cp .env.example .env.local
```

Set your local values in `.env.local`, then start the app.

```sh
npm run dev
```
