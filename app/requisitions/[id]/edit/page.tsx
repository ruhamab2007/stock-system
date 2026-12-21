import { notFound } from "next/navigation";
import { Suspense } from "react";
import { IssuanceShell } from "../../../material-issuance/issuance-shell";
import { PageSpinner } from "../../../page-spinner";
import { RequestEditor } from "../../request-editor";
import { positiveId, readListParam } from "../../request-links";

const title = "แก้ไขใบขอเบิก";
const fallback = <><h1 className="warehouse-page-title">{title}</h1><PageSpinner label="กำลังเปิดแบบฟอร์ม" /></>;

async function EditRequest({ params, searchParams }: PageProps<"/requisitions/[id]/edit">) {
  const id = positiveId((await params).id);
  if (!id) notFound();
  const { href } = readListParam((await searchParams).list);
  return <RequestEditor editId={id} closeHref={href} title={title} />;
}

export default function EditRequestPage(props: PageProps<"/requisitions/[id]/edit">) {
  return <Suspense fallback={<PageSpinner label="กำลังเปิดแบบฟอร์ม" />}>
    <IssuanceShell active="requests" title={title} hideTitle>
      <Suspense fallback={fallback}>
        <EditRequest {...props} />
      </Suspense>
    </IssuanceShell>
  </Suspense>;
}
