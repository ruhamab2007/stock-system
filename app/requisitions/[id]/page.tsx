import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { PageSpinner } from "../../page-spinner";
import { RequestDetail } from "../request-detail";
import { positiveId, readListParam } from "../request-links";

async function RequestDetailContent({ params, searchParams }: PageProps<"/requisitions/[id]">) {
  const id = positiveId((await params).id);
  if (!id) notFound();
  const { href, history } = readListParam((await searchParams).list);
  return <RequestDetail id={id} history={history} listHref={href} />;
}

export default function RequestDetailPage(props: PageProps<"/requisitions/[id]">) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดใบขอเบิก" />}>
    <IssuanceShell active="requests" title="รายละเอียดใบขอเบิก" hideTitle>
      <Suspense fallback={<PageSpinner label="กำลังเปิดใบขอเบิก" />}>
        <RequestDetailContent {...props} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}
