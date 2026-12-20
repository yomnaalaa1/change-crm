import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface IdConfirmCardProps {
  /** The suggested ID, for example cf600 or x1. */
  suggestedId: string;
  /** Change members are also in Gold's, so we remind Yomna to type the ID there herself. */
  inGolds: boolean;
  onConfirm: () => void;
  disabled?: boolean;
}

/** "Next ID — please confirm". The CRM only suggests. Yomna confirms. */
export function IdConfirmCard({ suggestedId, inGolds, onConfirm, disabled }: IdConfirmCardProps) {
  return (
    <Card className="border-2 border-brand">
      <p className="text-xs font-bold text-ink-muted">Next ID — please confirm</p>
      <p className="my-1 text-4xl font-extrabold text-brand tabular-nums">{suggestedId}</p>
      {inGolds && (
        <p className="text-xs font-medium text-ink-muted">
          Type this ID into Gold&apos;s yourself. The CRM never writes to Gold&apos;s.
        </p>
      )}
      <Button onClick={onConfirm} disabled={disabled} className="mt-3 w-full">
        Confirm {suggestedId}
      </Button>
    </Card>
  );
}
