"use client";

import { CModalBody } from "@coreui/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FormPopup } from "../../../material-issuance/form-popup";

export function ReceiptPopup({ closeHref, children }: { closeHref: string; children: ReactNode }) {
  const router = useRouter();
  const close = () => router.replace(closeHref, { scroll: false });

  return (
    <FormPopup title="รายละเอียดเอกสารรับเข้า" size="xl" onClose={close}>
      <CModalBody>{children}</CModalBody>
    </FormPopup>
  );
}
