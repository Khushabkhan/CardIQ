-- 0006: real card catalog (7 cards, 4 issuers)
-- Source: issuer web pages and T&C PDFs, read on 2026-12-12.
-- verified_on is left NULL on purpose: a human must confirm each row against
-- the current issuer terms, then stamp it (see the UPDATE at the bottom).

alter table public.card_rules add column if not exists merchant_pattern text;
alter table public.card_rules add column if not exists cap_group text;
alter table public.card_rules alter column forex_markup_pct drop not null;
alter table public.card_rules alter column annual_fee drop not null;

insert into public.card_rules
  (issuer, product, category, rate_points_per_100, point_value_rupees, monthly_cap_points,
   forex_markup_pct, annual_fee, source_url, verified_on, version, notes, merchant_pattern, cap_group)
values
-- ===== SBI Card: Cashback SBI Card (1 point = Rs 1 cashback) =====
('SBI Card','Cashback SBI Card','default',1,1,null,null,999,
 'https://www.sbicard.com/en/personal/credit-cards/cashback-sbi-card.html',null,1,
 'Needs human check. 1% offline. Total cashback capped at Rs 4,000 per statement cycle from 1 Apr 2026. Forex markup not found on source.',null,null),
('SBI Card','Cashback SBI Card','Shopping',5,1,2000,null,999,
 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/cashback-revised.pdf',null,1,
 'Needs human check. 5% applies to ONLINE spends only (cap Rs 2,000 per cycle). App cannot see online vs offline, so it assumes online for this category.',null,'sbi_online'),
('SBI Card','Cashback SBI Card','Subscriptions',5,1,2000,null,999,
 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/cashback-revised.pdf',null,1,
 'Needs human check. Online assumption, same cap group as Shopping.',null,'sbi_online'),
('SBI Card','Cashback SBI Card','Entertainment',5,1,2000,null,999,
 'https://www.sbicard.com/sbi-card-en/assets/docs/pdf/cashback-revised.pdf',null,1,
 'Needs human check. Online assumption, same cap group as Shopping.',null,'sbi_online'),
('SBI Card','Cashback SBI Card','Fuel',0,1,null,null,999,
 'https://www.sbicard.com/en/personal/credit-cards/cashback-sbi-card.html',null,1,
 'Needs human check. No cashback on fuel, utilities, insurance, rent, wallets, education, jewellery, railways.',null,null),
('SBI Card','Cashback SBI Card','Bills & Utilities',0,1,null,null,999,
 'https://www.sbicard.com/en/personal/credit-cards/cashback-sbi-card.html',null,1,
 'Needs human check. Utilities are excluded from cashback.',null,null),

-- ===== HDFC Bank: Millennia (1 CashPoint = Rs 1) =====
('HDFC Bank','Millennia Credit Card','default',1,1,null,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,
 'Needs human check. 1% on other spends except fuel, EMI, wallet, rent, government. Annual fee not found on source.',null,null),
('HDFC Bank','Millennia Credit Card','Fuel',0,1,null,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/millennia-credit-card/hdfc-bank-millennia-credit-card.pdf',null,1,
 'Needs human check. No cashback on fuel.',null,null),
('HDFC Bank','Millennia Credit Card','Merchant: amazon',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,
 'Needs human check. 5% on 10 named merchants. Rs 1,000 per cycle cap comes from an older feature-update PDF; confirm the current cap.','amazon','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: flipkart',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','flipkart','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: myntra',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','myntra','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: swiggy',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','swiggy','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: zomato',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','zomato','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: uber',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','uber','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: bookmyshow',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','bookmyshow','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: sony liv',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','sony liv','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: cult.fit',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','cult.fit','millennia_5'),
('HDFC Bank','Millennia Credit Card','Merchant: tata cliq',5,1,1000,null,null,
 'https://www.hdfc.bank.in/credit-cards/millennia-credit-card',null,1,'Needs human check. Shared cap group.','tata cliq','millennia_5'),

