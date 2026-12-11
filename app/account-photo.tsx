"use client";

import { useState } from "react";

const placeholder = "/red-wyvern-ui-kit/img/user-placeholder.svg";

export function AccountPhoto({ uniStaffId }: { uniStaffId?: string }) {
  const photo = uniStaffId ? `https://apis.eng.psu.ac.th/personnel/v1/photo/${uniStaffId}.jpg` : placeholder;
  const [failed, setFailed] = useState<string>();
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external staff photo with placeholder fallback
    <img className="x-account-photo" src={failed === photo ? placeholder : photo} alt=""
      onError={() => setFailed(photo)} />
  );
}
