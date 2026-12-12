# CardIQ

For people in India with two or more credit cards: upload statements and see where the money goes, rewards earned
and missed, points expiring, due dates and payment habits, and which card to use for a purchase.

Next.js (App Router) · TypeScript · Tailwind · Recharts · Supabase (auth, Postgres, row-level security) · Amazon Bedrock · Vitest.

## Run it

1. `pnpm install`
2. Create a Supabase project and run these files in its SQL editor, **in order**:
   1. `supabase/migrations/0001_schema.sql` – tables, row-level security, profile trigger
   2. `supabase/migrations/0002_seed_card_rules.sql` – placeholder SAMPLE card rules
   3. `supabase/migrations/0003_grants.sql` – table access for signed-in users
   4. `supabase/migrations/0004_categories.sql` – category checks
   5. `supabase/migrations/0005_rewards.sql` – owned cards, card ↔ product link, 3 more SAMPLE products
   6. `supabase/migrations/0006_real_cards.sql` – real card catalog (7 cards, 4 issuers), merchant rules, shared caps
3. `cp .env.example .env.local` and fill it in (never commit `.env.local`; it is gitignored).
4. `pnpm dev` and open http://localhost:3000.

Checks: `pnpm test` · `pnpm typecheck` · `pnpm lint` · `pnpm build`.

## Environment variables

| Name | Where it is used |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (browser and server) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key (browser and server; row-level security applies) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only**, used only to delete an account |
| `AWS_BEARER_TOKEN_BEDROCK` | **Server only**, Amazon Bedrock API key. Optional: without it, AI features fall back |
| `AWS_REGION` | Bedrock region, e.g. `us-east-1` |
| `BEDROCK_MODEL` | e.g. `us.amazon.nova-pro-v1:0` |

Server-only modules import `server-only`, so importing them from browser code fails the build.

## What is mocked, what is unverified

- **Mocked: only the statement parser.** `lib/parser/mock.ts` returns 3 built-in sample statements (card ••1234, issuer
  SAMPLE). Every screen showing that data carries a "Sample statement" badge. Every other number is calculated in
  `lib/engine` from saved rows or the `card_rules` table.
- **Unverified: all card rules.** The seeded SAMPLE products are placeholders marked "to be verified" and describe no
  real card. Any figure using them shows an "Unverified rules" badge. Replace them with sourced rows (`source_url`,
  `verified_on`).
- **AI** (Amazon Bedrock) only reads purchase descriptions, suggests categories and rewords the summary. Input is
  redacted first. AI never produces a figure: summary numbers are inserted from the database by template.
- **Privacy:** card numbers are stored as last 4 digits only. Uploaded files, CVVs and passwords are never stored.
  Settings has data export and account deletion.
