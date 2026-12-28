---
title: Best Practices
description: Writing rules, component and comment conventions, and guardrails for the Developer Center repository.
navigation: false
layout: docs
---

# Best Practices

Use this page when you already know what you need to change and want the repo conventions and guardrails in one place.

For architecture and the file map, start with [Developer Center 101](/maintainers).

For page front matter and `_dir.yml` metadata, see [Front Matter Cheatsheet](/maintainers/front-matter-cheatsheet).

For landing-page ownership, module ordering, and sidebar file ownership, see [Navigation Map](/maintainers/navigation-map).

For step-by-step operational tasks, see [Maintenance Workflow](/maintainers/maintenance-workflow).

## How To Use This Page

Use this guide when you need conventions for:

- writing style, links and page structure
- Markdown components and content parsing
- comments and metadata
- CSS comment syntax
- the pre-commit hook
- deciding which layer should own a change
- avoiding common maintenance mistakes

If you need architecture, placement, or workflow steps, use the other maintainer pages linked above.

## Writing rules

These rules apply to new and changed text in every module.

### Model pages

Use these pages as models for structure, tone and level of detail. Where a page differs from the rules below, follow the rules.

| Type | Model | What to copy |
| --- | --- | --- |
| Guide with commands | [Send a transfer](/bridge/operating/send-a-transfer) | What the reader needs before starting, then numbered steps |
| Guide with code | [Listen for events](/web-client/guides/listen-for-events) | One task per section: what it does, the code, then when to use it |
| Concept page | [Burn and release](/bridge/how-it-works/burn-and-release) | A process explained in order, with the reason for each step |
| Concept page | [How the light client works](/web-client/concepts/how-the-light-client-works) | What something is, what it can do and what its limits are |
| Reference page | [Bridge contract](/bridge/reference/evm/bridge-contract) | Tables for state, functions and events, with links to the concept pages |

### Language

- Write in American English: "finalize", "behavior", "canceled", "gray". Code, code comments and identifiers keep their original spelling.
- Use full forms, not contractions: "does not", "cannot", "it is".
- Do not use em dashes. Use periods, commas, semicolons or parentheses.
- Use a colon to announce a list or a short payoff. If it joins two full sentences and the second only explains the first, write two sentences.
- Do not use hype words such as "powerful", "seamless", "robust" or "easy", and leave out "simply" and "just".
- Do not write about the page itself ("This page covers...").
- Write headings in sentence case.

### Content

- Describe what works now. Leave out planned features and placeholders. If readers need to know what is still coming, put it in the PR description.
- State the current rule or behavior without what it replaced. A new reader never knew the old version.
- Make claims only as strong as their source. Do not write "every", "always" or "never" unless the source says so.
- Do not mention version numbers of packages, apps or runtimes, or "available since". For Node.js, write "the latest LTS version".
- Give the value the reader needs, without the background on how you arrived at it.
- In concept pages, say what happens and leave out implementation details such as byte sizes, byte orders and internal math steps.
- Give costs as a total that covers the task, such as "about 1 POL per key". Leave out gas rates, costs per day and durations.
- Add an example where a technical part needs one. Use Alice, Bob and Charlie with real values, and show a changing value as a short sequence of steps.

### Links

- Put the link on the words it explains. Use separate sentences such as "See X" sparingly.
- Write link text in lowercase mid-sentence, unless it is a proper name or code.
- Link to the most specific heading. The anchor of a numbered heading starts with `_`, for example `#_2-wait-for-confirmations`.

### Structure

- Write for both people and AI tools: clear headings and unambiguous wording.
- Start an overview page with what the reader can do first, followed by context, code and next steps.
- Explain a concept where it first matters, then keep using the same term.
- Explain a fact fully in one place. Other pages keep the short version their reader needs, with a link. Do not cut text only to make a page shorter.
- Do not create a folder for a single file.

### Guides

- Address the reader as "you" in guides. In concept and reference pages, write "the user".
- Make sure that commands work when pasted as they are into zsh on macOS. Do not put `#` comments at the end of lines the reader pastes.
- If the reader has to copy a value from the output of a command, show an example output and say where the value goes.
- If a value may not be available yet, tell the reader to wait and give a command or check that shows when it is.
- If a guide uses more than one terminal, name the terminal in each step.
- Keep every warning and condition that applies to a step in the guide, even if a concept page explains it.
- Test a guide by pasting its commands in order, as a reader would. An automated test does not show the same problems.

