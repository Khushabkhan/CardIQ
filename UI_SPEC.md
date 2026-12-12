# CardIQ UI specification

A factual description of every screen and shared component as built (commit `84de6a3`), so the UI can be recreated
one-to-one without reading the code. Copy in "quotes" is exact. Example values come from the built-in sample data
(card SAMPLE ••1234, statements dated 1 Oct, 1 Nov and 1 Dec 2026; "today" = 12 Dec 2026).

---

## 1. Design tokens and global styles

### 1.1 Colour tokens (Tailwind v4 `@theme`, `app/globals.css`)

| Token | Hex | Used for |
|---|---|---|
| `bg` | `#0b0d10` | Page background, input background, text on accent buttons |
| `surface` | `#14181d` | Cards, chart tooltip background, sticky table column |
| `border` | `#262c34` | All borders, table row dividers, chart grid lines |
| `fg` | `#e6e8eb` | Body text |
| `muted` | `#9aa3ad` | Secondary text, labels, table headers, chart axis text |
| `accent` | `#2dd4bf` | Primary buttons, brand "IQ", success text, focus ring, credit amounts, owned-card border |
| `danger` | `#f87171` | Errors, delete button, overdue/unpaid status |

Other colours used directly:

| Colour | Where |
|---|---|
| Amber `amber-400`/`amber-300`/`amber-200` | "Sample statement" badge; categorise notice box |
| Orange `orange-400`/`orange-300`/`orange-200` | "Unverified rules" badge; unverified/forex warning boxes; "(cap reached)"; "Paid late"; "Not confirmed" |
| `#0f9e8e` | Category share bar fill; card series 1 |
| `#e76624`, `#338ced`, `#d28e05` | Card series 2, 3, 4 in the chart |
| `#6b7280` | "Other cards" (5th card onward) in the chart |
| `white/5`, `white/10` | Bar track, hover background, skeleton blocks, kind chips |

- `color-scheme: dark` on `html`. Dark theme only; there is no light mode.
- Focus: `:focus-visible` → 2px solid accent outline, 2px offset.
- Font: Geist (Google font, `--font-sans`), antialiased. `<html lang="en-IN">`. Page title "CardIQ". Meta description
  "See where your credit card money and rewards go."

### 1.2 Component classes

| Class | Definition |
|---|---|
| `.card` | rounded-xl, 1px `border`, `surface` background, padding 20px (`p-5`) |
| `.btn` | inline-flex centred, rounded-lg, `accent` background, `bg`-coloured text, px-16 py-8, font-medium, hover opacity 90%, disabled opacity 50% |
| `.btn-ghost` | inline-flex centred, rounded-lg, 1px `border`, px-16 py-8, hover `white/5` background |
| `.btn-danger` | as `.btn` but `danger` background |
| `.input` | full width, rounded-lg, 1px `border`, `bg` background, px-12 py-8, `fg` text, `muted` placeholder |
| `.label` | block, margin-bottom 4px, text-sm, `muted` |

### 1.3 Type scale in use

- Page title (h1): text-2xl, semibold.
- Section title (h2): text-lg, medium (some card titles use font-medium at base size).
- Tile value: text-lg or text-xl, semibold, tabular numbers.
- Notes and disclaimers: text-xs, `muted`.
- All money and point columns use `tabular-nums`.

### 1.4 Number and date formats

| Kind | Format | Example |
|---|---|---|
| Money (`inr`) | en-IN currency, always 2 decimals, Indian grouping | ₹1,23,456.78 · ₹590.00 · -₹1,299.00 |
| Chart axis (`inrCompact`) | ₹ + K / L / Cr, one decimal max | ₹950 · ₹14.2K · ₹3.4L · ₹1.2Cr |
| Percent (`pct`) | ×100, 1 decimal by default; 0 decimals on payment rates, 2 on reward rates | 25.8% · 50% · 4.06% |
| Points (`pts`) | en-IN grouping, up to 2 decimals | 4,512 · 2,936 · 13.33 |
| Dates in tables | ISO `YYYY-MM-DD` | 2026-12-21 |
| Month (long) | "Month YYYY" | November 2026 |
| Month (short, chart/tables) | "Mon ’YY" | Nov ’26 |
| Ledger month filter | en-IN short month + year | Nov 2026 |
| Signed change | "+" prefix when positive | +0.2% · -29.3% |
| Card label | `{issuer} {product} ••{last4}` (product omitted if unknown) | SAMPLE ••1234 |

---

## 2. Shared shell

There is **no sidebar**. Every signed-in page uses one top bar.

### 2.1 Top bar (`app/(app)/layout.tsx`)

- Full-width `<header>` with a bottom border. Inner `<nav aria-label="Main">`, max width 6xl (1152px), centred,
  padding 16px, flex-wrap, gaps 16px horizontal / 12px vertical.
- Left: brand link to `/`: "Card" in `fg` + "IQ" in `accent`, text-lg semibold.
- Nav links (text-sm, `muted`, hover `fg`), **exact order**:
  1. "Overview" → `/`
  2. "Ledger" → `/ledger`
  3. "Report" → `/report`
  4. "Rewards" → `/rewards`
  5. "Advisor" → `/advisor`
  6. "Payments" → `/payments`
  7. "My cards" → `/cards`
  8. "Settings" → `/settings`
