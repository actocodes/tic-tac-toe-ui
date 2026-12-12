# Design tokens

`tokens.css` is generated from the IDP's canonical design tokens. Do not edit
the generated file directly. Run `copier update` to pull token updates from the
service template, then review the changes alongside your application customizations.

Use semantic Tailwind colors such as `bg-surface-bg`, `text-text-primary`, and
`bg-brand-primary` in the UI.

The root layout loads Playpen Sans with `next/font/google` and supplies it to
the design system through `--font-sans-override`. Next.js self-hosts the font
in the exported build.

Use the page's **Color theme** control to choose System, Light, or Dark. System
removes the `data-theme` attribute so the page follows the operating system
color-scheme preference; Light and Dark set that attribute to force a mode.
The selection is saved in browser storage and restored after a reload.

Light elevation combines a subtle border (`border-border-subtle`) with a soft
shadow (`shadow-sm`, `shadow-md`, or `shadow-lg`). Dark mode suppresses those
shadows and uses the pitch-black surface and border tokens instead.
