# Contributing

## What to contribute

- Bug fixes in existing components
- New components that fit the data pipeline or scraping use case
- Data adapters for platforms not yet covered (Crawlee, Firecrawl, Inngest, etc.)
- Accessibility improvements
- Documentation corrections

## Before you start

Open an issue to describe what you want to build. For new components, include the props API, what data it expects, and what problem it solves. This avoids overlap with components already being built.

## Adding a component

1. Source file in `registry/datacn/ui/<slug>.tsx`. Use the `json-viewer.tsx` reference implementation as a pattern.
2. Registry item in `registry/items/<slug>.json`. Declare `dependencies`, `registryDependencies`, and `files`.
3. Metadata in `content/components/<slug>.ts` as a `ComponentMeta` object. Set `status: "soon"` initially.
4. Demo in `components/demos/<slug>.tsx` as a default export using fixture data from `content/fixtures/`.
5. Tests in `tests/unit/<slug>.test.tsx`. Cover all acceptance criteria you define.
6. Run `pnpm registry:build`, `pnpm test`, and `pnpm typecheck` clean.
7. Set `status: "live"` in the metadata once all criteria pass.

## Code style

- TypeScript strict mode. No `any` unless unavoidable.
- Match the naming and formatting of existing components.
- No em dashes or marketing language in copy.
- Color is never the only signal for status.
- Every interactive control must have a keyboard path and an accessible label.

## Pull request checklist

- [ ] `pnpm test` passes
- [ ] `pnpm typecheck` passes
- [ ] Component installs cleanly into a fresh Next.js app
- [ ] Demo renders with realistic fixture data
- [ ] `status` set to `"live"` in `content/components/<slug>.ts`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
