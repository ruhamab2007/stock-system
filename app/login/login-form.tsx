"use client";

import { useActionState, useState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm({ year }: { year: number }) {
  const [state, action, pending] = useActionState<LoginState | null, FormData>(signIn, null);
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <form action={action} className="d-grid gap-3">
      {state?.error && <p role="alert" className="alert alert-danger mb-0">{state.error}</p>}
      <div>
        <label className="form-label" htmlFor="login">ชื่อบัญชี</label>
        <input id="login" name="login" className="form-control" autoComplete="username"
          defaultValue={state?.login} maxLength={100} autoCapitalize="none" required />
      </div>
      <div>
        <label className="form-label" htmlFor="password">รหัสผ่าน</label>
        <div className="input-group">
          <input id="password" name="password" className="form-control" autoComplete="current-password"
            type={passwordVisible ? "text" : "password"} maxLength={256} required />
          <button type="button" className="btn btn-outline-secondary" aria-controls="password"
            aria-pressed={passwordVisible} onClick={() => setPasswordVisible(!passwordVisible)}>
            {passwordVisible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
          </button>
        </div>
      </div>
      <div>
        <label className="form-label" htmlFor="year">ปีงบประมาณ (พ.ศ.)</label>
        <input id="year" name="year" className="form-control" inputMode="numeric"
          defaultValue={state?.year || year} maxLength={4} pattern="(?:[0-9]{2}|25[0-9]{2})" required />
      </div>
      <button type="submit" className="btn btn-lg w-100 x-auth-submit" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
