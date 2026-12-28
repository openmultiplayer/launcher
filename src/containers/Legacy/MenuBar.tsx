import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { Fragment, forwardRef, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LegacyButton, LegacyIcon, LegacyText } from "./Controls";
import { LegacyView, legacyColor as color, webStyle } from "./styles";

export type Command = {
  label: string;
  run: () => void;
  icon?: string;
  disabled?: boolean;
  checked?: boolean;
  separator?: boolean;
};

export function CommandIcon({ command }: { command: Command }) {
  return command.icon ? (
    <LegacyIcon src={command.icon} command disabled={command.disabled} />
  ) : null;
}

export function LegacyMenuPopup({
  label,
  children,
  style,
  onKeyDown,
}: {
  label: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  return (
    <LegacyView
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      style={[styles.popup, style]}
    >
      {children}
    </LegacyView>
  );
}

export const LegacyMenuItem = forwardRef<
  HTMLButtonElement,
  {
    command: Command;
    onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
  }
>(function LegacyMenuItem({ command, onClick }, ref) {
  return (
    <LegacyButton
      ref={ref}
      disabled={command.disabled}
      tabIndex={-1}
      role={command.checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={command.checked}
      style={{
        ...menuButton,
        display: "grid",
        gridTemplateColumns: "19px 1fr",
        justifyContent: "start",
        minHeight: 25,
        width: "100%",
        textAlign: "start",
        gap: 4,
      }}
      hoverStyle={menuHover}
      onClick={onClick ?? command.run}
    >
      <View aria-hidden>
        {command.checked ? (
          <LegacyText>✓</LegacyText>
        ) : (
          <CommandIcon command={command} />
        )}
      </View>
      {command.label}
    </LegacyButton>
  );
});

export default function MenuBar({
  menus,
}: {
  menus: { label: string; commands: Command[] }[];
}) {
  const [active, setActive] = useState(-1);
  const [tabStop, setTabStop] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const roots = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    let altAlone = false;
    const canFocusMenu = (event: globalThis.KeyboardEvent) =>
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !document.querySelector('[aria-modal="true"]') &&
      !(event.target as HTMLElement)?.closest("input, textarea, select");

    const focusMenu = (event: globalThis.KeyboardEvent) => {
      event.preventDefault();
      opener.current = document.activeElement as HTMLElement;
      roots.current[0]?.focus();
    };

    const keyDown = (event: globalThis.KeyboardEvent) => {
      if (event.repeat) return;
      altAlone = event.key === "Alt" && canFocusMenu(event);
      if (altAlone) event.preventDefault();
      if (event.key === "F10" && !event.altKey && canFocusMenu(event))
        focusMenu(event);
    };
    const keyUp = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Alt") return;
      if (altAlone && canFocusMenu(event)) focusMenu(event);
      altAlone = false;
    };
    const windowBlur = () => {
      altAlone = false;
    };

    document.addEventListener("keydown", keyDown);
    document.addEventListener("keyup", keyUp);
    window.addEventListener("blur", windowBlur);
    return () => {
      document.removeEventListener("keydown", keyDown);
      document.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", windowBlur);
    };
  }, []);

  useEffect(() => {
    if (active < 0) return;
    bar.current
      ?.querySelector<HTMLElement>("[role='menu'] button:not([disabled])")
      ?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!bar.current?.contains(event.target as Node)) setActive(-1);
    };
    const blur = () => setActive(-1);
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("blur", blur);
    };
  }, [active]);

  function handleKey(event: KeyboardEvent) {
    const current = Math.max(
      0,
      roots.current.indexOf(event.target as HTMLButtonElement)
    );
    if (event.key === "Escape") {
      if (active >= 0) {
        roots.current[active]?.focus();
        setActive(-1);
      } else opener.current?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const next =
        ((active < 0 ? current : active) +
          menus.length +
          (event.key === "ArrowRight" ? 1 : -1)) %
        menus.length;
      if (active < 0) roots.current[next]?.focus();
      else {
        setTabStop(next);
        setActive(next);
      }
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (active < 0) setActive(current);
      else {
        const choices = [
          ...(bar.current?.querySelectorAll<HTMLButtonElement>(
            "[role='menu'] button:not([disabled])"
          ) ?? []),
        ];
        const from = choices.indexOf(event.target as HTMLButtonElement);
        choices[
          (from + choices.length + (event.key === "ArrowDown" ? 1 : -1)) %
            choices.length
        ]?.focus();
      }
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <LegacyView
      role="menubar"
      style={styles.bar}
      ref={bar}
      onKeyDown={handleKey}
      onBlur={(event) => {
        if (!bar.current?.contains(event.relatedTarget)) setActive(-1);
      }}
    >
      {menus.map(({ label, commands }, index) => (
        <View key={label}>
          <LegacyButton
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={index === active}
            tabIndex={active < 0 && index === tabStop ? 0 : -1}
            onFocus={() => setTabStop(index)}
            style={{ ...menuButton, ...(index === active && menuHover) }}
            hoverStyle={menuHover}
            ref={(node) => {
              roots.current[index] = node;
            }}
            onClick={() => setActive(index === active ? -1 : index)}
            onPointerEnter={() => {
              if (active >= 0 && active !== index) setActive(index);
            }}
          >
            {label}
          </LegacyButton>
          {index === active && (
            <LegacyMenuPopup label={label} style={styles.dropDown}>
              {commands.map((command, commandIndex) => (
                <Fragment key={command.label}>
                  {commandIndex > 0 && command.separator && (
                    <LegacyView role="separator" style={styles.menuSeparator} />
                  )}
                  <LegacyMenuItem
                    command={command}
                    onClick={() => {
                      roots.current[index]?.focus();
                      setActive(-1);
                      command.run();
                    }}
                  />
                </Fragment>
              ))}
            </LegacyMenuPopup>
          )}
        </View>
      ))}
    </LegacyView>
  );
}

const menuButton = {
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: "2px 6px",
  borderRadius: 2,
  minHeight: 0,
};

const menuHover = { backgroundColor: color.hover, borderColor: color.softEdge };

const styles = StyleSheet.create({
  bar: { flexDirection: "row", minWidth: 0 },
  popup: webStyle({
    position: "absolute",
    minWidth: 184,
    maxWidth: "min(250px, 85vw)",
    backgroundColor: color.panel,
    border: `1px solid ${color.edge}`,
    borderTopWidth: 2,
    borderTopColor: color.accent,
    padding: 3,
    borderRadius: 3,
    boxShadow: "0 6px 16px #211a3260",
    zIndex: 10,
  }),
  menuSeparator: {
    height: 1,
    marginVertical: 3,
    marginHorizontal: 4,
    backgroundColor: color.softEdge,
  },
  dropDown: { top: "100%", marginTop: 2, start: 0 },
});
