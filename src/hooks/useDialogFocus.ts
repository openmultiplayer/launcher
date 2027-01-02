import { KeyboardEvent, useLayoutEffect, useRef } from "react";

const focusable =
  "button, input, select, textarea, summary, a[href], [tabindex]";

export function useDialogFocus(onDismiss: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    (
      dialog?.querySelector<HTMLElement>("[data-initial-focus]") ?? dialog
    )?.focus();
    return () => {
      const active = document.activeElement;
      if (
        active &&
        active !== document.body &&
        active !== opener &&
        !dialog?.contains(active)
      )
        return;
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else document.querySelector<HTMLElement>("#legacy-grid")?.focus();
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      if (ref.current?.querySelector('[role="combobox"][aria-expanded="true"]'))
        return;
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
      return;
    }
    if (event.key !== "Tab") return;

    const controls = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(focusable)
    ).filter(
      (node) =>
        !node.hasAttribute("disabled") &&
        node.tabIndex >= 0 &&
        node.getClientRects().length
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    const target = document.activeElement;
    if (
      !first ||
      (event.shiftKey && (target === first || target === ref.current))
    ) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && target === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // React Native Web inputs stop key events during bubbling.
  return { ref, onKeyDownCapture: onKeyDown };
}
