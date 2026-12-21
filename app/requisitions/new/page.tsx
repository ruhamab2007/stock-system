import { Suspense } from "react";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { PageSpinner } from "../../page-spinner";
import { RequestEditor } from "../request-editor";
import { readListParam } from "../request-links";

async function NewRequest({ searchParams }: Pick<PageProps<"/requisitions/new">, "searchParams">) {
  const { href } = readListParam((await searchParams).list);
  return <RequestEditor closeHref={href} />;
}

export default function NewRequestPage({ searchParams }: PageProps<"/requisitions/new">) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
    <IssuanceShell active="requests" title="สร้างใบขอเบิก">
      <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
        <NewRequest searchParams={searchParams} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}
