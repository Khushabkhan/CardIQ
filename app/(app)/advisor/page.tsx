import { Advisor } from "@/components/advisor/Advisor";

export default function AdvisorPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Purchase advisor</h1>
        <p className="text-muted">Which of your cards earns the most for a purchase, after forex charges.</p>
      </div>
      <Advisor />
    </div>
  );
}
