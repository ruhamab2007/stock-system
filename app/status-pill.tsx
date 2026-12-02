export function StatusPill({ tone, label }: {
  tone: "neutral" | "info" | "warn" | "ok" | "stop" | "brand";
  label: string;
}) {
  return (
    <span className={`x-pill x-pill-${tone}`}>
      {tone !== "brand" && <span className="x-pill-dot" aria-hidden="true" />}
      {label}
    </span>
  );
}
