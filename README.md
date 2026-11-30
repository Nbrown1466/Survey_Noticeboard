# Agenda CSMV

I made this site for students at my conservatory to find gigs, paid work and people to play with. The homepage lists upcoming performances in València. The musicians’ board is where you can look for work, find someone for a project or post your own listing.

## Pages

- `/` — Upcoming performances and the musicians’ board.
- `/revision` — Private page for reviewing submissions and viewing survey responses.
- `/encuesta` — Student survey in Spanish and Valencian. It’s also available at `/survey.html`.
- `/adjudicators` — Private page for viewing raw survey responses.

## Run it locally

```sh
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your database URL, Blob token and review key. Then run:

```sh
npm run dev
```

## Deploy on Vercel

The site runs on Next.js. Connect a Neon database for `DATABASE_URL` and a Vercel Blob store for `BLOB_READ_WRITE_TOKEN`. Blob is used for poster uploads. Set a long, random `REVIEW_KEY` for the private pages, then redeploy. The database tables are created on first use.

Keep `.env.local` and real credentials out of Git.
