'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { deletePackageAction, setPackageSoldAction } from '@/features/packages/actions';
import type { ManagedPackage } from '@/features/packages/types';

interface DeletePackageSheetProps {
  item: Pick<ManagedPackage, 'id' | 'name' | 'sold'>;
  onClose: () => void;
  onDeleted: () => void;
  onHidden: () => void;
}

/** Confirms a delete in a bottom sheet. Packages in use can only be hidden instead. */
export function DeletePackageSheet({
  item,
  onClose,
  onDeleted,
  onHidden,
}: DeletePackageSheetProps) {
  const titleId = useId();
  const descriptionId = useId();
  const [inUse, setInUse] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);
    setPending(true);
    try {
      const result = await deletePackageAction({ id: item.id });
      setPending(false);
      if (result.ok) {
        onDeleted();
        return;
      }
      if (result.inUse === true) {
        setInUse(true);
        return;
      }
      setError(result.message);
    } catch {
      setPending(false);
      setError('Could not delete the package. Check your internet and try again.');
    }
  }

  async function handleHide() {
    setError(null);
    setPending(true);
    try {
      const result = await setPackageSoldAction({ id: item.id, sold: false });
      setPending(false);
      if (result.ok) {
        onHidden();
        return;
      }
      setError(result.message);
    } catch {
      setPending(false);
      setError('Could not hide the package. Check your internet and try again.');
    }
  }

  return (
    <Modal
      placement="bottom"
      layer={2}
      role="alertdialog"
      labelledBy={titleId}
      onClose={() => {
        if (!pending) onClose();
      }}
      dismissOnBackdrop={!pending}
    >
      <div className="space-y-3">
        {inUse ? (
          <>
            <h2 id={titleId} className="text-lg font-extrabold text-ink">
              {item.name} is in use
            </h2>
            <p id={descriptionId} className="text-sm font-medium text-ink-muted">
              Members or leads use this package, so it cannot be deleted.{' '}
              {item.sold
                ? 'Hide it instead so it is no longer offered or suggested.'
                : 'It is already hidden, so nothing else is needed.'}
            </p>
          </>
        ) : (
          <>
            <h2 id={titleId} className="text-lg font-extrabold text-ink">
              Delete {item.name}?
            </h2>
            <p id={descriptionId} className="text-sm font-medium text-ink-muted">
              This removes the package for good. If members or leads use it, it cannot be deleted
              and you can hide it instead.
            </p>
          </>
        )}

        {error !== null && (
          <p
            role="alert"
            className="rounded-button bg-danger-soft px-3 py-2 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
          {inUse ? (
            <>
              <Button
                variant="ghost"
                disabled={pending}
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Close
              </Button>
              {item.sold && (
                <Button
                  disabled={pending}
                  onClick={() => {
                    void handleHide();
                  }}
                  className="w-full sm:w-auto"
                >
                  {pending ? 'Hiding…' : 'Hide it instead'}
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                disabled={pending}
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => {
                  void handleDelete();
                }}
                className="w-full sm:w-auto"
              >
                {pending ? 'Deleting…' : 'Delete for good'}
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
