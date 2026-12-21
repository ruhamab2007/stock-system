"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageSpinner } from "../page-spinner";

/**
 * Same-route navigations (tabs, pager, search) keep the old UI until new content is ready.
 * Keying the boundary on the URL makes React show the spinner while the next view streams in.
 */
export function PendingBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return <Suspense key={`${pathname}?${search}`} fallback={<PageSpinner label="กำลังโหลดใบขอเบิก" />}>{children}</Suspense>;
}
