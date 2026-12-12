import { Advisor } from "@/components/advisor/Advisor";

export default function AdvisorPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight">Purchase advisor</h1>
        <p className="mt-1 text-sm text-fg-2">Which of your cards earns the most for a purchase, after forex charges.</p>
      </div>
      <Advisor />
    </div>
  );
}
