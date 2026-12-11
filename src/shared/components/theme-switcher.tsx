"use client";

import { useState, type ChangeEvent } from "react";
import { Icon } from "@actocodes/next-components";
import monitor from "@iconify-icons/lucide/monitor";
import moon from "@iconify-icons/lucide/moon";
import sun from "@iconify-icons/lucide/sun";

type ThemePreference = "system" | "light" | "dark";

function isThemePreference(value: string): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/** Lets users follow the system color scheme or force a theme. */
export function ThemeSwitcher() {
  const [preference, setPreference] = useState<ThemePreference>("system");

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
  }

  const options = [
    { value: "system", label: "System", icon: monitor },
    { value: "light", label: "Light", icon: sun },
    { value: "dark", label: "Dark", icon: moon },
  ] as const;

  return (
    <div
      id="theme-switcher"
      role="radiogroup"
      aria-label="Color theme"
      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-elevated p-1"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="group relative inline-flex size-8 cursor-pointer items-center justify-center rounded-full"
          title={option.label}
        >
          <input
            aria-label={option.label}
            className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            type="radio"
            name="theme-preference"
            value={option.value}
            checked={preference === option.value}
            onChange={handleChange}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none grid size-full place-items-center rounded-full text-text-secondary transition-colors duration-fast ease-standard group-hover:bg-surface-overlay peer-checked:bg-surface-bg peer-checked:text-brand-primary peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-brand-primary peer-focus-visible:outline-offset-2"
          >
            <Icon icon={option.icon} size={16} />
          </span>
        </label>
      ))}
    </div>
  );
}
