"use client";

import { CModalBody } from "@coreui/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FormPopup } from "../../material-issuance/form-popup";

export function TrackingRequestPopup({ title, closeHref, children }: {
  title: string;
  closeHref: string;
  children: ReactNode;
}) {
  const router = useRouter();

  return (
    <FormPopup title={title} size="xl"
      onClose={() => router.replace(closeHref, { scroll: false })}>
      <CModalBody>{children}</CModalBody>
    </FormPopup>
  );
}
