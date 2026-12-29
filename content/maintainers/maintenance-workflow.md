---
title: Maintenance Workflow
description: Operational workflows for running the site, adding docs, adding UI, refreshing generated docs, and validating changes in the Developer Center repository.
navigation: false
layout: docs
---

# Maintenance Workflow

Use this page when you need the operational steps for working in the Developer Center repository.

For conventions and guardrails, see [Best Practices](/maintainers/best-practices).

For page front matter and `_dir.yml` metadata, see [Front Matter Cheatsheet](/maintainers/front-matter-cheatsheet).

For page placement, landing-page ownership, module ordering, and sidebar file ownership, see [Navigation Map](/maintainers/navigation-map).

## What This Page Is For

Use this guide when you need to:

- run the site locally
- set up the skills for writing docs
- plan a docs change
- add, change or move docs pages
- add hidden internal pages
- add a new section or module
- change UI in the correct layer
- work with remote-backed data
- refresh generated docs
- ship a change, from branch to merge

## Run the Site Locally

1. Use Node 22+.
2. Install dependencies:

```bash
pnpm install
```

3. Start the dev server:

```bash
pnpm dev
```

4. If port 3000 is already in use, run:

```bash
PORT=3001 HOST=127.0.0.1 pnpm dev
```

`pnpm install` runs `nuxt prepare`, so it may regenerate local Nuxt artifacts before you start the dev server.

## Set up the skills

The repo has two skills that help you write docs with an AI coding tool:

