# Design system maintenance

This project uses `@actocodes/next-components` for shared UI patterns and
primitives. To upgrade it, update the package with pnpm, review the release
notes and `COMPONENTS.md`, then run the project's type-checks and tests:

```sh
pnpm update @actocodes/next-components
```

Design tokens are maintained in the IDP service template. To pull token changes,
run `copier update` and review the generated `tokens.css` changes before
merging. Keep application-specific styling in your own CSS rather than editing
the generated token file.
