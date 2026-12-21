'use client';

import { useRouter } from 'next/navigation';
import { useId, type ReactNode } from 'react';

import { Modal } from '@/components/ui/modal';

/** A page shown as a dialog over the page behind it. Closing goes back. */
export function RouteModal({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const titleId = useId();
  return (
    <Modal
      placement="bottom"
      labelledBy={titleId}
      onClose={() => {
        router.back();
      }}
    >
      <h2 id={titleId} className="mb-4 font-display text-[22px] font-extrabold text-ink">
        {title}
      </h2>
      {children}
    </Modal>
  );
}
