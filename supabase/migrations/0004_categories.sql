-- Step 3: rule-based categories and the fixed category list.
alter table public.transactions drop constraint if exists transactions_category_source_check;
alter table public.transactions add constraint transactions_category_source_check
  check (category_source in ('override','rule','ai','fallback'));

alter table public.transactions add constraint transactions_category_check
  check (category is null or category in ('Food & Dining','Groceries','Shopping','Travel','Fuel',
    'Bills & Utilities','Subscriptions','Health','Entertainment','Fees & Interest','Other'));

alter table public.category_overrides add constraint category_overrides_category_check
  check (category in ('Food & Dining','Groceries','Shopping','Travel','Fuel',
    'Bills & Utilities','Subscriptions','Health','Entertainment','Fees & Interest','Other'));

create index if not exists transactions_user_merchant on public.transactions (user_id, merchant);