- Right: "Upload statement" (`.btn`, compact px-12 py-6, text-sm) → `/upload`; "Sign out" (text button, muted) →
  signs out and returns to `/login`.
- There is no active-link highlight.
- **Desktop (≥640px):** one row: brand · links (fill remaining width) · Upload · Sign out.
- **Mobile (<640px):** row 1: brand left, Upload + Sign out right; row 2: nav links full width, wrapping onto two
  lines (at 390px: "Overview Ledger Report Rewards Advisor" / "Payments My cards Settings"). No hamburger menu.
- Main content: `<main>` max width 6xl, centred, padding 16px (24px from 640px).

### 2.2 Access rules shown as redirects

- Not signed in → any app page redirects to `/login`.
- Signed in but no consent for the current consent version ("v2") → redirect to `/consent`.

### 2.3 Shared loading state (`app/(app)/loading.tsx`)

Used by every app page while data loads (Report has its own, §8.6): a 32px-tall × 192px bar, a row of three 96px
blocks (three columns from 640px), and a 256px block, all `surface` with pulse animation. `role="status"`,
`aria-label="Loading"`, screen-reader text "Loading…".

### 2.4 Shared error state (`app/(app)/error.tsx`)

Card with `role="alert"`: title "Something went wrong"; text "We could not show this page. Your data is safe. Please
try again."; button "Try again" (`.btn`) re-fetches the page.

### 2.5 Page-level load error (inline)

When a page's database read fails it shows one red line (`role="alert"`, `danger`):
"Could not load your {transactions | report | rewards | cards | payments | overview}. Please refresh."

---

## 3. Reusable components

| Component | Look | Exact text / behaviour |
|---|---|---|
| **Card** (`.card`) | see 1.2 | Container for every section |
| **Stat tile** | `.card`, sometimes `p-4`; label text-sm muted; value text-lg/xl semibold tabular; optional note text-xs muted | Used on Overview, Ledger, Report, Rewards, Payments |
| **SampleBadge** | pill: rounded-full, 1px amber-400/50 border, amber-400/10 fill, amber-300 text, text-xs medium, px-10 py-2 | "Sample statement"; tooltip "This data comes from a built-in sample statement, not your real statement." Hidden when no sample data is shown |
| **UnverifiedBadge** | pill: rounded-full, orange-400/50 border, orange-400/10 fill, orange-300 text, text-xs medium | "Unverified rules"; tooltip "These reward rules have no verified date or are marked 'to be verified'. Figures based on them are placeholders." |
| **Estimate chip** | pill: rounded-full, 1px `border`, text-xs muted, px-8 py-2 | "Estimate" |
| **Warning box** | rounded-lg, orange-400/40 border, orange-400/10 fill, orange-200 text, text-sm, p-12, `role="note"` | Text varies (§9, §10) |
| **Notice box (amber)** | rounded-lg, amber-400/40 border, amber-400/10 fill, amber-200 text, text-sm, p-12 | AI categorisation notices |
| **Buttons** | `.btn` (primary), `.btn-ghost` (secondary), `.btn-danger` (destructive) | Disabled = 50% opacity |
| **Inputs** | `.input` + `.label` above; selects use `.input` too | Checkboxes: 16px, `accent-accent` |
| **Data table** | text-sm; header row muted, normal weight; rows separated by 1px `border`; numbers right-aligned tabular; cells p-8 (ledger p-12) | Wide tables scroll horizontally inside their card (`overflow-x-auto`) with a min width |
| **Details toggle** | native `<details>`; summary muted, pointer cursor | "Show as table", "Show working", "Rules (n)", "Earning rules" |
| **Skeleton** | `white/10` or `surface` blocks with pulse | Loading states |
| **Progress bar** | track: h-8px rounded-full `white/5`; fill `#0f9e8e`, width = share | Category shares |
| **Spinner** | 16px circle, 2px accent border, transparent top, spinning | "Categorising transactions…" |
| **Kind chip** | rounded, `white/10` fill, text-xs, px-6 py-2 | "Refund", "Payment", "Fee", "Interest", or a currency such as "USD" |
| **Empty state** | `.card`, centred text, muted message + primary button | Text per page (below) |

---

## 4. `/login`: sign in / sign up

**Purpose:** email + password sign-in and sign-up (Supabase Auth). No landing page exists; signed-out visitors land here.

**Layout (desktop and mobile identical):** single column, max width 384px, vertically centred, padding 24px.

1. Brand "Card" + "IQ" (accent), text-2xl semibold.
2. Subtitle (muted): "Sign in to your account" | "Create an account".
3. Card form:
   - "Email" (email input, required).
   - "Password" (password input, required, minimum 8 characters).
   - Message line (`role="status"`): Supabase error text in `danger`, or "Check your email to confirm your account."
     in `accent` after sign-up without an immediate session.
   - Full-width `.btn`: "Sign in" | "Sign up"; while busy "Please wait…".
4. Text link below (muted, underlined, text-sm): "No account? Sign up" | "Have an account? Sign in" toggles the mode.

On success → `/` (then consent if needed). `/auth/callback` has no UI (exchanges the email link and redirects).

---

## 5. `/consent`: before you start

**Purpose:** explain data use and record consent (version "v2") before the app opens.

**Layout:** single column, max width 672px, padding 24px, sections spaced 24px. Same on mobile.