-- ===== HDFC Bank: Swiggy HDFC Bank Credit Card (cashback, 1 point = Rs 1) =====
('HDFC Bank','Swiggy HDFC Bank Credit Card','default',1,1,null,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/t-and-c-swiggy-hdfc-bank-credit-card-02092026.pdf',null,1,
 'Needs human check. 1% on other categories. An older T&C showed a Rs 500 per cycle cap on this tier; confirm. Excludes fuel, rent, jewellery, government, gift cards, EMI. Annual fee not found.',null,null),
('HDFC Bank','Swiggy HDFC Bank Credit Card','Fuel',0,1,null,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/T-and-C-Swiggy-HDFC-Bank-Credit-Card-6112025.pdf',null,1,
 'Needs human check. Fuel is excluded.',null,null),
('HDFC Bank','Swiggy HDFC Bank Credit Card','Merchant: swiggy',10,1,1500,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/t-and-c-swiggy-hdfc-bank-credit-card-02092026.pdf',null,1,
 'Needs human check. 10% on Swiggy app (food, Instamart, Dineout). Rs 1,500 per billing cycle. Minimum transaction Rs 249 from 21 Apr 2026. Swiggy Money wallet excluded.','swiggy','swiggy_10'),
('HDFC Bank','Swiggy HDFC Bank Credit Card','Shopping',5,1,1500,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/t-and-c-swiggy-hdfc-bank-credit-card-02092026.pdf',null,1,
 'Needs human check. 5% on ONLINE shopping, eligible merchant categories only, Rs 1,500 per cycle. App assumes online for this category.',null,'swiggy_5'),
('HDFC Bank','Swiggy HDFC Bank Credit Card','Entertainment',5,1,1500,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/t-and-c-swiggy-hdfc-bank-credit-card-02092026.pdf',null,1,
 'Needs human check. Online assumption, shared cap group.',null,'swiggy_5'),
('HDFC Bank','Swiggy HDFC Bank Credit Card','Health',5,1,1500,null,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/swiggy-hdfc-bank-credit-card/pdf/Frequently-Asked-Questions%E2%80%93Swiggy-HDFC-Bank-Credit-Card.pdf',null,1,
 'Needs human check. Pharmacies are in the 5% online list. Online assumption, shared cap group.',null,'swiggy_5'),

-- ===== HDFC Bank: Regalia Gold (reward points, 1 RP = Rs 0.50 on flights and hotels) =====
('HDFC Bank','Regalia Gold Credit Card','default',2.6667,0.5,null,2,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/regalia-gold-credit-card/pdfs/regalia-gold-credit-card-reward-points-t-and-cs.pdf',null,1,
 'Needs human check. 4 RP per Rs 150 on retail spends (= 2.6667 per Rs 100). Point value is Rs 0.50 on flights and hotels; catalogue up to Rs 0.65; vouchers up to Rs 0.35. Points expire after 2 years. Insurance earn capped at 2,000 RP per month. Annual fee not found.',null,null),
('HDFC Bank','Regalia Gold Credit Card','Fuel',0,0.5,null,2,null,
 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/regalia-gold-credit-card/pdfs/regalia-gold-credit-card-reward-points-t-and-cs.pdf',null,1,
 'Needs human check. No reward points on fuel.',null,null),
('HDFC Bank','Regalia Gold Credit Card','Merchant: myntra',13.3333,0.5,null,2,null,
 'https://v.hdfcbank.com/regalia-gold/features.html',null,1,'Needs human check. 5X points (20 RP per Rs 150) on Myntra, Nykaa, Marks & Spencer, Reliance Digital.','myntra',null),
('HDFC Bank','Regalia Gold Credit Card','Merchant: nykaa',13.3333,0.5,null,2,null,
 'https://v.hdfcbank.com/regalia-gold/features.html',null,1,'Needs human check. 5X points.','nykaa',null),
('HDFC Bank','Regalia Gold Credit Card','Merchant: marks & spencer',13.3333,0.5,null,2,null,
 'https://v.hdfcbank.com/regalia-gold/features.html',null,1,'Needs human check. 5X points.','marks & spencer',null),
('HDFC Bank','Regalia Gold Credit Card','Merchant: reliance digital',13.3333,0.5,null,2,null,
 'https://v.hdfcbank.com/regalia-gold/features.html',null,1,'Needs human check. 5X points.','reliance digital',null),

