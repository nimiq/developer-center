---
name: nimiq-audit
description: "Audit documentation pages or modules in the Nimiq Developer Center for writing rules, accuracy, links and Markdown component problems. Use when the user says 'audit', 'check this page', 'check for issues', 'what is wrong with' or 'style check', or before opening a docs PR. Accepts a module name, a file path, or nothing (audits everything the current branch changes compared to main). Reports only and never fixes. Not for reviewing code changes."
---

# Nimiq Developer Center audit

Check Developer Center pages against the writing rules, check their claims against their sources, and check the components and settings they rely on. The output is a report. Do not fix anything unless the user asks.

## Scope

- **Module name** (`bridge`, `web-client`, ...): every page in `content/<module>/`, plus the Vue components and API routes those pages use.
- **File path:** that page, in depth.
- **Nothing named:** every file the current branch changes compared to `main`, committed or not:
  - `git fetch origin`, then `git diff --name-only $(git merge-base origin/main HEAD)...HEAD`
  - `git status --porcelain` for uncommitted and untracked files
  - On `main` itself, only the uncommitted changes.

Read every page in scope fully before reporting.

## 1. Writing rules

Read `content/maintainers/best-practices.md` before you start. Its "Writing rules" section is the source for this check. Do not work from memory, because the rules can change.

Apply the rules to new and changed text. On text the branch does not touch, report rule breaks as Low under **Existing text**. If the user asks to check a whole module against every rule, treat all of its text as in scope.

These searches find common breaks. Check each match by hand, because quoted code, code comments and identifiers keep their original spelling:

```bash
grep -rn "—" content/<module> --include='*.md'
grep -rnoE "\b[A-Za-z]+n['’]t\b|\b(it|they|you|we|that)['’](s|re|ll)\b" content/<module> --include='*.md'
grep -rnoE "\b[a-z]+(is|ys)(e|ed|es|ing|ation|ations)\b" content/<module> --include='*.md'
grep -rniE "\b(simply|just|easy|easily|powerful|seamless|robust|exciting)\b" content/<module> --include='*.md'
grep -rniE "\b(this|in this) (page|guide|section) (covers|explains|walks|focuses|describes)" content/<module> --include='*.md'
```

The third search looks for British spelling. It also matches correct words such as "otherwise", "exercise" and "raise".

For links, flag a page that relies on pointer sentences such as "See X", not every single one.

## 2. Accuracy

This check flags problems. It does not settle them.

1. **Find the source of each claim:** the code, the package's type definitions, the RPC document in `data/`, or a specification the page links to. Fetch a repository before you read it. If you cannot find the source, say so and ask the user.
2. **Flag every claim about behavior, numbers or identifiers** that you cannot trace to a source.
3. **Check identifiers** against the source: method and RPC names, config keys, constants, events, error messages, file paths and commands.
4. **Report what you cannot confirm as a `Question`**, with the places you looked. Never invent an identifier to fill a gap.

For the pages in `content/migration/`, check claims against the release of that time, as the writing rules describe.

## 3. Front matter and leftovers

- `title`, `description`, `icon`, `navigation.title` and `navigation.order` are present where the page needs them. See `content/maintainers/front-matter-cheatsheet.md`. A page without a `description` has no subtitle.
- The `description` matches the page.
- There is no `TODO`, placeholder text or unexplained block that is commented out.

## 4. Links and navigation

- Internal links and their anchors resolve against the current folder structure.
- No link or text uses a path from before a move. A moved page has redirects in `nuxt.config.ts` for the page and for its `/raw/...md` version.
- External links open a relevant page.
- A new page in `protocol`, `mini-apps` or `bridge` has its place in the order lists in `app/components/docs/DocsAsideLeftBody.vue`.

## 5. Components and settings

For every component, API route or config file the pages in scope use:

- Components in Markdown use `::kebab-case` with `{key="value"}` props, never HTML-style `<PascalCase />` tags, which make the rest of the page disappear.
- Components rendered inside Markdown load data with the native `fetch()` and a `ref`, not Nuxt's `useFetch` or auto-imported `$fetch`. `$fetch` imported from `ofetch`, as in `app/components/RpcMethod.vue`, is fine.
- `contentHeading: false` is still set in `nuxt.config.ts`.
- `remark-extract-title.mjs` extracts only the H1.
- Code blocks have the right language identifier.
- Examples import from `@nimiq/core` for bundlers and Node.js, and from `@nimiq/core/web` with `await init()` for browsers without a bundler.

## Report

Group the findings by severity:

- **Critical:** breaks rendering, states something false or misleads the reader.
- **High:** wrong code or identifiers, unverified claims on key behavior, or missing content a reader needs.
- **Medium:** writing rule breaks in new text, inconsistencies or missing metadata.
- **Low:** polish, and rule breaks in **Existing text**.

For each finding, give:

- **Issue:** one sentence.
- **File:** path and line.
- **Category:** `Bug`, `Writing`, `Accuracy`, `Improvement` or `Question` (needs a person to answer).
- **Detail:** the evidence, in short. For accuracy findings, include where you looked.

End with the count: `X critical, Y high, Z medium, W low`.
