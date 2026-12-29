import { useCallback, useEffect, useRef, useState } from "react";

export function useRecentNicknames(onSelect: (name: string) => void) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();

  const clearTimer = useCallback(() => clearTimeout(hideTimer.current), []);
  useEffect(() => clearTimer, [clearTimer]);

  const openDropdown = useCallback(() => {
    clearTimer();
    setDropdownOpen(true);
  }, [clearTimer]);

  const closeDropdown = useCallback(() => {
    clearTimer();
    hideTimer.current = setTimeout(() => setDropdownOpen(false), 150);
  }, [clearTimer]);

  const selectNickname = useCallback(
    (name: string) => {
      onSelect(name);
      clearTimer();
      setDropdownOpen(false);
    },
    [onSelect, clearTimer]
  );

  return { dropdownOpen, openDropdown, closeDropdown, selectNickname };
}
