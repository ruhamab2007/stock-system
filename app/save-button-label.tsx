export function SaveButtonLabel({ pending, label }: { pending: boolean; label: string }) {
  if (!pending) return label;

  return (
    <>
      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
      กำลังบันทึก…
    </>
  );
}
