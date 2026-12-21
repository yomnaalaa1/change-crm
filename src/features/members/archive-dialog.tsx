'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { archiveMembersAction, restoreMembersAction } from '@/features/members/actions';

export interface ArchiveItem {
  id: string;
  label: string;
}

interface ArchiveDialogProps {
  items: readonly ArchiveItem[];
  mode: 'archive' | 'restore';
  /** The button that opens the dialog. */
  trigger: ReactNode;
  onDone?: () => void;
}

const SHOWN_NAMES = 5;

/** Asks before deleting (hiding) or restoring members. Works for one member or many. */
export function ArchiveDialog({ items, mode, trigger, onDone }: ArchiveDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const archive = mode === 'archive';
  const count = items.length;
  const noun = count === 1 ? 'member' : 'members';
  const names = items.slice(0, SHOWN_NAMES).map((item) => item.label);

  function confirm() {
    setError(null);
    startTransition(async () => {
      const ids = items.map((item) => item.id);
      const result = archive
        ? await archiveMembersAction({ ids })
        : await restoreMembersAction({ ids });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOpen(false);
      onDone?.();
      router.refresh();
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {archive ? 'Delete' : 'Restore'} {count} {noun}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {archive
              ? 'They are hidden from the lists, search and targets. Their ID is kept and is never reused. You can bring them back from Archived members.'
              : 'They will show again in the members list.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="list-disc space-y-0.5 pl-5 text-sm font-semibold text-ink">
          {names.map((name, index) => (
            <li key={`${name}-${index}`}>{name}</li>
          ))}
          {count > SHOWN_NAMES && (
            <li className="list-none text-ink-muted">and {count - SHOWN_NAMES} more</li>
          )}
        </ul>
        {error !== null && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={archive ? 'danger' : 'primary'}
            disabled={pending}
            onClick={(event) => {
              // Keep the dialog open until the server answers.
              event.preventDefault();
              confirm();
            }}
          >
            {pending ? 'Working…' : archive ? 'Delete' : 'Restore'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
