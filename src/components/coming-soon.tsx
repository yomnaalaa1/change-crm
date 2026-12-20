import { EmptyState } from '@/components/ui/empty-state';

interface ComingSoonProps {
  title: string;
  /** For example "Phase 5". */
  phase: string;
}

/** A page that exists in the menu but is built in a later phase. */
export function ComingSoon({ title, phase }: ComingSoonProps) {
  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold text-ink">{title}</h1>
      <EmptyState
        title={`${title} is coming in ${phase}`}
        hint="The menu and login already work."
      />
    </div>
  );
}
