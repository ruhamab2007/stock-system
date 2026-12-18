"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment } from "react";

export type Crumb = { label: string; href?: string };

const HOME_HREF = "/requisitions";

function Icon({ name }: { name: string }) {
  return (
    <svg className="icon icon-sm" width="16" height="16" fill="currentColor" aria-hidden="true">
      <use href={`/red-wyvern-ui-kit/icons/free.svg#cil-${name}`} />
    </svg>
  );
}

/** Navbar-style breadcrumb row (kit `.x-crumbs-row`); render as the sibling right before the content area. */
export function PageCrumbs({ trail, isHome = false, containerClassName = "container-xxl" }: {
  trail: Crumb[];
  /** The system's real first page: no back button, home icon on the crumb. */
  isHome?: boolean;
  containerClassName?: string;
}) {
  const router = useRouter();
  const showBack = !isHome && trail.length > 1;

  return (
    <div className="x-crumbs-row"><div className={containerClassName}><div className="x-crumbs-bar">
      {showBack && <>
        <button type="button" className="x-crumbs-back" aria-label="ย้อนกลับ"
          onClick={() => (window.history.length > 1 ? router.back() : router.push(HOME_HREF))}>
          <Icon name="arrow-left" />ย้อนกลับ
        </button>
        <span className="x-crumbs-sep-v" />
      </>}
      <nav aria-label="breadcrumb">
        <ol className="x-crumbs">
          {trail.map((crumb, index) => {
            const last = index === trail.length - 1;
            const icon = index === 0 && isHome ? <Icon name="home" /> : null;
            return (
              <Fragment key={`${index}-${crumb.label}`}>
                {index > 0 && <li className="x-crumb-sep" aria-hidden="true">›</li>}
                <li>
                  {last || !crumb.href
                    ? <span className={last ? "x-crumb x-crumb-current" : "x-crumb"} aria-current={last ? "page" : undefined}>{icon}{crumb.label}</span>
                    : <Link className="x-crumb" href={crumb.href}>{icon}{crumb.label}</Link>}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </nav>
    </div></div></div>
  );
}
