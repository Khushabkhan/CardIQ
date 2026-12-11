-- PLACEHOLDER rules for the SAMPLE issuer. TO BE VERIFIED / REPLACED with sourced rows.
-- None of these numbers describe a real card.
insert into public.card_rules
  (issuer, product, category, rate_points_per_100, point_value_rupees,
   monthly_cap_points, forex_markup_pct, annual_fee, source_url, verified_on, version, notes)
values
  ('SAMPLE','Sample Rewards','default',      2, 0.25, null, 3.5, 500, null, null, 1, 'PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Rewards','Food delivery',10, 0.25, 1000, 3.5, 500, null, null, 1, 'PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Rewards','Shopping',      5, 0.25,  500, 3.5, 500, null, null, 1, 'PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Rewards','Fuel',          0, 0.25, null, 3.5, 500, null, null, 1, 'PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Travel','default',        4, 0.50, null, 2.0, 2500, null, null, 1, 'PLACEHOLDER - to be verified'),
  ('SAMPLE','Sample Travel','Travel',        10, 0.50, 2000, 2.0, 2500, null, null, 1, 'PLACEHOLDER - to be verified');
