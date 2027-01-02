import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { defaultAppearance } from "../constants/defaultAppearance";
import { useModalPresence } from "../hooks/useModalPresence";
import { useTheme } from "../states/theme";
import { getPopupThemeVariables } from "./popupTheme";
import "./dropdownList.css";

interface DropdownListProps {
  onChange?: (value: string) => void;
  value?: string;
  items: string[];
  style?: StyleProp<ViewStyle>;
  ariaLabel?: string;
}

interface PanelPosition {
  left: number;
  top?: number;
  bottom?: number;
  width: number;
  maxHeight: number;
  placement: "top" | "bottom";
}

type DropdownCssProperties = CSSProperties &
  Record<`--dropdown-${string}`, string>;

const ITEM_HEIGHT = 34;
const OPTION_GAP = 2;
const PANEL_PADDING = 8;
const MAX_VISIBLE_ITEMS = 6;
const PANEL_GAP = 6;
const VIEWPORT_MARGIN = 10;

const DropdownList = memo<DropdownListProps>(
  ({ onChange, value, items, style, ariaLabel }) => {
    const { theme, themeType } = useTheme();
    const ui = defaultAppearance[themeType];
    const listId = useId().replace(/:/g, "");
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const shouldScrollActive = useRef(false);
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [position, setPosition] = useState<PanelPosition>();
    const { mounted: panelMounted } = useModalPresence(open, 100);
    const selectedIndex = items.indexOf(value ?? "");

    const flatStyle = useMemo<ViewStyle>(
      () => StyleSheet.flatten(style) ?? {},
      [style]
    );
    const { backgroundColor, ...containerStyle } = flatStyle;
    const triggerBackground =
      typeof backgroundColor === "string" ? backgroundColor : ui.inputFill;
    const colorVariables: Record<`--dropdown-${string}`, string> = {
      "--dropdown-bg": triggerBackground,
      ...getPopupThemeVariables(themeType, theme),
    };
    const rootStyle: DropdownCssProperties = {
      ...(containerStyle as CSSProperties),
      ...colorVariables,
    };

    const openMenu = useCallback(
      (startIndex?: number) => {
        shouldScrollActive.current = true;
        setActiveIndex(startIndex ?? (selectedIndex >= 0 ? selectedIndex : 0));
        setOpen(true);
      },
      [selectedIndex]
    );

    const selectItem = useCallback(
      (item: string) => {
        onChange?.(item);
        setOpen(false);
        triggerRef.current?.focus();
      },
      [onChange]
    );

    const moveActive = useCallback(
      (step: number) => {
        shouldScrollActive.current = true;
        setActiveIndex((current) => {
          if (!items.length) return -1;
          if (current < 0) return step > 0 ? 0 : items.length - 1;
          return (current + step + items.length) % items.length;
        });
      },
      [items.length]
    );

    const updatePosition = useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const visibleCount = Math.min(
        Math.max(items.length, 1),
        MAX_VISIBLE_ITEMS
      );
      const desiredHeight =
        visibleCount * ITEM_HEIGHT +
        Math.max(0, visibleCount - 1) * OPTION_GAP +
        PANEL_PADDING;
      const spaceBelow =
        window.innerHeight - rect.bottom - PANEL_GAP - VIEWPORT_MARGIN;
      const spaceAbove = rect.top - PANEL_GAP - VIEWPORT_MARGIN;
      const openUp = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
      const available = openUp ? spaceAbove : spaceBelow;
      setPosition({
        left: rect.left,
        width: rect.width,
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + PANEL_GAP }
          : { top: rect.bottom + PANEL_GAP }),
        maxHeight: Math.max(
          ITEM_HEIGHT + PANEL_PADDING,
          Math.min(desiredHeight, available)
        ),
        placement: openUp ? "top" : "bottom",
      });
    }, [items.length]);

    useLayoutEffect(() => {
      if (!open) return;
      updatePosition();
      const frame = requestAnimationFrame(updatePosition);
      const settle = window.setTimeout(updatePosition, 200);
      const onScroll = (event: Event) => {
        if (
          panelRef.current &&
          event.target instanceof Node &&
          panelRef.current.contains(event.target)
        )
          return;
        updatePosition();
      };
      window.addEventListener("resize", updatePosition);
      document.addEventListener("scroll", onScroll, true);
      return () => {
        cancelAnimationFrame(frame);
        window.clearTimeout(settle);
        window.removeEventListener("resize", updatePosition);
        document.removeEventListener("scroll", onScroll, true);
      };
    }, [open, updatePosition]);

    useEffect(() => {
      if (!open) return;
      setActiveIndex((current) =>
        current >= 0 && current < items.length
          ? current
          : selectedIndex >= 0
            ? selectedIndex
            : 0
      );
    }, [open, items.length, selectedIndex]);

    useLayoutEffect(() => {
      if (!open) {
        shouldScrollActive.current = false;
        return;
      }
      if (activeIndex < 0 || !shouldScrollActive.current) return;
      const option = panelRef.current?.querySelector<HTMLElement>(
        `[data-index="${activeIndex}"]`
      );
      if (!option) return;
      shouldScrollActive.current = false;
      option.scrollIntoView({ block: "nearest" });
    }, [open, panelMounted, activeIndex]);

    useEffect(() => {
      if (!open) return;
      const onWindowBlur = () => setOpen(false);
      window.addEventListener("blur", onWindowBlur);
      return () => window.removeEventListener("blur", onWindowBlur);
    }, [open]);

    function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          event.stopPropagation();
          if (open) moveActive(1);
          else openMenu(selectedIndex >= 0 ? selectedIndex : 0);
          break;
        case "ArrowUp":
          event.preventDefault();
          event.stopPropagation();
          if (open) moveActive(-1);
          else openMenu(selectedIndex >= 0 ? selectedIndex : items.length - 1);
          break;
        case "Home":
          if (!open) return;
          event.preventDefault();
          event.stopPropagation();
          shouldScrollActive.current = true;
          setActiveIndex(0);
          break;
        case "End":
          if (!open) return;
          event.preventDefault();
          event.stopPropagation();
          shouldScrollActive.current = true;
          setActiveIndex(items.length - 1);
          break;
        case "Enter":
        case " ":
          event.preventDefault();
          event.stopPropagation();
          if (!open) openMenu();
          else if (activeIndex >= 0 && items[activeIndex] !== undefined)
            selectItem(items[activeIndex]);
          else setOpen(false);
          break;
        case "Escape":
          if (!open) return;
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          break;
        case "Tab":
          setOpen(false);
          break;
      }
    }

    const panelStyle: DropdownCssProperties | undefined = position
      ? {
          position: "fixed",
          left: position.left,
          width: position.width,
          maxHeight: position.maxHeight,
          ...(position.top !== undefined
            ? { top: position.top }
            : { bottom: position.bottom }),
          zIndex: 200,
          ...colorVariables,
        }
      : undefined;

    return (
      <div className="dropdown-root" style={rootStyle}>
        <button
          ref={triggerRef}
          type="button"
          className="dropdown-trigger"
          role="combobox"
          aria-label={ariaLabel ? `${ariaLabel}: ${value ?? ""}` : value}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={panelMounted ? listId : undefined}
          aria-activedescendant={
            open && activeIndex >= 0
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          onClick={() => {
            if (open) setOpen(false);
            else openMenu();
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (open) setOpen(false);
          }}
        >
          <span className="dropdown-value">{value ?? ""}</span>
          <span className="dropdown-chevron" aria-hidden />
        </button>
        {open &&
          createPortal(
            <div
              className="dropdown-scrim"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setOpen(false)}
            />,
            document.body
          )}
        {panelMounted &&
          position &&
          panelStyle &&
          createPortal(
            <div
              ref={panelRef}
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className="dropdown-panel"
              data-state={open ? "open" : "closed"}
              data-placement={position.placement}
              style={panelStyle}
              onMouseDown={(event) => event.preventDefault()}
            >
              {items.map((item, index) => {
                const selected = item === value;
                return (
                  <div
                    key={item}
                    id={`${listId}-option-${index}`}
                    role="option"
                    aria-selected={selected}
                    className="dropdown-option"
                    data-index={index}
                    data-selected={selected ? "true" : undefined}
                    data-active={index === activeIndex ? "true" : undefined}
                    onMouseEnter={() => {
                      shouldScrollActive.current = false;
                      setActiveIndex(index);
                    }}
                    onMouseLeave={() => setActiveIndex(-1)}
                    onClick={() => selectItem(item)}
                  >
                    <span className="dropdown-check" aria-hidden>
                      {selected && (
                        <svg viewBox="0 0 16 16">
                          <path
                            d="M3.5 8.5 6.5 11.5 12.5 4.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="dropdown-option-label">{item}</span>
                  </div>
                );
              })}
            </div>,
            document.body
          )}
      </div>
    );
  }
);

DropdownList.displayName = "DropdownList";

export default DropdownList;
