/** Eyebrow, serif title and intro used on the owner screens (A02, A06, A07, A08). */
export default function OwnerHeader({ eyebrow, title, intro, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-caption font-semibold uppercase tracking-wide text-rose">{eyebrow}</p>
        <h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>
        {intro && <p className="mt-2 text-small text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

/** Summary card. A null value is shown as "Not connected", never as zero. */
export function StatCard({ label, value, note, unavailable }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="text-small text-muted">{label}</p>
      {unavailable ? (
        <p className="mt-3 text-small text-muted">Not connected yet</p>
      ) : (
        <p className="mt-3 font-display text-2xl text-ink">{value}</p>
      )}
      <p className="mt-2 text-caption text-muted">{unavailable ?? note}</p>
    </div>
  )
}