- [`grill-me`](https://github.com/nimiq/developer-center/tree/main/skills/grill-me) interviews you about a plan before you write.
- [`nimiq-audit`](https://github.com/nimiq/developer-center/tree/main/skills/nimiq-audit) checks pages against the writing rules, their sources and the component rules. It reports problems and does not fix them.

For Claude Code, copy them from the root of the repo into your personal skills folder:

```bash
mkdir -p ~/.claude/skills
cp -R skills/grill-me skills/nimiq-audit ~/.claude/skills/
```

For another tool, copy the two folders to the place where it reads skills. Copy them again when they change in the repo.

## Plan a docs change

For a new page, a new module or a big rewrite, agree on the plan before writing. Small fixes do not need this step.

1. Start with the [`grill-me` skill](#set-up-the-skills). It asks one question at a time, each with a recommended answer. Without an AI coding tool, work through the questions with a colleague.
2. Continue until three things are clear:
   - the scope: what changes and what stays as it is
   - the reader: who the page is for and what they already know
   - the content: what the page has to cover
3. Write the page.
4. Check it with the `nimiq-audit` skill or against the [writing rules](/maintainers/best-practices#writing-rules), and preview it locally.
5. Open a PR, as described in [how a change ships](#how-a-change-ships).

## Add a Normal Doc

1. Put the markdown file in the correct folder under `content/`.
2. Add front matter for the page.
3. Use `navigation.title` or `navigation.order` only when placement needs to be explicit.
4. If you are creating a new section, add `_dir.yml` as well.
5. In Protocol, Mini Apps and Bridge, check the order lists in `app/components/docs/DocsAsideLeftBody.vue`. They override `navigation.order` for the sections and pages they cover, and anything missing from a list goes to the end. Add the new page or section to the list.
6. Preview the page locally with `pnpm dev`.

Use [Front Matter Cheatsheet](/maintainers/front-matter-cheatsheet) for the metadata shape and [Navigation Map](/maintainers/navigation-map) for where the page should live.

## Change an existing page

1. If you start from an issue, check that the problem still exists.
2. Search the whole module for the same text, command or name, and decide for each match whether it needs the change too. For Mini Apps, also search `skills/mini-apps/`, which covers some of the same steps.
3. Make the change and preview the page locally.

## Move or rename a page

1. Move the file and update the links to it.
2. Add a redirect to `nitro.routeRules` in `nuxt.config.ts` for the old route.
3. Add a second redirect for the raw Markdown version, which `llms.txt` and the MCP server use:

```ts
export default defineNuxtConfig({
  nitro: {
    routeRules: {
      '/old/page': { redirect: '/new/page' },
      '/raw/old/page.md': { redirect: '/raw/new/page.md' },
    },
  },
})
```

4. If the page is in Protocol, Mini Apps or Bridge, update the order lists in `app/components/docs/DocsAsideLeftBody.vue`.
5. Open the old route locally and confirm that it leads to the new page.

## Add a Hidden Internal Page

1. Create the markdown file under the correct folder.
2. Add normal page front matter.
3. Set:

```yaml
navigation: false
```

That keeps the page routable without including it in generated navigation.

## Add a New Section

1. Create a nested folder under the correct module in `content/`.
2. Add `_dir.yml`.
3. Set `title`, `icon`, and `navigation.order` if label or order matters.
4. Add the section's pages.
5. Preview the sidebar locally and confirm the new section appears in the right place.

Use [Navigation Map](/maintainers/navigation-map) when you need to confirm which files control section order and sidebar behavior.

## Add a New Module

1. Create a new top-level folder under `content/`.
2. Add the module overview page at `content/<module>/index.md`.
3. Add `_dir.yml` if the module or its sections need folder metadata.
4. Add the module entry to `DOC_MODULES` in `app/utils/modules.ts`.
5. Add a card for the module to the "Choose your path" section in `content/index.md`.
6. Preview the site locally and confirm that the new module appears in the global module bar, has the expected sidebar, and has a homepage card that links to it.

Use [Navigation Map](/maintainers/navigation-map) for the exact ownership points and [Front Matter Cheatsheet](/maintainers/front-matter-cheatsheet) for the metadata syntax.

## Add or Change UI

1. Decide which layer owns the change:
   - `content/` for authored content
   - `app/components/` for reusable local Vue UI
   - `app/app.config.ts` for shared app and component behavior
   - `app/assets/css/main.css` for global CSS, design tokens, and fonts
2. Reuse existing Nuxt UI and local components before creating a new pattern.
3. Add or update the component or styling in the correct layer.
4. Preview the affected pages locally.
5. Run the checks in [how a change ships](#how-a-change-ships).

Use [Best Practices](/maintainers/best-practices) for the guardrails around comments and styling.

## Work with Remote-backed Data

1. Add or update a Nitro endpoint under `server/api/`.
2. Fetch the external data server-side with `$fetch`.
3. Cache the response in the endpoint instead of having docs pages fetch raw external data from the browser.
4. Point the UI or component at the local endpoint.

Current examples:

- `server/api/rpc-servers.get.ts`
- `server/api/blockchain-explorers.get.ts`

Both use `defineCachedEventHandler(...)` and fetch JSON from `nimiq/awesome`.

## Refresh Generated Docs

Use these commands when generated docs or their inputs need to be refreshed:

```bash
pnpm build:rpc
pnpm build:web-client
```

- `pnpm build:rpc` refreshes `data/openrpc-document.json` using `scripts/build-rpc.ts`
- `pnpm build:web-client` regenerates the web-client reference docs through Typedoc

Treat the scripts and their input data as the source of truth. Do not hand-maintain generated output when the script should be updated instead.

## How a change ships

1. Create a branch from the latest `main`:

```bash
git fetch origin
git switch --no-track -c <branch-name> origin/main
```

2. Make the change in the source-of-truth files. If your change touches the generated docs, run `pnpm build:rpc` or `pnpm build:web-client` and confirm that the changes in the generated files are intentional.
3. Run the checks locally:

```bash
pnpm lint
pnpm typecheck
pnpm build
```

The CI workflow runs only `pnpm lint` and `pnpm typecheck`, so run `pnpm build` yourself. It prerenders the pages and fails if one of them cannot be rendered.

4. If you changed content, navigation, styling or UI, run `pnpm dev` and check the affected pages, including their metadata and their place in the sidebar.
5. Commit the change. Commit a page when it is complete, not while it waits for an answer. Use a one-line message such as `docs(hub): explain the checkout flow`.
6. Push the branch and open a PR against `main`. Two or three sentences on what changes and why are enough for the description.
7. Wait for the preview deployment. Cloudflare builds one for the branch and posts the link as a comment on the PR. Open it and check the affected pages again.
8. Get a review and address the comments. GitHub does not require an approval before merging, so make sure that someone has reviewed the PR.
9. Merge the PR into `main`. The live site is built from `main`.

### Update an older branch

Merge `main` into an older branch before you push to it:

```bash
git fetch origin
git merge origin/main
```

Each push builds a preview with the configuration in that branch. Preview builds use their own content database, but a branch that does not have that setup yet writes to the production one and can replace the content of the live site.