1. h1 "Before you start".
2. Card "What we collect and why", a list; each item is a bold label followed by muted text:
   - **"Card issuer, product and last 4 digits."** "To tell your cards apart. We never store full card numbers, CVV or passwords."
   - **"Statement summary and transactions."** "To show spending, rewards, fees and due dates."
   - **"Your category corrections and settings."** "So your choices are reused next time."
   - **"An activity log (consent, uploads, exports)."** "So you can see what happened to your data."
3. Card "Your files": "Uploaded statements are read once and not stored. The PDF password is used only to open the
   file and is never saved."
4. Card "AI processing": "We use an AI model hosted on Amazon Web Services (Amazon Bedrock; currently Amazon Nova,
   possibly Anthropic Claude) to suggest spending categories, read purchase questions and write report summaries.
   Before any text is sent, we remove card numbers, names, addresses and phone numbers. AI output is shown as an
   observation, never as a financial fact. All money figures are calculated from your statements."
5. Card "Your control": "You can export all your data or delete your account at any time from Settings. Deleting
   removes everything we hold about you."
6. Form: checkbox (name `agree`, required) "I understand and agree to this, including AI processing of redacted
   text." · error line · `.btn` "Agree and continue" → `/`.

**Errors (`role="alert"`, danger):**
- `?error=unticked`: "Please tick the box to continue."
- `?error=save`: "We could not save your consent. Please try again; if it keeps failing, the database may not be set up."

---

## 6. `/`: Overview (dashboard)

**Purpose:** headline figures from saved data, the summary, and quick links.

**Layout top to bottom:**
1. Title row: h1 "Overview" + SampleBadge.
2. Tiles: 5 tiles; 1 column on mobile, 2 from 640px, 5 from 1024px. Each tile is a link (hover: accent border).

   | # | Label | Value | Note | Links to |
   |---|---|---|---|---|
   | 1 | "Net spend · {Month YYYY}" (latest spend month) | ₹ | "{±x.x%} vs previous month", or "No previous month to compare" | `/report` |
   | 2 | "Rewards earned (value)" | ₹ or "—" | "Points on your statements × point value", or "Set point values in Rewards" | `/rewards` |
   | 3 | "Left on the table (estimate)" | ₹ (never below 0) or "—" | "Best owned card per category vs earned", or "Choose your cards in My cards" | `/rewards` |
   | 4 | "Next due date" | YYYY-MM-DD, or "Nothing due" | "{n} days left · ₹" or "{n} days ago · ₹" | `/payments` |
   | 5 | "Card costs paid" | ₹ (all statements) | "Fees, interest and forex, with GST" | `/report` |

   Sample values: "Net spend · November 2026" ₹10,083.50, "-29.3% vs previous month"; "Rewards earned (value)" — (no
   point value set); "Left on the table (estimate)" — ; "Next due date" 2026-12-21, "9 days left · ₹11,160.07";
   "Card costs paid" ₹1,145.88.
3. Summary card (same component as Report §8.2) for the latest month.
4. Quick links row (`<nav aria-label="Quick links">`, wrapping): "Upload statement" (`.btn`), "Spending report",
   "Rewards", "Purchase advisor", "Payments" (`.btn-ghost`).

**States:**
- Empty (no statements): h1 "Overview" + card "No statements yet. Upload your first credit card statement to get
  started." + button "Upload statement".
- Loading: shared skeleton; the summary shows its own skeleton (§8.2).
- Error: "Could not load your overview. Please refresh."

---

## 7. `/upload`: upload statement (and review)

**Purpose:** read a statement in the browser, check that it reconciles, edit it, save it, then categorise.
The parser is mocked: any PDF returns the next of the 3 sample statements.

h1 "Upload statement", then one of three steps.

### 7.1 Step 1: choose file
Card, max width 576px:
- "Statement file (PDF)": file input, accepts `.pdf`, required. Button styled `white/10`.
- "PDF password (if any)": password input. Help (text-xs muted): "Used only to open the file in your browser. Never
  sent or saved."
- Error (`role="alert"`): "Choose a statement file first." or the parser's message, or "Could not read this file."
- `.btn` "Read statement" ("Reading…" while busy).

### 7.2 Step 2: review and edit
1. Title row: h2 "Review and edit" + SampleBadge.
2. **Reconcile banner** (card; accent/50 border if OK, danger/60 border if not; `aria-live="polite"`):
   - Title "✓ Totals match" | "⚠ Totals do not match".
   - Text: "Opening balance + transactions + finance charges = **₹14,305.16**. Statement says total due is
     **₹14,305.16**." When they differ, " (difference ₹x)" is added.
   - When they differ: checkbox "I have checked the figures below and want to save this statement anyway."
3. Fieldset card "Card and dates" (3 columns from 640px, 1 on mobile): "Issuer" (SAMPLE), "Card last 4 digits"
   (1234, digits only, max 4), "Card product (links reward rules)" (text with suggestions from the card catalog),
   "Statement date" (date), "Due date" (date).
4. Fieldset card "Amounts (₹)": "Opening balance", "Finance charges", "Total due", "Minimum due", "Credit limit"
   (optional; placeholder "Not on statement").