-- ===== ICICI Bank: Amazon Pay ICICI Bank Credit Card (1 point = Rs 1, no expiry) =====
('ICICI Bank','Amazon Pay ICICI Bank Credit Card','default',1,1,null,1.99,0,
 'https://www.icicibank.com/revamp/personal-banking/cards/credit-card/amazon-pay-credit-card/faqs',null,1,
 'Needs human check. 1% on other payments, unlimited, no expiry. No joining or annual fee. Forex markup 1.99% from 11 Oct 2025.',null,null),
('ICICI Bank','Amazon Pay ICICI Bank Credit Card','Merchant: amazon',3,1,null,1.99,0,
 'https://www.icicibank.com/revamp/personal-banking/cards/credit-card/amazon-pay-credit-card/faqs',null,1,
 'Needs human check. 3% for non-Prime, 5% for Prime members (this row uses 3%). Digital products and gift cards earn 2%. No cap.','amazon',null),

-- ===== ICICI Bank: Coral (2 RP per Rs 100) =====
('ICICI Bank','Coral Credit Card','default',2,0.25,null,null,500,
 'https://www.icici.bank.in/personal-banking/cards/credit-card/coral-credit-card',null,1,
 'Needs human check. 2 RP per Rs 100 on retail, fuel excluded. Point value of 0.25 is an ASSUMPTION (not stated on source); user can edit. Annual fee Rs 500 + GST, reversed on Rs 1.5 lakh yearly spend. Milestone points not modelled.',null,null),
('ICICI Bank','Coral Credit Card','Fuel',0,0.25,null,null,500,
 'https://www.icici.bank.in/personal-banking/cards/credit-card/coral-credit-card',null,1,
 'Needs human check. No points on fuel.',null,null),
('ICICI Bank','Coral Credit Card','Bills & Utilities',1,0.25,null,null,500,
 'https://www.icici.bank.in/personal-banking/cards/credit-card/coral-credit-card',null,1,
 'Needs human check. 1 RP per Rs 100 on utilities and insurance.',null,null),

-- ===== Axis Bank: ACE (cashback, 1 point = Rs 1) =====
('Axis Bank','ACE Credit Card','default',1.5,1,null,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/terms-and-conditions-axis-bank-ace-credit-card.pdf',null,1,
 'Needs human check. 1.5% base cashback from 20 Apr 2024. Excludes fuel, EMI, wallet, rent, jewellery, gold, insurance, education, government. Annual fee Rs 499. Forex markup not found.',null,null),
('Axis Bank','ACE Credit Card','Fuel',0,1,null,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/terms-and-conditions-axis-bank-ace-credit-card.pdf',null,1,
 'Needs human check. Fuel is excluded.',null,null),
('Axis Bank','ACE Credit Card','Bills & Utilities',5,1,500,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/axis-bank-ace-credit-card-tncs.pdf',null,1,
 'Needs human check. 5% only when paid through Google Pay (Android). Utility spends on other platforms earn nothing. Rs 500 per statement cap shared with the 4% merchants.',null,'ace_cap'),
('Axis Bank','ACE Credit Card','Merchant: swiggy',4,1,500,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/axis-bank-ace-credit-card-tncs.pdf',null,1,
 'Needs human check. 4% on Swiggy, Zomato, Ola. Shared Rs 500 per statement cap.','swiggy','ace_cap'),
('Axis Bank','ACE Credit Card','Merchant: zomato',4,1,500,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/axis-bank-ace-credit-card-tncs.pdf',null,1,
 'Needs human check. Shared cap group.','zomato','ace_cap'),
('Axis Bank','ACE Credit Card','Merchant: ola',4,1,500,null,499,
 'https://www.axis.bank.in/docs/default-source/default-document-library/credit-card/axis-bank-ace-credit-card-tncs.pdf',null,1,
 'Needs human check. Shared cap group.','ola','ace_cap');

-- After a teammate confirms a card against its current issuer terms, stamp it:
-- update public.card_rules set verified_on = current_date
--   where issuer = 'SBI Card' and product = 'Cashback SBI Card';
