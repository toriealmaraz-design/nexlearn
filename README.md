# NexLearn — Learn. Build. Earn.

A free educational platform with live coding classes, audio lessons, PDF resources, and curated digital marketing pathways. Built with Next.js 16, Neon Postgres, Drizzle ORM, and deployed on Vercel.

## Tech Stack

- **Frontend:** Next.js 16 (App Router) + React 19 + Tailwind CSS v4
- **Database:** [Neon](https://neon.tech) serverless Postgres
- **ORM:** Drizzle ORM + drizzle-kit
- **Hosting:** [Vercel](https://vercel.com)
- **Landing Page:** WebGL planet scene with glassmorphism UI and the captured TheLazyDeveloper copy, plus searchable guides, saved bookmarks and curriculum progress, a security glossary, share links, cookie consent, a donate dialog, newsletter signup, a sticky compact nav, animated counters, a testimonial rotator and mobile navigation
- **Dedicated Content:** `/faq` holds the searchable FAQ and `/how-it-works` explains the five phases; neither block lives on the landing page
- **Lesson Reader:** Reading-only scroll progress, text-size control, focus mode, copy-section-link and local notes on `/tracks/[trackId]/lessons/[lessonId]`
- **Authentication:** `/login` uses only the shared fixed color tokens, with morph-in/out cards, staggered reveals, focus rings, ARIA-linked validation, password-strength feedback, a strong-password generator, Caps Lock warning, remembered email, sign-in benefit chips, browse-without-sign-in link, loading state and reduced-motion support; arrow glyphs are removed from the auth UI
- **Color Discipline:** App shell, site header and landing text now use the same fixed tokens instead of one-off hex values

## Getting Started

### 1. Create a Neon Database

1. Go to [neon.tech](https://neon.tech) and sign up (free tier available)
2. Click **"New Project"** → name it `nexlearn`
3. Choose your region (pick the closest to your users)
4. Copy the **connection string** — it looks like:
   ```
   postgresql://username:password@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```

### 2. Set Up the Database Schema

Option A — **Drizzle push** (recommended):
```bash
cp .env.example .env.local
# Edit .env.local with your Neon connection string
pnpm drizzle-kit push
```

Option B — **Run SQL manually** in the Neon SQL Editor:
- Open `neon-schema.sql` and paste its contents into the Neon dashboard SQL Editor

### 3. Local Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — the landing page loads with the WebGL planet and the curriculum copy.

### 4. Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → import the repo
3. Add the environment variable:
   - `DATABASE_URL` = your Neon connection string
4. Deploy — Vercel auto-detects Next.js

### 5. Seed Initial Data

After deploying, add your first admin and track via the Neon SQL Editor:

```sql
-- Create an admin profile (replace with your email)
INSERT INTO profiles (email, password_hash, display_name, is_admin)
VALUES ('you@example.com', 'temp-hash', 'Admin', true);

-- Create your first track
INSERT INTO tracks (title, description, track_type)
VALUES ('Vibe Coding', 'Learn to build real software with AI-assisted coding.', 'internal');

-- Create your first lesson
INSERT INTO lessons (track_id, title, content_body, is_published, order_index)
VALUES (
  (SELECT id FROM tracks WHERE title = 'Vibe Coding'),
  'Welcome to Vibe Coding',
  'In this track you will learn to build full-stack apps using AI tools...',
  true,
  0
);
```

Then visit `/tracks` to see your content, or `/admin` to manage it.

## Project Structure

```
nexlearn/
├── public/
│   └── landing.html          # WebGL planet landing page + AI chatbot
├── src/
│   ├── app/
│   │   ├── page.tsx           # Animated landing page
│   │   ├── landing.css        # Landing design system + captured content styles
│   │   ├── layout.tsx         # Global nav + layout
│   │   ├── login/page.tsx     # Auth page
│   │   ├── admin/
│   │   │   ├── page.tsx       # Presentation Engine (admin CRUD)
│   │   │   └── actions.ts     # Server Actions for DB operations
│   │   └── tracks/
│   │       ├── page.tsx       # Track listing
│   │       └── [trackId]/
│   │           ├── page.tsx   # Track detail + lesson list
│   │           └── lessons/[lessonId]/page.tsx  # Lesson view
│   └── lib/
│       ├── db.ts              # Neon + Drizzle client
│       ├── schema.ts          # Drizzle table definitions
│       └── types.ts           # Inferred TypeScript types
├── drizzle.config.ts          # Drizzle Kit config
├── neon-schema.sql            # Raw SQL schema (alternative to drizzle push)
└── .env.local                 # DATABASE_URL (not committed)
```

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |

## License

MIT
