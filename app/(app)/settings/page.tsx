import { deleteAccount } from "../actions";

const ERRORS: Record<string, string> = {
  confirm: "Type DELETE exactly to confirm.",
  delete: "We could not delete your account. Please try again.",
};

export default async function Settings({ searchParams }: PageProps<"/settings">) {
  const { error } = await searchParams;
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="card space-y-3" aria-labelledby="export">
        <h2 id="export" className="font-medium">Export my data</h2>
        <p className="text-muted">Download everything we hold about you as a JSON file.</p>
        <a href="/api/export" className="btn-ghost">Download my data</a>
      </section>

      <section className="card space-y-3 border-danger/40" aria-labelledby="delete">
        <h2 id="delete" className="font-medium text-danger">Delete account</h2>
        <p className="text-muted">
          This permanently deletes your account, cards, statements, transactions, rewards
          and settings. It cannot be undone.
        </p>
        <form action={deleteAccount} className="space-y-3">
          <label htmlFor="confirm" className="label">Type DELETE to confirm</label>
          <input id="confirm" name="confirm" className="input max-w-xs" autoComplete="off" required />
          {typeof error === "string" && ERRORS[error] && (
            <p role="alert" className="text-danger">{ERRORS[error]}</p>
          )}
          <button className="btn-danger">Delete my account</button>
        </form>
      </section>
    </div>
  );
}
