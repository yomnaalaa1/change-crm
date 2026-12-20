export interface TimelineItem {
  title: string;
  note?: string;
  /** Already formatted, for example "20 Dec 2026". */
  date: string;
}

export function Timeline({ items }: { items: readonly TimelineItem[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item, index) => (
        <li key={`${item.date}-${item.title}-${String(index)}`} className="flex gap-3">
          <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-brand" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink">{item.title}</p>
            {item.note !== undefined && (
              <p className="mt-0.5 text-sm font-medium text-ink-muted">{item.note}</p>
            )}
          </div>
          <p className="shrink-0 text-xs font-semibold text-ink-muted">{item.date}</p>
        </li>
      ))}
    </ol>
  );
}