### Diagrams

- Keep diagrams minimal: a short title, few labels and no subtitles inside boxes. The page carries the detail.
- Write one short line of alt text.

### Historical pages

The pages in `content/migration/` describe a past event. Fix only what was already wrong at that time, and check it against the release of that time. Leave what has changed since then as it is.

### Accuracy

- Check every claim against its source, such as the code, before you write it.
- Copy method names, config keys and other identifiers from the source. Never guess them.
- Check the code and test the behavior before you ask an expert. Ask about what the code cannot show, such as intent and open decisions.

## Components and content parsing

- Use the `::` syntax for Vue components in Markdown. Do not use HTML-style tags such as `<FaucetPlayground />`. The parser treats a self-closing tag as an opening tag, and the content after it disappears.

```md
::faucet-playground
::

::u-button{to="/path" label="Click me" color="primary"}
::
```

- In components that are rendered inside Markdown, load data with the native `fetch()` and a `ref`. Nuxt's `useFetch` and auto-imported `$fetch` do not work there.

```js
const data = ref({ items: [] })
fetch('/api/endpoint')
  .then(r => r.json())
  .then((result) => { data.value = result })
```

- Keep `contentHeading: false` in `nuxt.config.ts`. Without it, Nuxt Content uses the first paragraph of a page as its description.
- After you change how content is parsed (the remark plugins or the `content` settings in `nuxt.config.ts`), delete `.data/content/` and `.nuxt/`. Nuxt Content caches the parsed pages, so the change does not show up otherwise.

## Comment and Metadata Rules

Use front matter for page metadata.

Use HTML comments only when you intentionally need a hidden comment inside Markdown body content.

Do not use `//` as Markdown comment syntax.

### Markdown Example

```md
---
title: Example Page
description: Example metadata in front matter.
---

<!-- Internal maintainer note: revisit this example after the next design update. -->
```

### Rule of Thumb

- Use front matter for metadata such as `title`, `description`, `icon`, and `navigation.*`
- Use HTML comments for hidden Markdown comments
- Do not add new legacy metadata comments like `<!-- url -->`, `<!-- type -->`, or `<!-- summary -->` unless the team explicitly decides to keep using them

For the exact page and section metadata shape, use [Front Matter Cheatsheet](/maintainers/front-matter-cheatsheet).

## CSS Comment Conventions

CSS comments use `/* ... */`.

Do not use HTML comments in CSS.

Do not use `//` comments in CSS files.

### CSS Example

```css
/* Global typography tokens */
@theme {
  --font-sans: 'Mulish', sans-serif;
}
```

## Pre-commit hook

The repo has a pre-commit hook via `lint-staged` that runs `eslint --fix` on staged `js`, `ts`, `vue` and `md` files. It does not replace the [checks to run before you open a PR](/maintainers/maintenance-workflow#how-a-change-ships).

## Work In The Correct Layer

Use these rules of thumb before you start editing:

- `content/` is for authored docs and section metadata
- `app/components/` is for reusable local Vue UI
- `app/app.config.ts` is for shared app and component behavior
- `app/assets/css/main.css` is for global CSS, design tokens, and font-family changes
- `server/api/` is for remote-backed helpers and endpoints
- `scripts/` is for generated-doc refresh logic and other maintenance scripts

If the question is "which file owns placement or order?", use [Navigation Map](/maintainers/navigation-map).

If the question is "what steps should I follow to make this change?", use [Maintenance Workflow](/maintainers/maintenance-workflow).

## Maintenance Habits

Use these habits to avoid common mistakes:

- Do not treat `.nuxt/`, `.output/`, `.data/`, and `.wrangler/` as primary edit targets
- Decide whether the change belongs in `content/`, `app/`, `server/`, `scripts/`, or config before editing
- Prefer source-of-truth files over generated artifacts
- Verify navigation placement whenever you add docs
- Verify styling changes both in CSS tokens and in real rendered pages
