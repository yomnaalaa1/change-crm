interface ToastProps {
  /** Show nothing when this is null. */
  message: string | null;
}

/** A short message like "Saved". Screen readers read it out. */
export function Toast({ message }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4 lg:bottom-8"
    >
      {message !== null && (
        <p className="rounded-chip bg-ink px-4 py-2.5 text-sm font-bold text-app shadow-card">
          {message}
        </p>
      )}
    </div>
  );
}
