import { acceptConsent } from "./actions";

const COLLECTED = [
  ["Card issuer, product and last 4 digits", "To tell your cards apart. We never store full card numbers, CVV or passwords."],
  ["Statement summary and transactions", "To show spending, rewards, fees and due dates."],
  ["Your category corrections and settings", "So your choices are reused next time."],
  ["An activity log (consent, uploads, exports)", "So you can see what happened to your data."],
];

const ERRORS: Record<string, string> = {
  unticked: "Please tick the box to continue.",
  save: "We could not save your consent. Please try again; if it keeps failing, the database may not be set up.",
};

export default async function ConsentPage({ searchParams }: PageProps<"/consent">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-[28px] font-semibold tracking-tight">Before you start</h1>
      <section className="card space-y-3" aria-labelledby="what">
        <h2 id="what" className="font-medium">What we collect and why</h2>
        <ul className="space-y-2">
          {COLLECTED.map(([what, why]) => (
            <li key={what}>
              <span className="font-medium">{what}.</span>{" "}
              <span className="text-muted">{why}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card space-y-2" aria-labelledby="files">
        <h2 id="files" className="font-medium">Your files</h2>
        <p className="text-muted">
          Uploaded statements are read once and not stored. The PDF password is used
          only to open the file and is never saved.
        </p>
      </section>
      <section className="card space-y-2" aria-labelledby="ai">
        <h2 id="ai" className="font-medium">AI processing</h2>
        <p className="text-muted">
          We use an AI model hosted on Amazon Web Services (Amazon Bedrock; currently Amazon
          Nova, possibly Anthropic Claude) to suggest spending categories,
          read purchase questions and write report summaries. Before any text is sent,
          we remove card numbers, names, addresses and phone numbers. AI output is shown
          as an observation, never as a financial fact. All money figures are calculated
          from your statements.
        </p>
      </section>
      <section className="card space-y-2" aria-labelledby="control">
        <h2 id="control" className="font-medium">Your control</h2>
        <p className="text-muted">
          You can export all your data or delete your account at any time from Settings.
          Deleting removes everything we hold about you.
        </p>
      </section>
      <form action={acceptConsent} className="space-y-4">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="agree" required className="mt-1 size-4 accent-accent" />
          <span>I understand and agree to this, including AI processing of redacted text.</span>
        </label>
        {typeof error === "string" && ERRORS[error] && (
          <p role="alert" className="text-danger">{ERRORS[error]}</p>
        )}
        <button className="btn">Agree and continue</button>
      </form>
    </main>
  );
}
