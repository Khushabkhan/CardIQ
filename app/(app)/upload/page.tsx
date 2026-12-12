import { requireUser } from "@/lib/supabase/server";
import { UploadFlow } from "@/components/upload/UploadFlow";

export default async function UploadPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("card_rules").select("product");
  const products = [...new Set((data ?? []).map((r) => r.product as string))].sort();

  return (
    <div className="space-y-6">
      <div className="mr-auto"><h1 className="text-[28px] font-semibold tracking-tight">Upload statement</h1><p className="mt-1 text-sm text-fg-2">Read it in your browser, check that it reconciles, then save.</p></div>
      <UploadFlow products={products} />
    </div>
  );
}
