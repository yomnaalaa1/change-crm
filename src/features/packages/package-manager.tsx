'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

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
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  createPackageAction,
  deletePackageAction,
  setPackageSoldAction,
  updatePackageAction,
} from '@/features/packages/actions';
import { PackageForm, type PackageFormValues } from '@/features/packages/package-form';
import { formatEGP } from '@/lib/money';

export interface ManagedPackage extends PackageFormValues {
  id: string;
  sold: boolean;
  /** What the package costs in total (price x people when priced per person). */
  totalEgp: number;
}

function PackageRow({ item }: { item: ManagedPackage }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inUse, setInUse] = useState(false);
  const [pending, startTransition] = useTransition();

  function setSold(sold: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await setPackageSoldAction({ id: item.id, sold });
      if (!result.ok) setError(result.message);
      else router.refresh();
    });
  }

  if (editing) {
    return (
      <li className="py-3">
        <PackageForm
          initial={item}
          submitLabel="Save changes"
          onSubmit={(values) => updatePackageAction({ id: item.id, ...values })}
          onDone={() => {
            setEditing(false);
            router.refresh();
          }}
          onCancel={() => {
            setEditing(false);
          }}
        />
      </li>
    );
  }

  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={item.sold ? 'font-bold text-ink' : 'font-bold text-ink-muted'}>
            {item.name}
            {!item.sold && <span className="ml-2 text-xs font-semibold">Hidden</span>}
          </p>
          <p className="text-sm font-medium text-ink-muted tabular-nums">
            {formatEGP(item.totalEgp)} EGP
            {item.perPerson && item.peopleCount > 1 && (
              <>
                {' '}
                ({formatEGP(item.priceEgp)} × {item.peopleCount} people)
              </>
            )}
            {item.duration !== '' ? ` · ${item.duration}` : ' · no expiry'}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          aria-label={`Edit ${item.name}`}
          onClick={() => {
            setEditing(true);
          }}
        >
          Edit
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          aria-label={`${item.sold ? 'Hide' : 'Show'} ${item.name}`}
          onClick={() => {
            setSold(!item.sold);
          }}
        >
          {item.sold ? 'Hide' : 'Show'}
        </Button>
        <AlertDialog
          onOpenChange={(open) => {
            if (!open) {
              setError(null);
              setInUse(false);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="danger" aria-label={`Delete ${item.name}`}>
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the package for good. If members or leads already use it, it cannot be
                deleted. Hide it instead.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error !== null && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {error}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
              {inUse && item.sold ? (
                <AlertDialogAction
                  variant="primary"
                  onClick={() => {
                    setSold(false);
                  }}
                >
                  Hide it instead
                </AlertDialogAction>
              ) : (
                <AlertDialogAction
                  disabled={pending}
                  onClick={(event) => {
                    event.preventDefault();
                    setError(null);
                    startTransition(async () => {
                      const result = await deletePackageAction({ id: item.id });
                      if (result.ok) {
                        router.refresh();
                        return;
                      }
                      setError(result.message);
                      setInUse(result.inUse === true);
                    });
                  }}
                >
                  {pending ? 'Working…' : 'Delete'}
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {error !== null && !editing && (
        <p role="alert" className="mt-1 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </li>
  );
}

/** Add, edit, hide and delete the packages of one academy. */
export function PackageManager({ packages }: { packages: readonly ManagedPackage[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const onSale = packages.filter((item) => item.sold);
  const hidden = packages.filter((item) => !item.sold);

  return (
    <div className="space-y-4">
      {adding ? (
        <Card>
          <h2 className="mb-2 text-base font-extrabold text-ink">New package</h2>
          <PackageForm
            submitLabel="Add package"
            onSubmit={createPackageAction}
            onDone={() => {
              setAdding(false);
              router.refresh();
            }}
            onCancel={() => {
              setAdding(false);
            }}
          />
        </Card>
      ) : (
        <Button
          onClick={() => {
            setAdding(true);
          }}
          className="w-full"
        >
          Add a package
        </Button>
      )}

      <Card>
        <h2 className="text-base font-extrabold text-ink">On sale</h2>
        {onSale.length === 0 ? (
          <p className="mt-2 text-sm font-medium text-ink-muted">No packages on sale.</p>
        ) : (
          <ul className="divide-y divide-line">
            {onSale.map((item) => (
              <PackageRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </Card>

      {hidden.length > 0 && (
        <Card>
          <h2 className="text-base font-extrabold text-ink">Hidden (not offered any more)</h2>
          <ul className="divide-y divide-line">
            {hidden.map((item) => (
              <PackageRow key={item.id} item={item} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
