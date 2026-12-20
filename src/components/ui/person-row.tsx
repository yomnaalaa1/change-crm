import { MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Tag } from '@/components/ui/tag';

interface PersonRowProps {
  name: string;
  /** One line that says why this person is on the list. */
  reason: string;
  /** Phone in the 20XXXXXXXXXX format. Use null if the phone needs checking. */
  phone: string | null;
  /** Page of this person. */
  href?: string;
  /** Extra tags under the reason (ID, program, days left...). */
  tags?: ReactNode;
}

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export function PersonRow({ name, reason, phone, href, tags }: PersonRowProps) {
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-3 py-2.5">
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-extrabold text-brand-soft-ink"
      >
        {initial}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-ink">
          {href === undefined ? (
            name
          ) : (
            <Link href={href} className="inline-flex min-h-11 items-center">
              {name}
            </Link>
          )}
        </p>
        <p className="truncate text-xs font-medium text-ink-muted">{reason}</p>
        {tags !== undefined && <div className="mt-1 flex flex-wrap gap-1.5">{tags}</div>}
      </div>

      {phone === null ? (
        href === undefined ? (
          <Tag tone="warning">Check phone</Tag>
        ) : (
          // The label opens the person's page, where the phone is fixed.
          <Link
            href={href}
            aria-label={`Check phone of ${name}`}
            className="inline-flex min-h-11 items-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Tag tone="warning">Check phone</Tag>
          </Link>
        )
      ) : (
        <div className="flex shrink-0 items-center">
          <a
            href={`https://wa.me/${phone}`}
            aria-label={`WhatsApp ${name}`}
            className={`${ICON_BUTTON} bg-whatsapp-soft text-whatsapp`}
          >
            <MessageCircle aria-hidden size={20} strokeWidth={2} />
          </a>
          <a
            href={`tel:+${phone}`}
            aria-label={`Call ${name}`}
            className={`${ICON_BUTTON} bg-brand-soft text-brand-soft-ink`}
          >
            <Phone aria-hidden size={20} strokeWidth={2} />
          </a>
        </div>
      )}
    </div>
  );
}
