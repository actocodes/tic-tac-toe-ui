"use client";

import { useEffect, useId, useState, type ChangeEvent } from "react";
import { Icon } from "@actocodes/next-components";
import monitor from "@iconify-icons/lucide/monitor";
import moon from "@iconify-icons/lucide/moon";
import sun from "@iconify-icons/lucide/sun";

type ThemePreference = "system" | "light" | "dark";
const themeKey = "tic-tac-toe-theme";
const themeEvent = "tic-tac-toe-theme-change";

function isThemePreference(value: string): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/** Lets users follow the system color scheme or force a theme. */
export function ThemeSwitcher({ floatingError = false }: { floatingError?: boolean }) {
  const groupName = useId();
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    function sync(event: Event) {
      if (event instanceof CustomEvent && isThemePreference(event.detail)) {
        setPreference(event.detail);
      } else if (event instanceof StorageEvent && event.key === themeKey) {
        const value = event.newValue;
        const next = value && isThemePreference(value) ? value : "system";
        setPreference(next);
        if (next === "system") document.documentElement.removeAttribute("data-theme");
        else document.documentElement.dataset.theme = next;
      }
    }
    try {
      const saved = localStorage.getItem(themeKey);
      if (saved && isThemePreference(saved)) {
        setPreference(saved);
        if (saved === "system") document.documentElement.removeAttribute("data-theme");
        else document.documentElement.dataset.theme = saved;
      }
    } catch {
      setStorageError(true);
    }
    window.addEventListener(themeEvent, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(themeEvent, sync); window.removeEventListener("storage", sync); };
  }, []);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextPreference = event.currentTarget.value;
    if (!isThemePreference(nextPreference)) {
      throw new Error(`Unsupported theme preference: ${nextPreference}`);
    }

    setPreference(nextPreference);
    if (nextPreference === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.dataset.theme = nextPreference;
    }
    try {
      localStorage.setItem(themeKey, nextPreference);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    window.dispatchEvent(new CustomEvent(themeEvent, { detail: nextPreference }));
  }

  const options = [
    { value: "system", label: "System", icon: monitor },
    { value: "light", label: "Light", icon: sun },
    { value: "dark", label: "Dark", icon: moon },
  ] as const;

  return (
    <div className={floatingError ? "relative shrink-0" : undefined}>
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-elevated p-1"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="group relative inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full"
          title={option.label}
        >
          <input
            aria-label={option.label}
            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            type="radio"
            name={groupName}
            value={option.value}
            checked={preference === option.value}
            onChange={handleChange}
          />
          <span
            aria-hidden="true"
            className="type-label pointer-events-none flex min-h-9 items-center justify-center gap-2 rounded-full px-3 text-text-secondary transition-colors duration-fast ease-standard group-hover:bg-surface-overlay peer-checked:bg-brand-primary peer-checked:text-brand-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-brand-primary peer-focus-visible:outline-offset-2"
          >
            <Icon icon={option.icon} size={16} />
            <span className="hidden sm:inline">{option.label}</span>
          </span>
        </label>
      ))}
    </div>
    {storageError && <p role="alert" className={`type-caption text-status-error ${floatingError ? "absolute right-0 top-full z-10 mt-2 w-64 rounded-md border border-border-subtle bg-surface-elevated p-3" : ""}`}>Theme preference couldn&apos;t be saved. Check your browser storage settings.</p>}
    </div>
  );
}
