import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatEGP } from '@/lib/money';

interface SuggestionCardProps {
  packageName: string;
  /** Whole EGP. */
  price: number;
  /** Why this package, for example "Most bought in Ladies". */
  reason?: string;
  onAccept: () => void;
  onChange: () => void;
}

/** "Suggested for your target": one package and price. Yomna accepts or changes it. */
export function SuggestionCard({
  packageName,
  price,
  reason,
  onAccept,
  onChange,
}: SuggestionCardProps) {
  return (
    <Card className="border-brand/40 bg-brand-soft">
      <p className="text-xs font-bold text-brand-soft-ink">Suggested for your target</p>
      <p className="mt-1.5 text-base font-extrabold text-brand-soft-ink">{packageName}</p>
      <p className="text-2xl font-extrabold text-brand-soft-ink tabular-nums">
        {formatEGP(price)} <span className="text-sm font-bold">EGP</span>
      </p>
      {reason !== undefined && (
        <p className="mt-1 text-xs font-semibold text-brand-soft-ink">{reason}</p>
      )}
      <div className="mt-3 flex gap-2">
        <Button onClick={onAccept} className="flex-1">
          Accept
        </Button>
        <Button variant="ghost" onClick={onChange} className="flex-1">
          Change
        </Button>
      </div>
    </Card>
  );
}
