import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageSpinner } from "../../page-spinner";

type HistoryPageProps = PageProps<"/material-issuance/history">;

async function HistoryRedirect({ searchParams }: HistoryPageProps) {
  const { year, material, requisition } = await searchParams;
  const query = new URLSearchParams();
  if (typeof year === "string" && /^(?:25)?\d{2}$/.test(year)) {
    query.set("year", year.length === 2 ? `25${year}` : year);
  }
  if (typeof material === "string") query.set("material", material);
  if (typeof requisition === "string") query.set("id", requisition);
  return redirect(query.size ? `/requisitions?${query}` : "/requisitions");
}

export default function HistoryPage(props: HistoryPageProps) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดรายการใบขอเบิก" />}>
    <HistoryRedirect {...props} />
  </Suspense>;
}
