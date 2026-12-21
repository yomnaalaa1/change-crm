import { Phone } from 'lucide-react';
import Link from 'next/link';

import { cn } from '@/lib/cn';

interface CallLinkProps {
  name: string;
  phone: string | null;
  phoneValid: boolean;
  /** Where to go when the phone is missing or invalid. */
  fallbackHref: string;
  /** 42px on the Today phone call list, 36px in cards and lanes. */
  large?: boolean;
  className?: string;
}

/** Round call button: dials a valid phone, otherwise opens the person's page. */
export function CallLink({
  name,
  phone,
  phoneValid,
  fallbackHref,
  large = false,
  className,
}: CallLinkProps) {
  const digits = phone?.replace(/\D/g, '') ?? '';
  const callable = phoneValid && digits !== '';
  const classes = cn(
    'flex flex-none items-center justify-center rounded-full bg-hero text-hero-ink',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    large ? 'size-[42px]' : 'size-9',
    className,
  );
  const icon = <Phone aria-hidden size={large ? 19 : 17} strokeWidth={2} />;
  const label = `Call ${name}`;

  if (callable) {
    return (
      <a href={`tel:+${digits}`} aria-label={label} className={classes}>
        {icon}
      </a>
    );
  }
  return (
    <Link href={fallbackHref} aria-label={label} className={classes}>
      {icon}
    </Link>
  );
}
