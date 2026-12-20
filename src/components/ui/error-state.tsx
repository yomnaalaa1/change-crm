import { CircleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  /** Plain English: what went wrong and what to do next. */
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-card border border-line bg-danger-soft px-4 py-6 text-center"
    >
      <CircleAlert aria-hidden size={22} strokeWidth={2} className="text-danger" />
      <p className="max-w-xs text-sm font-semibold text-danger">{message}</p>
      {onRetry !== undefined && (
        <Button variant="ghost" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
