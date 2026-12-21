import { Suspense } from "react";
import { IssuanceShell } from "../../material-issuance/issuance-shell";
import { PageSpinner } from "../../page-spinner";
import { RequestEditor } from "../request-editor";
import { readListParam } from "../request-links";

const title = "สร้างใบขอเบิก";
const fallback = <><h1 className="warehouse-page-title">{title}</h1><PageSpinner label="กำลังเปิดแบบฟอร์ม" /></>;

async function NewRequest({ searchParams }: Pick<PageProps<"/requisitions/new">, "searchParams">) {
  const { href } = readListParam((await searchParams).list);
  return <RequestEditor closeHref={href} title={title} />;
}

export default function NewRequestPage({ searchParams }: PageProps<"/requisitions/new">) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
    <IssuanceShell active="requests" title={title} hideTitle>
      <Suspense fallback={fallback}>
        <NewRequest searchParams={searchParams} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}
