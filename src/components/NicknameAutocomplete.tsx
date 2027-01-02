import { t } from "i18next";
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
import { defaultAppearance, defaultSize } from "../constants/defaultAppearance";
import { legacyThemeVariables } from "../containers/Legacy/styles";
import { useModalPresence } from "../hooks/useModalPresence";
import { useTheme } from "../states/theme";
import {
  getLegacyPopupThemeVariables,
  getPopupThemeVariables,
  type PopupThemeVariables,
} from "./popupTheme";
import "./dropdownList.css";
import "./nicknameAutocomplete.css";

interface NicknameAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  onRemove: (name: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  initialFocus?: boolean;
  inline?: boolean;
  menuWidth?: number;
  menuAlign?: "start" | "end";
  style?: CSSProperties;
}

interface PanelPosition {
  left: number;
  top?: number;
  bottom?: number;
  width: number;
  maxHeight: number;
  placement: "top" | "bottom";
}

type AutocompleteCssProperties = CSSProperties &
  Record<
    `--autocomplete-${string}` | `--dropdown-${string}` | `--legacy-${string}`,
    string
  >;

const VIEWPORT_MARGIN = 10;
const PANEL_GAP = 6;
const MAX_VISIBLE_ITEMS = 5;
const MODERN_ROW_HEIGHT = 34;
const LEGACY_ROW_HEIGHT = 20;
const MODERN_OPTION_GAP = 2;

