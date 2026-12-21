/** Centered primary spinner for Suspense fallbacks (CoreUI/Bootstrap `.spinner-border`). */
export function PageSpinner({ label = "กำลังโหลด…" }: { label?: string }) {
  return (
    <div className="page-spinner d-flex align-items-center justify-content-center" role="status">
      <div className="spinner-border text-primary">
        <span className="visually-hidden">{label}</span>
      </div>
    </div>
  );
}
