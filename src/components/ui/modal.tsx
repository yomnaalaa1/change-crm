'use client';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';

import { cn } from '@/lib/cn';

type ModalPlacement = 'fullscreen' | 'bottom' | 'center' | 'wide';

const LAYER_CLASS: Record<1 | 2 | 3, string> = {
  1: 'z-40',
  2: 'z-50',
  3: 'z-[60]',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalProps {
  children: ReactNode;
  /** Called on Escape (and on a backdrop tap when dismissOnBackdrop is true). */
  onClose: () => void;
  /** id of the title inside the modal. */
  labelledBy?: string;
  /** Accessible name when there is no title element. */
  label?: string;
  role?: 'dialog' | 'alertdialog';
  placement?: ModalPlacement;
  /** Stack order: 1 = full-screen editor, 2 = delete sheet, 3 = small confirmation. */
  layer?: 1 | 2 | 3;
  dismissOnBackdrop?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

const modalStack: symbol[] = [];
let scrollLocks = 0;
let previousOverflow = '';

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.closest('[aria-hidden="true"]') === null,
  );
}

/**
 * A modal dialog that traps focus, closes on Escape, locks the page behind it and puts focus back
 * where it came from. Uses a stack so a delete sheet can sit above the full-screen editor.
 */
export function Modal({
  children,
  onClose,
  labelledBy,
  label,
  role = 'dialog',
  placement = 'center',
  layer = 1,
  dismissOnBackdrop = true,
  initialFocusRef,
  className,
}: ModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const id = Symbol('modal');
    const container = containerRef.current;
    modalStack.push(id);
    scrollLocks += 1;
    if (scrollLocks === 1) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const initial = initialFocusRef?.current ?? container;
    initial?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== id) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || container === null) return;
      const items = focusableIn(container);
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (first === undefined || last === undefined) return;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === container || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || active === container || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const index = modalStack.indexOf(id);
      if (index >= 0) modalStack.splice(index, 1);
      scrollLocks -= 1;
      if (scrollLocks === 0) {
        document.body.style.overflow = previousOverflow;
        previousOverflow = '';
      }
      if (previousFocus !== null && previousFocus.isConnected) previousFocus.focus();
    };
    // The dialog only sets up once per opening; callbacks are read through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialFocusRef is read on mount.
  }, []);

  if (placement === 'fullscreen') {
    return (
      <div
        className={cn('fixed inset-0 overflow-y-auto bg-app text-ink', LAYER_CLASS[layer])}
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget || !dismissOnBackdrop) return;
          onClose();
        }}
      >
        <div
          ref={containerRef}
          role={role}
          aria-modal="true"
          aria-labelledby={labelledBy}
          aria-label={label}
          tabIndex={-1}
          className={cn('min-h-full outline-none', className)}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'fixed inset-0 flex justify-center',
        placement === 'bottom' || placement === 'wide'
          ? 'items-end lg:items-center'
          : 'items-center',
        LAYER_CLASS[layer],
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onMouseDown={() => {
          if (dismissOnBackdrop) onClose();
        }}
      />
      <div
        ref={containerRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={label}
        tabIndex={-1}
        className={cn(
          'relative z-10 max-h-[90vh] w-full border border-line bg-surface text-ink shadow-card outline-none',
          placement !== 'wide' && 'overflow-y-auto p-5',
          placement === 'bottom' && 'max-w-lg rounded-t-card lg:rounded-card',
          placement === 'wide' &&
            'flex max-h-[92vh] max-w-[1100px] flex-col overflow-hidden rounded-t-card lg:mx-6 lg:rounded-card',
          placement === 'center' && 'mx-4 max-w-md rounded-card',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
