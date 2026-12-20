import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  hint?: string;
  /** The main action, for example a button "Add a lead". */
  action?: ReactNode;
}

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line bg-surface px-4 py-8 text-center">
      <p className="text-base font-bold text-ink">{title}</p>
      {hint !== undefined && <p className="max-w-xs text-sm font-medium text-ink-muted">{hint}</p>}
      {action !== undefined && <div className="mt-2">{action}</div>}
    </div>
  );
}
