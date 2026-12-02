import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentFiscalYear } from "@/lib/warehouse-account/fiscal-year";
import { readWarehouseSession } from "@/lib/warehouse-account/session";
import engineeringLogo from "../../public/engineering-psu.webp";
import { LoginForm } from "./login-form";

async function LoginContent() {
  if (await readWarehouseSession()) redirect("/requisitions");
  return <LoginForm year={currentFiscalYear()} />;
}

export default function LoginPage() {
  return (
    <main className="warehouse-login x-auth">
      <div className="container-fluid x-auth-stage px-3 px-md-4">
        <div className="x-auth-col mx-auto">
          <div className="card-group x-auth-card">
            <section className="card x-auth-form">
              <div className="card-body">
                <Image
                  src={engineeringLogo}
                  alt="คณะวิศวกรรมศาสตร์ มหาวิทยาลัยสงขลานครินทร์"
                  className="x-auth-mark"
                  sizes="(max-width: 320px) 75vw, 270px"
                />
                <div className="x-auth-accent my-3" aria-hidden="true" />
                <h1 className="x-auth-heading text-center mb-4">เข้าสู่ระบบ</h1>
                <Suspense fallback={<p role="status">กำลังโหลด…</p>}>
                  <LoginContent />
                </Suspense>
              </div>
            </section>
            <div className="card x-auth-brand align-items-center justify-content-center text-center px-4 py-5">
              <Image
                src="/red-wyvern-ui-kit/img/logo.svg"
                alt=""
                width={100}
                height={100}
                className="x-auth-logo"
              />
              <p className="x-auth-name">ระบบคลังวัสดุ</p>
              <p className="x-auth-faculty mb-0">
                คณะวิศวกรรมศาสตร์<br />มหาวิทยาลัยสงขลานครินทร์
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
