import { useEffect, useRef, type RefObject } from "react";

type UseDialogAccessibilityOptions = Readonly<{
  open: boolean;
  dialogRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}>;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

export function useDialogAccessibility({
  open,
  dialogRef,
  onClose,
}: UseDialogAccessibilityOptions) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const dialogElement = dialogRef.current;
    if (!dialogElement) return;
    const focusScope: HTMLElement = dialogElement;

    const previousFocus = document.activeElement;
    const focusable = () =>
      Array.from(
        focusScope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          !element.hasAttribute("disabled") &&
          element.getAttribute("aria-hidden") !== "true",
      );
    const first = focusable()[0];
    (first ?? focusScope).focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const elements = focusable();
      if (!elements.length) {
        event.preventDefault();
        focusScope.focus();
        return;
      }

      const firstElement = elements[0];
      const lastElement = elements[elements.length - 1];
      const focusIsInside = focusScope.contains(document.activeElement);
      if (event.shiftKey && (!focusIsInside || document.activeElement === firstElement)) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (!focusIsInside || document.activeElement === lastElement)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, dialogRef]);
}
