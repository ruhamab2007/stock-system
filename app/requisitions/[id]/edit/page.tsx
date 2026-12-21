import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IssuanceShell } from "../../../material-issuance/issuance-shell";
import { PageSpinner } from "../../../page-spinner";
import { RequestEditor } from "../../request-editor";
import { positiveId, readListParam } from "../../request-links";

async function EditRequest({ params, searchParams }: PageProps<"/requisitions/[id]/edit">) {
  const id = positiveId((await params).id);
  if (!id) notFound();
  const { href } = readListParam((await searchParams).list);
  return <RequestEditor editId={id} closeHref={href} />;
}

export default function EditRequestPage(props: PageProps<"/requisitions/[id]/edit">) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
    <IssuanceShell active="requests" title="แก้ไขใบขอเบิก">
      <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
        <EditRequest {...props} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}
