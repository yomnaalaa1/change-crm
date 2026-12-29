'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CallLogForm, type CallLogInput } from '@/components/call-log-form';
import { Button, buttonClassName } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { SuggestionCard } from '@/components/ui/suggestion-card';
import type { ActionResult } from '@/features/leads/actions';
import { formatEGP } from '@/lib/money';

export interface SuggestionView {
  packageId: string;
  packageName: string;
  totalEgp: number;
  reason: string;
}

export interface PackageChoice {
  id: string;
  name: string;
  totalEgp: number;
}

interface LeadActionsPanelProps {
  leadId: string;
  suggestion: SuggestionView | null;
  packages: readonly PackageChoice[];
  /** The package already confirmed for this lead. */
  confirmedName: string | null;
  /** Where to go in the queue after saving a call, or after skipping. */
  afterSaveHref: string;
  skipHref: string;
  /** Name of the lead after this one. */
  nextName: string | null;
  logCall: (input: unknown) => Promise<ActionResult>;
  confirmPackage: (input: unknown) => Promise<ActionResult>;
}

/** Log a call, and accept or change the suggested package. */
export function LeadActionsPanel({
  leadId,
  suggestion,
  packages,
  confirmedName,
  afterSaveHref,
  skipHref,
  nextName,
  logCall,
  confirmPackage,
}: LeadActionsPanelProps) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveCall(input: CallLogInput) {
    const result = await logCall({ leadId, ...input });
    if (!result.ok) throw new Error(result.message);
    router.replace(afterSaveHref);
  }

  async function choose(packageId: string) {
    setError(null);
    try {
      const result = await confirmPackage({ leadId, packageId });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setPicking(false);
      router.refresh();
    } catch {
      setError('Could not save. Check your internet and try again.');
    }
  }

  return (
    <div className="space-y-6">
      {confirmedName !== null && (
        <p className="text-sm font-bold text-ink">Package: {confirmedName}</p>
      )}

      {suggestion !== null && !picking && confirmedName !== suggestion.packageName && (
        <SuggestionCard
          packageName={suggestion.packageName}
          price={suggestion.totalEgp}
          reason={suggestion.reason}
          onAccept={() => {
            void choose(suggestion.packageId);
          }}
          onChange={() => {
            setPicking(true);
          }}
        />
      )}

      {(picking || suggestion === null) && packages.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ink">Pick a package</legend>
          <div className="flex flex-wrap gap-2">
            {packages.map((item) => (
              <Chip
                key={item.id}
                onClick={() => {
                  void choose(item.id);
                }}
              >
                {item.name} · {formatEGP(item.totalEgp)}
              </Chip>
            ))}
          </div>
          {picking && (
            <Button
              variant="ghost"
              className="mt-2"
              onClick={() => {
                setPicking(false);
              }}
            >
              Cancel
            </Button>
          )}
        </fieldset>
      )}

      {error !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <section aria-labelledby="log-call-heading">
        <h2 id="log-call-heading" className="mb-3 text-base font-extrabold text-ink">
          Log a call
        </h2>
        <CallLogForm
          onSave={saveCall}
          submitLabel="Save and next →"
          secondaryAction={
            <Link href={skipHref} replace className={buttonClassName('ghost', 'flex-1')}>
              Skip
            </Link>
          }
        />
        <p className="mt-2 text-center text-[13px] font-semibold text-ink-muted">
          {nextName === null ? 'This is the last lead' : `Next: ${nextName}`}
        </p>
      </section>
    </div>
  );
}
