'use client';

import { Target } from 'lucide-react';
import { useId, useState } from 'react';

import { Modal } from '@/components/ui/modal';
import { setTargetAction } from '@/features/money/actions';
import { SetTargetForm } from '@/features/money/set-target-form';

interface SetTargetDialogProps {
  month: string;
  monthLabel: string;
  current: number | null;
  className?: string;
}

/** The "Set the target" button and its dialog. Each academy has its own target. */
export function SetTargetDialog({ month, monthLabel, current, className }: SetTargetDialogProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
        className={className}
      >
        <Target aria-hidden size={19} strokeWidth={2.4} />
        Set the target
      </button>
      {open && (
        <Modal
          placement="bottom"
          labelledBy={titleId}
          onClose={() => {
            setOpen(false);
          }}
        >
          <h2 id={titleId} className="mb-3 font-display text-[22px] font-extrabold text-ink">
            {monthLabel} target
          </h2>
          <SetTargetForm
            month={month}
            current={current}
            action={setTargetAction}
            onSaved={() => {
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </>
  );
}