5. Fieldset card "Reward points": "Opening", "Earned", "Redeemed", "Expired" (optional, placeholder "Not on
   statement"), "Closing", "Expiring soon" (text, placeholder "Not on statement").
6. Card "Transactions ({n})" with "+ Add row" (`.btn-ghost` text-sm) on the right; note "Positive = charge, negative =
   credit (payment or refund)."; editable table (min width 720px, scrolls on mobile), columns: "Date" (date),
   "Description", "Amount (₹)", "Type" (purchase / refund / payment / fee / interest), "Currency" (3 letters,
   placeholder "INR"), and a remove "✕" button per row.
7. Error line, then buttons: "Save statement" (`.btn`; "Saving…"; disabled while totals mismatch and the box is
   unticked) and "Cancel" (`.btn-ghost`).

Number fields allow free typing; an invalid value sets `aria-invalid`.

### 7.3 Step 3: saved
Card: "✓ Statement saved" (`role="status"`), then:
- While categorising: spinner + "Categorising transactions…".
- Then the categorisation summary (§3, Ledger §11.3): "Categorised {n} transactions: {a} by rules, {b} by AI, {c} set
  to Other." with an optional amber notice.
- Buttons: "View ledger" (`.btn`), "Retry categorisation" (only on failure), "Upload another".

Duplicate statement error (from the server): shown in the error line.

---

## 8. `/report`: spending report and card costs

**Purpose:** monthly spending, categories, merchants, recurring charges and the cost of using the cards.

### 8.1 Header
h1 "Spending report" + SampleBadge + month form (right-aligned on desktop, full width on mobile): select "Month"
(newest first, e.g. "November 2026", "October 2026", "September 2026") + `.btn-ghost` "Show". Default = latest spend month.

### 8.2 Summary card (AI-worded, figures by template)
- Small muted title "Summary".
- One paragraph built from this template (sentences appear only when their figure exists):
  "In {month} you spent {spend} across {cards}." · "That is {change} compared with {prevMonth}." · "Your largest
  category was {topCategory} at {topCategoryShare} of spending." · "Refunds of {refunds} are already netted." ·
  "Fees, interest and forex charges came to {costs}." · "You have {recurringCount} recurring charges, about
  {recurringYearly} a year."
- The AI may reword the sentences but never writes a figure; a rewording that drops or adds a figure is discarded.
- Footnote (text-xs muted): "Worded by AI. " (only when AI reworded it) + "Every figure is calculated from your
  statements. This is an observation, not financial advice."
- Loading skeleton: three bars (24px-wide title, full line, ⅔ line), `aria-label="Writing summary"`.
- Sample (November): "…your total spending across 1 card was ₹10,083.50 … a decrease of 29.3% from October 2026 …
  Fuel, accounting for 25.8% … ₹590.00 … 3 recurring charges … ₹15,048.00 annually."

### 8.3 "Overview · {Month YYYY}"
- 4 tiles (2 columns on mobile, 4 from 640px): "Net spend", "vs previous month" ("—" if no previous month), "Refunds
  netted", "Card costs". October sample: ₹14,264.40 · +0.2% · ₹1,299.00 · ₹0.00. November: ₹10,083.50 · -29.3%.
- Chart card titled "Net spend by month and card" (see 8.7), then `<details>` "Show as table" with columns "Month",
  one per card (e.g. "SAMPLE ••1234"), "Total", "Change". Note: "Net spend = purchases minus refunds. Payments, fees
  and interest are excluded."

### 8.4 Categories and merchants (2 columns from 1024px, stacked below)
- Card "Categories · {Month YYYY}": one row per category: name left, "₹amount · share%" right (muted), progress bar
  below. Empty: "No spending this month."
- Card "Top merchants · {Month YYYY}": table "Merchant", "Purchases", "Net spend" (top 5). October sample:
  AMAZON PAY 2 ₹5,849.00 · DMART AVENUE SUPERMARTS 1 ₹3,120.40 · INDIAN OIL FUEL 1 ₹2,200.00 · ZOMATO 1 ₹715.00 ·
  NETFLIX 1 ₹649.00.

### 8.5 "Recurring charges"
- Note: "Same merchant, amount within ±10%, 3 or more months in a row. Yearly = typical monthly amount × 12 (an estimate)."
- Two cards side by side from 1024px: "Subscriptions" and "Regular habits". Table: "Merchant" (category below in
  muted text-xs), "Typical / month", "Months seen" ("3 · Sep ’26 – Nov ’26"), "Yearly (est.)", plus a bold "Total" row.
  Min width 480px.
- Sample: Subscriptions: NETFLIX ₹649.00 → ₹7,788.00; SPOTIFY ₹119.00 → ₹1,428.00. Regular habits: SWIGGY
  ₹486.00 → ₹5,832.00.
- Empty: "No recurring subscriptions found." / "No other regular spending found."

### 8.6 "Cost of using your cards"
- Note: "Grouped by month like the rest of this report: fees and GST by the date they were charged. Finance charges
  (interest) have no transaction date, so they are grouped by **statement date**." ("statement date" in fg medium.)
- Line-by-line table: first column "Item" (sticky on horizontal scroll), one column per month ("Sep ’26"), then
  "Total". Rows shown only when non-zero, in this order: "Fees (late payment, annual, etc.)", "GST on fees", "Interest
  (finance charges)", "GST on interest", "Forex markup", "GST on forex markup", then a bold "Total" row. Empty cells "—".
- Sample:

  | Item | Sep ’26 | Nov ’26 | Dec ’26 | Total |
  |---|---|---|---|---|
  | Fees (late payment, annual, etc.) | — | ₹500.00 | — | ₹500.00 |
  | GST on fees | — | ₹90.00 | — | ₹90.00 |
  | Interest (finance charges) | — | — | ₹412.35 | ₹412.35 |
  | GST on interest | — | — | ₹74.22 | ₹74.22 |
  | Forex markup | ₹58.74 | — | — | ₹58.74 |
  | GST on forex markup | ₹10.57 | — | — | ₹10.57 |
  | Total | ₹69.31 | ₹590.00 | ₹486.57 | ₹1,145.88 |
- Empty: "No fees, interest or forex charges on your statements."

### 8.7 Chart
- Library: **Recharts** (`BarChart` in `ResponsiveContainer`), width 100%, height 260px, margins top 8 / right 8.
- Type: **stacked vertical bar chart**, one stack per month, one series per card (`stackId="spend"`).
- X axis: month short label ("Sep ’26"), muted 12px, no axis line, no ticks.
- Y axis: `inrCompact` (₹0, ₹4K, ₹8K…), muted 12px, width 60, no axis line.
- Grid: horizontal lines only, `#262c34`.
- Series colours by card order: `#0f9e8e`, `#e76624`, `#338ced`, `#d28e05`; 5th card onward folds into "Other cards"
  `#6b7280`. The colour stays with the card, not its rank.
- Bars: max width 48px, 2px `surface` stroke between segments, top corners radius 4 on the top series only.
- Legend: only when 2+ series; muted 12px.
- Tooltip: `surface` background, 1px `#262c34` border, radius 8, `fg` text, values in ₹ with 2 decimals; hover cursor
  `rgba(255,255,255,0.04)`.
- Accessibility: wrapper `role="img"`, `aria-label="Bar chart of monthly net spend by card. The same data is in the
  table below."`.
- Sample bars (one card): Sep ₹14,235.85 · Oct ₹14,264.40 · Nov ₹10,083.50.

### 8.8 States
- Empty: h1 + card "No spending yet. Upload a statement to see your report." + "Upload statement".
- Loading (own skeleton): 32×224px title bar, 96px card, four 80px tiles, 288px chart card, pulsing;
  `aria-label="Loading report"`.
- Error: "Could not load your report. Please refresh."

---

## 9. `/rewards`: rewards and reward efficiency

**Purpose:** points per card, their estimated value, and an estimate of rewards missed by not using the best card.

### 9.1 Header
h1 "Rewards" + SampleBadge + UnverifiedBadge (if any owned or linked product has an unverified rule). Status line
after saving: "Point value saved." (accent) or errors: "Enter a point value above ₹0 and up to ₹100, or leave it
empty to use the card's default." / "Could not save. Please try again." (danger).

### 9.2 "Points by card": one card per uploaded card
- Header row: card label (e.g. "SAMPLE ••1234") left; right: "Est. value **₹x** = {closing} pts × ₹{value}", or (no
  point value) "Set a point value below to see the rupee value."
- Table (min width 760px, scrolls on mobile): "Statement", "Opening", "Earned", "Redeemed", "Adjusted", "Expired",
  "Closing" (bold), "Expiring soon". Redeemed/expired show as negative numbers; expired null → "Not shown"; expiring
  soon null → "Not shown on your statement" (muted).
- Sample rows:

  | Statement | Opening | Earned | Redeemed | Adjusted | Expired | Closing | Expiring soon |
  |---|---|---|---|---|---|---|---|
  | 2026-10-01 | 4,200 | 312 | 0 | 0 | Not shown | 4,512 | Not shown on your statement |
  | 2026-11-01 | 4,512 | 298 | -2,000 | 0 | 0 | 2,810 | Not shown on your statement |
  | 2026-12-01 | 2,810 | 276 | 0 | 0 | -150 | 2,936 | 420 points expire on 31-01-2027 |
- Note: "Adjusted = closing − (opening + earned − redeemed − expired): anything the statement's summary doesn't explain."
- Footer (text-xs): "Rules: {product}" (+ " (point value from the product)"), or "Not linked to a product. **Link it
  in My cards**." (accent underlined link to `/cards`).
- No reward data: "No reward summary on this card's statements." No cards: "Upload a statement to see your points."

### 9.3 "Reward efficiency"
- Title row: h2 "Reward efficiency" + Estimate chip "Estimate" + UnverifiedBadge.
- Warning box when unverified: "Unverified rules: these figures use card rules that have not been checked against the
  issuer. Treat them as placeholders."
- No owned cards: card "Tell us which cards you hold to see what your spending could have earned." + `.btn` "Choose my
  cards" → `/cards`.
- No spending: "No spending yet. Upload a statement to compare."
- Otherwise:
  - 3 tiles (1 column on mobile, 3 from 640px): "Potential (best card per category)"; "Earned (from your statements)"
    (or "—" + note "Set point values for every card"); "Left on the table (estimate)" (never below ₹0; note "Your
    statements show more than this estimate" when negative).
  - Working line (text-sm muted): "Working: ₹{potential} potential − ₹{earned} earned = ₹{difference}. By your linked
    cards' rules you'd expect to have earned ₹{x}. Covers all uploaded statements; caps applied per calendar month."
  - Efficiency table card (min width 720px): "Category", "Spend", "Best card" ("No earning rule" if none), "Best rate"
    ("{n} pts/₹100" + muted second line "{x.xx}% back · ₹value"), "Actual rate" ("{x.xx}% back" + muted line "{cards}
    · ₹value", or "Card not linked"), "Difference" (₹ or "—").
  - Each row has `<details>` "Show working" with up to two columns: "Best owned card (with caps)" and "Card you used".
    Each line: "{Mon ’YY}: ₹{spend} on {card} × {rate}/₹100 = {points} pts **(cap reached)** × ₹{value} = ₹{value}",
    or "₹{spend} earns nothing (no earning rule on your cards) = ₹0.00". "(cap reached)" is orange.
  - Table note: "Estimate from card rules. Statements only report total points, so "actual rate" uses the rules of
    the card each purchase was made on. Spend over a monthly cap moves to your next best card."

### 9.4 "Point values (your assumptions)" (`id="point-values"`)
- Text: "What one point is worth to you in rupees. Leave empty to use the card's default."
- One row per owned product and per unlinked uploaded card: label, "₹" prefix, number input (step 0.01, 0.01–100,
  placeholder = default value or "Not set"), "per point", help line "Your value" | "Card default" | "Not set", and
  `.btn-ghost` "Save".
- None: "No cards to set."

### 9.5 States
- Empty (no cards and no owned products): card "No cards yet. Upload a statement, or tell us which cards you hold." +
  "Upload statement" (`.btn`) + "My cards" (`.btn-ghost`).
- Loading: shared skeleton. Error: "Could not load your rewards. Please refresh."

---

## 10. `/advisor`: purchase advisor

**Purpose:** rank the user's owned cards for one planned purchase by net value.

**Layout:** max width 768px, single column (desktop and mobile).
1. h1 "Purchase advisor"; muted subtitle "Which of your cards earns the most for a purchase, after forex charges."
2. Card form: label "What are you buying?"; text input (placeholder "₹80,000 laptop on Amazon", max 300 characters);
   `.btn` "Read" ("Reading…"); `.btn-ghost` "Enter manually". Mobile: the input takes the full first row, buttons
   below.
3. Status line (muted): "Check what we understood, then rank your cards." | "AI is unavailable, so please fill in the
   details yourself." | "Fill in the details." | "Describe the purchase first."
4. Confirm card (2 columns from 640px): h2 "Confirm the purchase"; "Amount (₹)" (number); "Category" (select: Food &
   Dining, Groceries, Shopping, Travel, Fuel, Bills & Utilities, Subscriptions, Health, Entertainment, Other);
   "Merchant (optional)"; checkbox "International purchase (forex markup applies)"; `.btn` "Rank my cards"
   ("Ranking…", disabled without an amount).
5. Results:
   - Title row: h2 "Your cards, best first" + Estimate chip + UnverifiedBadge.
   - Warning box when a card's forex markup is unknown and the purchase is international: "Some cards' forex markup is
     not confirmed. It is counted as ₹0 below, so those cards may rank higher than they should."
   - Ordered list of cards. Each `.card` (best card: accent border + accent pill "Best"):
     "{rank}. {product}" left, net value (text-lg semibold) right. Working list (text-sm muted):
     - per rule used: "₹{spend} × {rate} pts/₹100 ({rule}) = {points} pts" + " · {n} cap points already used this
       month" + " **(cap reached)**"; or "₹{spend} earns nothing (no earning rule, or cap used up)"
     - "Value: {points} pts × ₹{point value} = ₹{value}"
     - international: "Forex markup {x}%: −₹{markup} · GST 18% on markup: −₹{gst}"
     - unknown forex: "Forex markup: Not confirmed (counted as ₹0, so this card may look better than it is)" (orange)
     - "Net value: ₹{net}" (fg)
   - Footnote: "Annual fees are excluded. Caps count points already estimated for {YYYY-MM} from your saved
     statements. Based on card rules, not advice."
   - Errors (`role="alert"`): "Choose the cards you hold in My cards first." · "Enter an amount above ₹0 and pick a
     category." · "Could not load your cards. Please try again." · "Please sign in again."
- Example (from the engine tests): ₹80,000 international on a card with Shopping 5 pts/₹100 capped at 500, point
  value ₹0.25, forex 3.5% → 500 pts = ₹125.00, markup −₹2,800.00, GST −₹504.00, net −₹3,179.00; a card with 4
  pts/₹100, ₹0.50, forex 2% → ₹1,600.00 − ₹1,600.00 − ₹288.00 = −₹288.00 (ranked first).

---

## 11. `/ledger`: ledger and categorisation

**Purpose:** every transaction across statements, with filters, totals and an editable category.

1. Title row: h1 "Ledger" + SampleBadge.
2. Categorise card (only when rows need work; amber border): "{n} transactions are uncategorised or set to "Other" by
   default." + `.btn` "Categorise now" ("Categorising…") + the categorisation summary after it runs.
3. Filters card (GET form, `role="search"`; 5 columns from 640px, stacked on mobile): "Card" ("All cards" + card
   labels), "Month" ("All months" + "Nov 2026"…), "Category" ("All categories" + the 11 categories + "Uncategorised"),
   "Merchant" (search, placeholder "e.g. Amazon"), then "Apply" (`.btn`) and "Clear" (`.btn-ghost` → `/ledger`).
4. Totals tiles (2 columns on mobile, 4 from 640px; `aria-label="Totals for the filtered transactions"`): "Purchases",
   "Refunds", "Net spend", "Fees & interest".
5. Note: "Net spend = purchases + refunds. Payments, fees and interest are not counted as spend."
6. Table card (no padding, min width 760px): "Date", "Merchant" (merchant bold; raw description below in muted
   text-xs; chips: kind / currency / SampleBadge), "Card", "Amount" (right; negative amounts in accent), "Category"
   (select + source label below: "Your choice" | "Rule" | "AI suggestion" | "Default"; while saving "Applying to all
   {MERCHANT}…"; payments show "—").
   Example: 2026-09-22 · GITHUB · "GITHUB INC SAN FRANCISCO USD 20.00" · USD chip · SAMPLE ••1234 · ₹1,678.40.

**Categorisation summary:** "Categorised {n} transactions: {a} by rules, {b} by AI, {c} by your choices, {d} set to
Other." + optional amber notice (AI unavailable or error). Failure: "Categorisation failed: {error}".

**States:** empty: "No transactions yet. Upload a statement to fill your ledger." + "Upload statement"; no matches:
"No transactions match these filters."; error: "Could not load your transactions. Please refresh."

---

## 12. `/payments`: payment behaviour

**Purpose:** due dates, payment status and payment habits, from payment rows on the following statement.

1. Title row: h1 "Payments" + SampleBadge.
2. "Latest statement per card": cards in 2 columns from 768px. Each: card label (muted text-sm); status (text-lg
   semibold, coloured); "Due {YYYY-MM-DD} · ₹{total} (minimum ₹{min})"; "Utilisation {x.x%} = ₹{total} ÷ credit limit"
   (only with a limit). Under the grid: "As of {today}. Payment status comes from the payment rows on the following
   statement." Sample: "Due in 9 days" · "Due 2026-12-21 · ₹11,160.07 (minimum ₹558.00)" · "Utilisation 4.5% =
   ₹11,160.07 ÷ credit limit" · "As of 2026-12-12."
   - Status texts and colours: "Paid on time, in full" / "Paid on time (not in full)" (accent); "Paid late" (orange);
     "Not paid" (danger); "Due in {n} days" / "Due in 1 day" / "Due today" (fg); "Not yet paid: due {n} days ago
     (upload the next statement to confirm)" (danger). "Today" is the real date in India.
3. Metric tiles (2 columns from 640px):
   - "On-time rate" **50%**, "1 paid by due date ÷ 2 statements with a known outcome. On time = at least the minimum
     paid by the due date."
   - "Full-payment rate" **100%**, "2 paid in full ÷ 2 statements with a known outcome."
   - "—" when no statement has a known outcome.
4. "History" card (newest first, min width 760px): "Card", "Due date", "Total due", "Paid date", "Amount paid", "On
   time" ("Yes" | orange "No" | muted "Not known yet"), "Late fee", "Interest". Note: "Late fee (with its GST) and
   interest are those charged on the following statement."

   | Card | Due date | Total due | Paid date | Amount paid | On time | Late fee | Interest |
   |---|---|---|---|---|---|---|---|
   | SAMPLE ••1234 | 2026-12-21 | ₹11,160.07 | — | — | Not known yet | — | — |
   | SAMPLE ••1234 | 2026-11-21 | ₹14,264.40 | 2026-11-25 | ₹14,264.40 | No | ₹590.00 | ₹412.35 |
   | SAMPLE ••1234 | 2026-10-21 | ₹14,305.16 | 2026-10-18 | ₹14,305.16 | Yes | ₹0.00 | ₹0.00 |

**States:** empty: "No statements yet. Upload one to track due dates and payments." + "Upload statement"; error:
"Could not load your payments. Please refresh."

---

## 13. `/cards`: My cards (catalog)

**Purpose:** choose the card products the user holds, and link uploaded cards to a product.

1. h1 "My cards"; muted "Add the cards you hold. Rewards and the advisor compare your spending across them."
2. Status line: "Added to your cards." · "Removed from your cards." · "Linked." (accent) / "Could not save. Please try
   again." · "Could not link that card. Please try again." (danger).
3. Card "Uploaded cards": "Link each uploaded card to its product so its statements use that product's rules. Linking
   also adds it to your cards." One row per uploaded card: select labelled "{issuer} ••{last4}" (e.g. "SAMPLE ••1234")
   with "Not linked" + products grouped by issuer (`<optgroup>`), and `.btn-ghost` "Save link". Mobile: the select
   takes a full row. Empty: "No uploaded statements yet."
4. Card "Card catalog":
   - "Search cards" input (type search, placeholder "e.g. Millennia, Axis, Amazon"); filters by issuer + product as
     you type. No match: "No cards match "{query}"."
   - Groups in this order, each with a small muted heading: "HDFC Bank", "ICICI Bank", "SBI Card", "Axis Bank", any
     other issuer, then "Demo cards" (SAMPLE products). Demo cards are hidden once the user owns any real card, except
     demo cards they still own.
   - Card row (rounded-lg, 1px border; accent/60 border when owned): product name (medium) + issuer (muted text-xs);
     UnverifiedBadge; "Add" (`.btn`) or "Remove" (`.btn-ghost`). `<details>` "Rules ({n})":
     - line: "Forex markup: {x}% | Not confirmed · Annual fee: ₹x | Not confirmed · Point value: ₹x" ("Not
       confirmed" in orange)
     - one entry per rule: "**Everything else** | **{category}** · {rate} pts/₹100 · no cap | cap {n} pts/month (shared:
       {group})"; notes (muted); "Unverified" (orange) or "Verified {date}" · "Source" (accent underlined link, opens in
       a new tab).
   - Catalog after migration 0006 (7 real cards): HDFC Bank: Millennia Credit Card, Regalia Gold Credit Card, Swiggy
     HDFC Bank Credit Card · ICICI Bank: Amazon Pay ICICI Bank Credit Card, Coral Credit Card · SBI Card: Cashback SBI
     Card · Axis Bank: ACE Credit Card · Demo cards: Sample Dining, Sample Fuel Saver, Sample Rewards, Sample Shopper,
     Sample Travel. All rows currently show "Unverified".
   - Example rule line: "Merchant: amazon · 5 pts/₹100 · cap 1,000 pts/month (shared: millennia_5)".
5. States: empty catalog "No cards in the catalog yet."; error "Could not load your cards. Please refresh."

---

## 14. `/settings`

**Purpose:** export data and delete the account. Max width 672px.

1. h1 "Settings".
2. Card "Export my data": "Download everything we hold about you as a JSON file." + `.btn-ghost` link "Download my
   data" → `/api/export` (downloads `cardiq-export.json`).
3. Card "Delete account" (danger/40 border, title in danger): "This permanently deletes your account, cards,
   statements, transactions, rewards and settings. It cannot be undone." Label "Type DELETE to confirm" + input
   (max width 320px) + `.btn-danger` "Delete my account".
   Errors: "Type DELETE exactly to confirm." · "We could not delete your account. Please try again."

---

## 15. Routes without UI

| Route | Purpose |
|---|---|
| `/auth/callback` | Completes the email-confirmation sign-in, then redirects |
| `/api/export` | Returns the user's data as a JSON download |
| (none) | There is no public landing page; `/` requires sign-in |

---

## 16. Must not change

### 16.1 Required copy
- **Consent screen:** all of §5, especially the four "What we collect and why" items, "Your files", the full "AI
  processing" paragraph, "Your control", and the checkbox text "I understand and agree to this, including AI
  processing of redacted text." Changing this text requires bumping `CONSENT_VERSION` so users consent again.
- **Upload:** "Used only to open the file in your browser. Never sent or saved."; the reconcile banner wording and
  the "save anyway" checkbox text.
- **Sample data:** the "Sample statement" badge wherever sample data appears, including per row in the ledger.
- **Estimates:** "Estimate" chips; "Left on the table (estimate)"; "Yearly (est.)" and "(an estimate)"; "Estimate from
  card rules…" note; "Based on card rules, not advice."; "Annual fees are excluded."
- **AI:** "Worded by AI." and "Every figure is calculated from your statements. This is an observation, not financial
  advice."
- **Unverified rules:** the "Unverified rules" badge, the orange "Unverified" per rule, the warning box text on
  Rewards, and "Not confirmed" for a missing forex markup or annual fee, plus the advisor forex warning.
- **Source links:** the "Source" link on every catalog rule.
- **Formulas shown to the user:** the "Adjusted = …" note, the efficiency "Working: …" line, both payment-rate
  formulas, "On time = at least the minimum paid by the due date.", "Net spend = …" notes, the card-cost grouping
  note ("grouped by statement date"), "Not shown on your statement" for a missing expiry.
- **Deletion:** "It cannot be undone." and the "Type DELETE to confirm" check (the server requires exactly `DELETE`).

### 16.2 Identifiers tests or behaviour rely on
- **`data-testid`:** none exist in the codebase.
- **Form field names read by server code (must stay):** consent `agree` (value "on"); settings `confirm`; report
  `month`; ledger `card`, `month`, `category`, `q`; rewards point value `key`, `value`; My cards `key`, `cardId`,
  `productKey`; upload `file`, `password`.
- **URL query values:** `/consent?error=unticked|save`; `/settings?error=confirm|delete`;
  `/rewards?saved=pv`, `?error=pv|save`; `/cards?saved=owned|removed|link`, `?error=save|link`.
- **Anchor:** `#point-values` on Rewards (used after saving a point value).
- **Element ids used for labels and headings (keep unique on each page):** login `email`, `password`; consent `what`,
  `files`, `ai`, `control`; upload `file`, `password`, `issuer`, `last4`, `product`, `products` (datalist), `sdate`,
  `ddate`, `opening`, `finance`, `total`, `min`, `limit`, `r-open`, `r-earn`, `r-red`, `r-exp`, `r-close`, `r-soon`,
  `txn-h`; ledger `f-card`, `f-month`, `f-cat`, `f-q`; report `month`, `summary-h`, `ov-h`, `cat-h`, `rec-h`, `cost-h`;
  rewards `pts-h`, `eff-h`, `pv-h`, `point-values`, `pv-*`; advisor `q`, `amt`, `cat`, `mer`, `rank-h`; payments
  `now-h`, `m-h`, `h-h`; cards `link-h`, `cat-h`, `card-search`, `link-{cardId}`; settings `export`, `delete`,
  `confirm`.
- **Accessibility hooks:** `role="alert"` on errors, `role="status"` on success/progress, `aria-live` on the reconcile
  banner and category source line, `aria-label`s on the chart, tables and per-row inputs ("Row {n} date" etc.),
  "Category for {merchant}", "Add {product}" / "Remove {product}".