const NicknameAutocomplete = memo<NicknameAutocompleteProps>(
  ({
    id,
    value,
    onChange,
    suggestions,
    onRemove,
    placeholder,
    ariaLabel,
    initialFocus,
    inline = false,
    menuWidth,
    menuAlign = "start",
    style,
  }) => {
    const { theme, themeType, isLegacy } = useTheme();
    const ui = defaultAppearance[themeType];
    const listId = useId().replace(/:/g, "");
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const lastItemsRef = useRef<string[]>([]);
    const [open, setOpen] = useState(false);
    const [filterQuery, setFilterQuery] = useState<string | null>(null);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [position, setPosition] = useState<PanelPosition>();
    const rowHeight = isLegacy ? LEGACY_ROW_HEIGHT : MODERN_ROW_HEIGHT;
    const optionGap = isLegacy ? 0 : MODERN_OPTION_GAP;

    const filtered = useMemo(() => {
      if (!filterQuery) return suggestions;
      const query = filterQuery.trim().toLowerCase();
      if (!query) return suggestions;
      return suggestions.filter((name) => name.toLowerCase().includes(query));
    }, [suggestions, filterQuery]);
    const menuOpen = open && filtered.length > 0;
    const { mounted: panelMounted } = useModalPresence(menuOpen, 100);
    const displayItems = menuOpen ? filtered : lastItemsRef.current;
    const selectedName = value.trim().toLowerCase();

    useEffect(() => {
      if (menuOpen) lastItemsRef.current = filtered;
    }, [menuOpen, filtered]);

    const rootStyle = (
      isLegacy
        ? legacyThemeVariables(themeType === "dark")
        : {
            "--autocomplete-bg": inline ? "transparent" : ui.inputFill,
            "--autocomplete-text": theme.textPrimary,
            "--autocomplete-placeholder": inline
              ? theme.textSecondary
              : theme.textPlaceholder,
            "--autocomplete-accent": ui.accent,
            "--autocomplete-radius": `${defaultSize.radius}px`,
          }
    ) as AutocompleteCssProperties;
    const popupTheme: PopupThemeVariables = isLegacy
      ? getLegacyPopupThemeVariables(themeType === "dark")
      : getPopupThemeVariables(themeType, theme);

    const openMenu = useCallback(
      (resetFilter = true) => {
        const source = resetFilter ? suggestions : filtered;
        if (resetFilter) setFilterQuery(null);
        if (!source.length) {
          setOpen(false);
          return;
        }
        const selected = source.findIndex(
          (name) => name.toLowerCase() === selectedName
        );
        setActiveIndex(selected >= 0 ? selected : 0);
        setOpen(true);
      },
      [filtered, selectedName, suggestions]
    );

    const closeMenu = useCallback(() => {
      setOpen(false);
      setFilterQuery(null);
      setActiveIndex(-1);
    }, []);

    const updatePosition = useCallback(() => {
      const input = inputRef.current;
      if (!input) return;
      const rect = input.getBoundingClientRect();
      const width =
        typeof menuWidth === "number" ? menuWidth : Math.max(rect.width, 1);
      const preferredLeft =
        menuAlign === "end" ? rect.right - width : rect.left;
      const left = Math.min(
        Math.max(VIEWPORT_MARGIN, preferredLeft),
        Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)
      );
      const visibleCount = Math.min(
        Math.max(displayItems.length || filtered.length, 1),
        MAX_VISIBLE_ITEMS
      );
      const desiredHeight =
        visibleCount * rowHeight +
        Math.max(0, visibleCount - 1) * optionGap +
        8;
      const spaceBelow =
        window.innerHeight - rect.bottom - PANEL_GAP - VIEWPORT_MARGIN;
      const spaceAbove = rect.top - PANEL_GAP - VIEWPORT_MARGIN;
      const openUp = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
      const available = openUp ? spaceAbove : spaceBelow;
      setPosition({
        left,
        width,
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + PANEL_GAP }
          : { top: rect.bottom + PANEL_GAP }),
        maxHeight: Math.max(rowHeight + 8, Math.min(desiredHeight, available)),
        placement: openUp ? "top" : "bottom",
      });
    }, [
      displayItems.length,
      filtered.length,
      menuAlign,
      menuWidth,
      optionGap,
      rowHeight,
    ]);

    useLayoutEffect(() => {
      if (!menuOpen) return;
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
    }, [menuOpen, updatePosition]);

    useEffect(() => {
      if (!menuOpen) return;
      setActiveIndex((current) =>
        current >= 0 && current < filtered.length
          ? current
          : Math.max(
              filtered.findIndex((name) => name.toLowerCase() === selectedName),
              0
            )
      );
    }, [menuOpen, filtered, selectedName]);

    useLayoutEffect(() => {
      if (!menuOpen || activeIndex < 0) return;
      panelRef.current
        ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
        ?.scrollIntoView({ block: "nearest" });
    }, [menuOpen, panelMounted, activeIndex]);

    useEffect(() => {
      if (!menuOpen) return;
      const dismiss = (event: PointerEvent) => {
        const target = event.target as Node;
        if (
          rootRef.current?.contains(target) ||
          panelRef.current?.contains(target)
        )
          return;
        closeMenu();
      };
      const onWindowBlur = () => closeMenu();
      document.addEventListener("pointerdown", dismiss);
      window.addEventListener("blur", onWindowBlur);
      return () => {
        document.removeEventListener("pointerdown", dismiss);
        window.removeEventListener("blur", onWindowBlur);
      };
    }, [closeMenu, menuOpen]);

    const selectSuggestion = useCallback(
      (name: string) => {
        onChange(name);
        closeMenu();
      },
      [closeMenu, onChange]
    );

    const removeSuggestion = useCallback(
      (name: string) => {
        onRemove(name);
        if (filtered.length <= 1) closeMenu();
      },
      [closeMenu, filtered.length, onRemove]
    );

    const moveActive = useCallback(
      (step: number) => {
        setActiveIndex((current) => {
          if (!filtered.length) return -1;
          if (current < 0) return step > 0 ? 0 : filtered.length - 1;
          return (current + step + filtered.length) % filtered.length;
        });
      },
      [filtered.length]
    );

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      if (
        event.nativeEvent.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          event.stopPropagation();
          if (menuOpen) moveActive(1);
          else openMenu(false);
          break;
        case "ArrowUp":
          event.preventDefault();
          event.stopPropagation();
          if (menuOpen) moveActive(-1);
          else openMenu(false);
          break;
        case "Enter":
          if (menuOpen && activeIndex >= 0 && filtered[activeIndex]) {
            event.preventDefault();
            event.stopPropagation();
            selectSuggestion(filtered[activeIndex]);
          }
          break;
        case "Escape":
          if (menuOpen) {
            event.preventDefault();
            event.stopPropagation();
            closeMenu();
          }
          break;
        case "Tab":
          if (menuOpen) closeMenu();
          break;
        case "Delete":
          if (menuOpen && !value && activeIndex >= 0 && filtered[activeIndex]) {
            event.preventDefault();
            event.stopPropagation();
            removeSuggestion(filtered[activeIndex]);
          }
          break;
      }
    }

    const panelStyle = position
      ? ({
          position: "fixed",
          left: position.left,
          width: position.width,
          maxHeight: position.maxHeight,
          ...(position.top !== undefined
            ? { top: position.top }
            : { bottom: position.bottom }),
          zIndex: 200,
          ...popupTheme,
        } as AutocompleteCssProperties)
      : undefined;

    return (
      <div
        ref={rootRef}
        className="nickname-autocomplete"
        data-theme={isLegacy ? "legacy" : "modern"}
        data-inline={inline ? "true" : undefined}
        style={rootStyle}
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          className="nickname-autocomplete-input"
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next);
            setFilterQuery(next);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => openMenu()}
          onClick={() => {
            if (!menuOpen) openMenu();
          }}
          onBlur={closeMenu}
          onKeyDown={onKeyDown}
          style={style}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={menuOpen}
          aria-controls={panelMounted ? listId : undefined}
          aria-activedescendant={
            menuOpen && activeIndex >= 0
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          aria-keyshortcuts={menuOpen && !value ? "Delete" : undefined}
          data-initial-focus={initialFocus ? "" : undefined}
        />
        {panelMounted &&
          position &&
          panelStyle &&
          createPortal(
            <div
              ref={panelRef}
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className="dropdown-panel nickname-panel"
              data-theme={isLegacy ? "legacy" : "modern"}
              data-state={menuOpen ? "open" : "closed"}
              data-placement={position.placement}
              style={panelStyle}
              onMouseDown={(event) => event.preventDefault()}
            >
              {displayItems.map((name, index) => {
                const selected = name.toLowerCase() === selectedName;
                const removeLabel = t("remove_recent_nickname", {
                  nickname: name,
                });
                return (
                  <div
                    key={name}
                    id={`${listId}-option-${index}`}
                    role="option"
                    aria-selected={selected}
                    className="dropdown-option nickname-option"
                    data-index={index}
                    data-selected={selected ? "true" : undefined}
                    data-active={
                      index === activeIndex && menuOpen ? "true" : undefined
                    }
                    onMouseEnter={() => {
                      if (menuOpen) setActiveIndex(index);
                    }}
                    onClick={() => {
                      if (menuOpen) selectSuggestion(name);
                    }}
                  >
                    <span className="dropdown-option-label">{name}</span>
                    <button
                      type="button"
                      className="nickname-remove"
                      tabIndex={-1}
                      title={removeLabel}
                      aria-label={removeLabel}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (menuOpen) removeSuggestion(name);
                      }}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden>
                        <path
                          d="M4 4l8 8M12 4l-8 8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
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

NicknameAutocomplete.displayName = "NicknameAutocomplete";

export default NicknameAutocomplete;
