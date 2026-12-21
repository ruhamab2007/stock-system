"use client";

import { useRouter } from "next/navigation";
import { GridPager } from "../grid-pager";

export function HistoryPager({ href, page, pageSize, total, maxPageSize, ariaLabel = "หน้ารายการใบขอเบิก" }: {
  ariaLabel?: string;
  href: string;
  page: number;
  pageSize: number;
  total: number;
  maxPageSize: number;
}) {
  const router = useRouter();

  function navigate(number: number, size: number) {
    const url = new URL(href, window.location.origin);
    if (number > 1) url.searchParams.set("page", String(number));
    url.searchParams.set("size", String(size));
    router.push(url.pathname + url.search, { scroll: false });
  }

  return <GridPager key={pageSize} ariaLabel={ariaLabel} page={page} pageSize={pageSize}
    total={total} maxPageSize={maxPageSize} onPage={(number) => navigate(number, pageSize)}
    onPageSize={(size) => navigate(1, size)} />;
}
