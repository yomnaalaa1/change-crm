import { Card } from '@/components/ui/card';
import { formatEGP, targetProgress } from '@/lib/money';

interface TargetCardProps {
  title?: string;
  target: number;
  achieved: number;
  expected: number;
}

/** Target, achieved, %, a stacked bar (achieved + expected) and the gap. */
export function TargetCard({
  title = 'Monthly target',
  target,
  achieved,
  expected,
}: TargetCardProps) {
  const progress = targetProgress(target, achieved, expected);
  const ahead = progress.gap < 0;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-ink">{title}</h3>
          <p className="mt-1 text-[28px] leading-none font-extrabold text-ink tabular-nums">
            {formatEGP(achieved)}
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            of {formatEGP(target)} EGP achieved
          </p>
        </div>
        <p className="text-2xl font-extrabold text-brand tabular-nums">
          {progress.achievedPercent}%
        </p>
      </div>

      <div
        role="img"
        aria-label={`Achieved ${progress.achievedPercent}%, expected ${progress.expectedPercent}%`}
        className="mt-3 flex h-3 overflow-hidden rounded-chip bg-divider"
      >
        <div className="bg-brand" style={{ width: `${progress.barAchievedPercent}%` }} />
        <div className="bg-bar-expected" style={{ width: `${progress.barExpectedPercent}%` }} />
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
        <div>
          <dt className="flex items-center gap-1.5 text-ink-muted">
            <span aria-hidden className="size-2 rounded-full bg-brand" />
            Achieved
          </dt>
          <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">{formatEGP(achieved)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-ink-muted">
            <span aria-hidden className="size-2 rounded-full bg-bar-expected" />
            Expected
          </dt>
          <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">{formatEGP(expected)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">{ahead ? 'Ahead by' : 'Gap'}</dt>
          <dd
            className={
              ahead
                ? 'mt-0.5 text-sm font-bold text-success tabular-nums'
                : 'mt-0.5 text-sm font-bold text-warning tabular-nums'
            }
          >
            {formatEGP(Math.abs(progress.gap))}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
