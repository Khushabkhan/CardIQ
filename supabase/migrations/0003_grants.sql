-- Newer Supabase projects do not auto-grant table access to API roles.
-- Signed-in users get table privileges; RLS policies still limit them to their own rows.
-- anon gets nothing.
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles, public.consents, public.cards, public.statements,
  public.transactions, public.category_overrides, public.reward_entries,
  public.audit_log
to authenticated;

grant select on public.card_rules to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
