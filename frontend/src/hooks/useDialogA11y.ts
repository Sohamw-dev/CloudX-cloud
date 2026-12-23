import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Keyboard and focus handling shared by the CloudX dialogs: Escape closes,
 * Tab cycles inside the panel instead of escaping to the page behind it,
 * and focus returns to the trigger when the dialog unmounts.
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>({
  onClose,
  active = true,
}: {
  onClose: () => void;
  active?: boolean;
}) {
  const panelRef = useRef<T | null>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;

    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusableItems = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []).filter(
        (item) => item.offsetParent !== null || item === document.activeElement
      );

    // Respect an explicit autoFocus target already placed inside the dialog.
    if (!panel?.contains(document.activeElement)) {
      const firstItem = focusableItems()[0];
      (firstItem ?? panel)?.focus?.();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const items = focusableItems();
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [active]);

  return panelRef;
}
