import { redirect } from "next/navigation";
import { Suspense } from "react";

async function TrackingRedirect({ searchParams }: PageProps<"/requisitions/tracking">) {
  const previous = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["group", "page", "id", "editStatus"]) {
    const value = previous[key];
    if (typeof value === "string") query.set(key, value);
  }
  return redirect(query.size ? `/requisitions?${query}` : "/requisitions");
}

export default function TrackingPage(props: PageProps<"/requisitions/tracking">) {
  return <Suspense fallback={<p role="status">กำลังเปิดใบขอเบิก…</p>}>
    <TrackingRedirect {...props} />
  </Suspense>;
}
