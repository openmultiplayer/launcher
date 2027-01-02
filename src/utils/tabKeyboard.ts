import type { KeyboardEvent } from "react";

export function handleTabListKeyDown<T extends string>(
  event: KeyboardEvent<HTMLElement>,
  values: readonly T[],
  selected: T,
  onChange: (value: T) => void
) {
  if (event.defaultPrevented || values.length === 0) return;
  const tabs = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')
  );
  if (tabs.length === 0) return;
  const focused = tabs.indexOf(document.activeElement as HTMLElement);
  const selectedIndex = values.indexOf(selected);
  const current = focused >= 0 ? focused : selectedIndex;
  if (current < 0) return;

  let next = current;
  switch (event.key) {
    case "ArrowRight":
      next = (current + 1) % values.length;
      break;
    case "ArrowLeft":
      next = (current - 1 + values.length) % values.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = values.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  event.stopPropagation();
  tabs[next]?.focus();
  if (next !== selectedIndex) onChange(values[next]);
}
