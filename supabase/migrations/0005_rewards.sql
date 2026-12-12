-- Step 5: owned card products, statement-card → product link, extra SAMPLE products.

-- Fix: the seed used 'Food delivery', which is not an app category, so the rule never applied.
update public.card_rules set category = 'Food & Dining'
  where issuer = 'SAMPLE' and category = 'Food delivery';

-- Products the user says they own (independent of uploads).
create table public.owned_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  issuer text not null,
  product text not null,
  created_at timestamptz not null default now(),
  unique (user_id, issuer, product)
);
alter table public.owned_products enable row level security;
create policy own on public.owned_products for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.owned_products to authenticated;
grant all on public.owned_products to service_role;

-- An uploaded card (and so its statements) can be linked to one owned product.
alter table public.cards
  add column owned_product_id uuid references public.owned_products on delete set null;

-- Three more PLACEHOLDER products with different category rates, to demonstrate reward efficiency.
-- None of these numbers describe a real card. TO BE VERIFIED / REPLACED with sourced rows.
insert into public.card_rules
  (issuer, product, category, rate_points_per_100, point_value_rupees,
   monthly_cap_points, forex_markup_pct, annual_fee, source_url, verified_on, version, notes)
values
  ('SAMPLE','Sample Dining','default',           1, 0.25, null, 3.5,  999, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Dining','Food & Dining',     20, 0.25,  500, 3.5,  999, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Dining','Groceries',         10, 0.25,  300, 3.5,  999, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Shopper','default',           2, 0.20, null, 3.5,  499, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Shopper','Shopping',         25, 0.20, 1500, 3.5,  499, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Shopper','Subscriptions',    10, 0.20,  200, 3.5,  499, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Fuel Saver','default',        1, 0.30, null, 3.5,    0, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Fuel Saver','Fuel',          15, 0.30,  250, 3.5,    0, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Fuel Saver','Bills & Utilities', 5, 0.30, null, 3.5,  0, null, null, 1, 'SAMPLE PLACEHOLDER - to be verified');
