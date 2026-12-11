# CardIQ

See where your credit card money goes, rewards earned and missed, due dates, and which card to use.

## Setup
1. `pnpm install`
2. Create a Supabase project. Run every `supabase/migrations/*.sql` file in order (0001, 0002, 0003) (SQL editor or `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in keys.
4. In Supabase Auth → URL configuration, add `http://localhost:3000/auth/callback` as a redirect URL.
5. `pnpm dev` · `pnpm test`

Card rules in `0002_seed_card_rules.sql` are PLACEHOLDERS for issuer `SAMPLE` and must be replaced with sourced rows.
