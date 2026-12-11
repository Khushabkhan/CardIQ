import { requireUser } from "@/lib/supabase/server";
import { UploadFlow } from "@/components/upload/UploadFlow";

export default async function UploadPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("card_rules").select("product");
  const products = [...new Set((data ?? []).map((r) => r.product as string))].sort();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Upload statement</h1>
      <UploadFlow products={products} />
    </div>
  );
}
