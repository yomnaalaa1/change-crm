'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { useAcademy } from '@/components/academy-provider';
import { Button } from '@/components/ui/button';
import { IdConfirmCard } from '@/components/ui/id-confirm-card';
import type { AssignIdResult } from '@/features/members/actions';

interface AssignIdCardProps {
  personId: string;
  suggestedId: string;
  action: (input: unknown) => Promise<AssignIdResult>;
}

/** For a member with no ID: shows the next ID and saves it only after Yomna confirms. */
export function AssignIdCard({ personId, suggestedId, action }: AssignIdCardProps) {
  const router = useRouter();
  const { academy } = useAcademy();
  const [memberId, setMemberId] = useState(suggestedId);
  const inputId = useId();
  const [typing, setTyping] = useState(false);
  const [typedId, setTypedId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function confirm(manual: boolean) {
    setMessage(null);
    setSaving(true);
    try {
      const result = await action({
        personId,
        memberId: manual ? typedId : memberId,
        manual,
      });
      if (result.status === 'saved') {
        router.refresh();
      } else if (result.status === 'id-changed') {
        setMemberId(result.suggestedId);
        setMessage(`The next ID changed to ${result.suggestedId}. Please confirm it again.`);
      } else {
        setMessage(result.message);
      }
    } catch {
      setMessage('Could not save. Check your internet and try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-ink">This member has no ID yet.</p>
      <IdConfirmCard
        suggestedId={memberId}
        inGolds={academy === 'change'}
        disabled={saving}
        onConfirm={() => {
          void confirm(false);
        }}
      />
      {typing ? (
        <div className="space-y-2 rounded-card border border-line bg-surface p-4">
          <label htmlFor={inputId} className="block text-sm font-bold text-ink">
            Type the ID yourself
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              value={typedId}
              onChange={(event) => {
                setTypedId(event.target.value);
              }}
              autoComplete="off"
              autoCapitalize="none"
              placeholder={academy === 'change' ? 'cf601' : 'x12'}
              className="min-h-11 min-w-0 flex-1 rounded-button border border-line bg-surface px-3 text-base font-medium text-ink"
            />
            <Button
              disabled={saving}
              onClick={() => {
                void confirm(true);
              }}
            >
              Save ID
            </Button>
          </div>
          <p className="text-xs font-medium text-ink-muted">
            An ID that was used before can never be used again.
          </p>
        </div>
      ) : (
        <Button
          variant="ghost"
          className="w-full"
          onClick={() => {
            setTyping(true);
          }}
        >
          Type an ID myself
        </Button>
      )}
      {message !== null && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {message}
        </p>
      )}
    </div>
  );
}
