---
title: Widgets JavaScript API
description: Reference for window.nimiqPay.widgets
icon: i-tabler:code
navigation:
  title: JavaScript API
  order: 11
---

# Widgets JavaScript API

Nimiq Pay adds `window.nimiqPay.widgets` to your Mini App's page. Your Mini App uses it to add its widgets to My Apps, send them states, give them tokens and clear them. This page lists each member with its parameters, results and rejections, and gives a TypeScript declaration to copy.

## Access

Nimiq Pay adds the object only to your page's top frame, on the origin Nimiq Pay opened. Frames your page embeds don't get it, and neither does a page your launch redirects to on another origin, `www.` included. Versions of Nimiq Pay without widgets don't have it either. Check for it first:

```js
const widgets = window.nimiqPay?.widgets
if (widgets) {
  // Show your Add to My Apps button
}
```

`@nimiq/mini-app-sdk` has no widget functions: call `window.nimiqPay.widgets` directly. The [TypeScript declaration](#typescript-declaration) below gives it types.

Having the object doesn't mean your widgets can be added:

- **While My Apps is off**, because the user hasn't turned on **Settings > Experimental > My Apps** or Nimiq has paused My Apps for everyone, `add`, `list`, `update(id, state)` and `setToken(id, token)` reject with `WIDGETS_DISABLED` (`list` resolves `[]` instead while a popup your page opened is open), without asking the user or contacting your site. `update(id, null)`, `setToken(id, null)` and `remove(id)` still apply.
- **While Nimiq blocks your site's widgets**, `add` rejects with `WIDGETS_BLOCKED`, `update(id, state)` and `setToken(id, token)` resolve `false`, and `list` resolves `[]`. `update(id, null)`, `setToken(id, null)` and `remove(id)` still apply.

Nimiq Pay doesn't tell your Mini App when either changes. Call again the next time it opens.

## TypeScript declaration

Copy the file that fits your project, and save it as `nimiq-pay-widgets.d.ts` in a folder your `tsconfig.json` includes, such as `src/`. Both versions declare the same types. Import them where you build states:

```ts
import type { NimiqPayWidgetError, WidgetState } from './nimiq-pay-widgets'
```

There are two versions because `@nimiq/mini-app-sdk` already declares `window.nimiqPay`, without `widgets`. Declaring `window.nimiqPay` again next to it fails type checking, so with the SDK the file adds `widgets` to the SDK's own `NimiqPayHostContext` type instead. That version is written for `@nimiq/mini-app-sdk` 0.2.6.

::code-group

```ts [Without the SDK]
// Types for window.nimiqPay.widgets in Nimiq Pay, widget format 1

export type WidgetValue
  = | { text: string }
    | { amount: string, currency: string }

export interface WidgetRow {
  label: string
  value: WidgetValue
  path?: string
}

export interface WidgetChart {
  kind: 'line' | 'bars'
  points: number[]
}

export interface WidgetImage {
  url: string
  sha256: string
  sendToken?: boolean
}

export type WidgetCountdown
  = | { label: string, until: number }
    | { label: string, untilNimiqHeight: number }

export type WidgetBackground
  = | { image: string | WidgetImage }
    | { chart: WidgetChart }

export interface WidgetContent {
  label?: string
  value: WidgetValue
  info?: string
  tone?: 'neutral' | 'positive' | 'attention' | 'negative'
  progress?: number
  countdown?: WidgetCountdown
  rows?: WidgetRow[]
  chart?: WidgetChart
  background?: WidgetBackground
  path?: string
}

export type WidgetTrigger
  = | { at: number }
    | { nimiqHeight: number }
    | { nimiqTx: string, status: 'confirmed' | 'failed' }
    | { nimiqPayment: { to: string, minValue: number, since: number } }
    | { polygonTx: string, status: 'confirmed' | 'failed' }

export interface WidgetTransition {
  on: WidgetTrigger
  /** null returns the widget to its resting state. */
  state: WidgetState | null
}

export interface WidgetRefresh {
  url: string
  /** Seconds between refreshes. */
  every: number
}

export interface WidgetState {
  content: WidgetContent
  expiresAt?: number
  next?: WidgetTransition[]
  refresh?: WidgetRefresh
}

export type NimiqPayWidgetErrorType
  = | 'WIDGETS_DISABLED'
    | 'WIDGETS_UNAVAILABLE_HERE'
    | 'NO_WIDGET_FILE'
    | 'WIDGET_FILE_UNREACHABLE'
    | 'INVALID_WIDGET_FILE'
    | 'WIDGETS_BLOCKED'
    | 'NO_SUCH_WIDGET'
    | 'MY_APPS_FULL'
    | 'MINI_APP_LIMIT'
    | 'INVALID_STATE'
    | 'INVALID_TOKEN'
    | 'INVALID_REQUEST'
    | 'INTERNAL_ERROR'

/** What a widget call rejects with: a plain object, not an Error. A call Nimiq Pay never answers rejects with an Error instead. */
export interface NimiqPayWidgetError {
  code: number
  message: string
  type: NimiqPayWidgetErrorType
}

export interface NimiqPayWidgets {
  /** The widget format this Nimiq Pay reads. */
  readonly version: number
  add: (id: string) => Promise<boolean>
  update: (id: string, state: WidgetState | null) => Promise<boolean>
  setToken: (id: string, token: string | null) => Promise<boolean>
  remove: (id: string) => Promise<boolean>
  list: () => Promise<string[]>
}

declare global {
  interface Window {
    nimiqPay?: {
      readonly language?: string
      readonly network?: 'mainnet' | 'testnet'
      readonly widgets?: NimiqPayWidgets
    }
  }
}
```

```ts [With @nimiq/mini-app-sdk]
// Types for window.nimiqPay.widgets in Nimiq Pay, widget format 1

import '@nimiq/mini-app-sdk'

export type WidgetValue
  = | { text: string }
    | { amount: string, currency: string }

export interface WidgetRow {
  label: string
  value: WidgetValue
  path?: string
}

export interface WidgetChart {
  kind: 'line' | 'bars'
  points: number[]
}

export interface WidgetImage {
  url: string
  sha256: string
  sendToken?: boolean
}

export type WidgetCountdown
  = | { label: string, until: number }
    | { label: string, untilNimiqHeight: number }

export type WidgetBackground
  = | { image: string | WidgetImage }
    | { chart: WidgetChart }

export interface WidgetContent {
  label?: string
  value: WidgetValue
  info?: string
  tone?: 'neutral' | 'positive' | 'attention' | 'negative'
  progress?: number
  countdown?: WidgetCountdown
  rows?: WidgetRow[]
  chart?: WidgetChart
  background?: WidgetBackground
  path?: string
}

export type WidgetTrigger
  = | { at: number }
    | { nimiqHeight: number }
    | { nimiqTx: string, status: 'confirmed' | 'failed' }
    | { nimiqPayment: { to: string, minValue: number, since: number } }
    | { polygonTx: string, status: 'confirmed' | 'failed' }

export interface WidgetTransition {
  on: WidgetTrigger
  /** null returns the widget to its resting state. */
  state: WidgetState | null
}

export interface WidgetRefresh {
  url: string
  /** Seconds between refreshes. */
  every: number
}

export interface WidgetState {
  content: WidgetContent
  expiresAt?: number
  next?: WidgetTransition[]
  refresh?: WidgetRefresh
}

export type NimiqPayWidgetErrorType
  = | 'WIDGETS_DISABLED'
    | 'WIDGETS_UNAVAILABLE_HERE'
    | 'NO_WIDGET_FILE'
    | 'WIDGET_FILE_UNREACHABLE'
    | 'INVALID_WIDGET_FILE'
    | 'WIDGETS_BLOCKED'
    | 'NO_SUCH_WIDGET'
    | 'MY_APPS_FULL'
    | 'MINI_APP_LIMIT'
    | 'INVALID_STATE'
    | 'INVALID_TOKEN'
    | 'INVALID_REQUEST'
    | 'INTERNAL_ERROR'

/** What a widget call rejects with: a plain object, not an Error. A call Nimiq Pay never answers rejects with an Error instead. */
export interface NimiqPayWidgetError {
  code: number
  message: string
  type: NimiqPayWidgetErrorType
}

export interface NimiqPayWidgets {
  /** The widget format this Nimiq Pay reads. */
  readonly version: number
  add: (id: string) => Promise<boolean>
  update: (id: string, state: WidgetState | null) => Promise<boolean>
  setToken: (id: string, token: string | null) => Promise<boolean>
  remove: (id: string) => Promise<boolean>
  list: () => Promise<string[]>
}

declare module '@nimiq/mini-app-sdk' {
  interface NimiqPayHostContext {
    readonly widgets?: NimiqPayWidgets
  }
}
```

::

The types describe what you send. Nimiq Pay checks every state again when it arrives, with the rules in [Content and States](/mini-apps/widgets/content-and-states), such as the length limits and the patterns of `amount` and `currency`. A text over its limit is cut, not refused.

## Methods

Every method but `list` takes a widget `id` from your widget file. An `id` that doesn't follow the [id rules](/mini-apps/widgets/widget-file#widget-fields) rejects with `INVALID_REQUEST` before anything else. Rejections are listed below in the order Nimiq Pay checks them. Any call can also reject with `INTERNAL_ERROR` when something fails inside Nimiq Pay.

### `add(id)`

Asks the user to add the widget to My Apps, with a sheet ([Consent sheets](#consent-sheets)).

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | string | The widget's `id` in your widget file. |

**Resolves** `true` when the widget is in My Apps: the user tapped **Add to My Apps**, or the widget was already in My Apps, which shows no sheet to add it. **Resolves** `false` when it isn't: the user tapped **Not now**, now or earlier while your Mini App stayed open; the sheet closed unanswered; or your page could no longer ask, because a popup opened or your Mini App closed.

**Rejects** with the types below. A type can appear twice, as the table follows the order of the checks.

| `type` | When |
| --- | --- |
| `WIDGETS_UNAVAILABLE_HERE` | A popup your page opened is open. |
| `WIDGETS_DISABLED` | My Apps is off. |
| `WIDGET_FILE_UNREACHABLE` | Nimiq Pay is still starting. Try again. |
| `NO_WIDGET_FILE` | Your site can't serve widgets ([How Nimiq Pay fetches the file](/mini-apps/widgets/widget-file#how-nimiq-pay-fetches-the-file)). |
| `WIDGETS_BLOCKED` | Nimiq has blocked your site's widgets. |
| `NO_WIDGET_FILE`, `WIDGET_FILE_UNREACHABLE`, `INVALID_WIDGET_FILE` | Nimiq Pay found no valid widget file for your page ([Where to put the file](/mini-apps/widgets/widget-file#where-to-put-the-file)). |
| `NO_SUCH_WIDGET` | The file declares no widget with that `id`. |
| `WIDGETS_UNAVAILABLE_HERE` | Nimiq Pay can't read the widgets in My Apps right now. |
| `MY_APPS_FULL` | My Apps is full: at most 10 widgets in My Apps in all. |
| `MINI_APP_LIMIT` | Your site has reached its share of My Apps: at most 6 widgets in My Apps for one site, all its Mini Apps together. |

Whether My Apps is on, whether your site can serve widgets, whether it is blocked, and the last three checks run again when the user taps **Add to My Apps**, as the sheet may have been open for a while.

- **Where it lands.** Adding a widget keeps your Mini App in My Apps if it isn't there yet. When the widget is your default widget, the first in your widget file, and your Mini App's tile is its icon, the icon turns into the widget, in its first shape in `sizes` or else the largest shape it lists that fits the page, and tiles in the way move aside on that page. When no shape fits, or the widget isn't the default, the widget gets its own tile after the last tile on the last page. If it doesn't fit there, it takes the first gap on that page where it fits, or else a new page.
- If the widget has a `refresh` in the widget file, Nimiq Pay refreshes it as soon as My Apps shows it.
- Calls for the same `id` made while one is waiting share its sheet and its answer. Calls for different ids show their sheets one after the other.
- `add` uses the widget file Nimiq Pay last read for your page ([When Nimiq Pay reads the file](/mini-apps/widgets/widget-file#when-nimiq-pay-reads-the-file)).

### `update(id, state)`

Replaces the widget's state, without asking the user.

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | string | The widget's `id`. |
| `state` | object or `null` | A [state](/mini-apps/widgets/content-and-states#states), or `null` to clear the widget ([Clearing and removing](#clearing-and-removing)). |

**Resolves** `true` when the state is applied. **Resolves** `false` when it isn't: the widget isn't in My Apps from your page's folder, Nimiq Pay finds no valid widget file for your page or can't reach it, Nimiq Pay is still starting or can't read the widgets in My Apps, Nimiq has blocked your site's widgets, or your Mini App closed first.

**Rejects** with:

| `type` | When |
| --- | --- |
| `INVALID_STATE` | `state` is missing, or is neither an object nor `null`. |
| `WIDGETS_UNAVAILABLE_HERE` | A popup your page opened is open. |
| `WIDGETS_DISABLED` | My Apps is off, and `state` is not `null`. |
| `INVALID_STATE` | The state breaks a rule. The message names the field ([Invalid state messages](/mini-apps/widgets/errors#invalid-state-messages)). |

- Nimiq Pay checks the state's rules only once it has found your widget file. Without a file, an invalid state resolves `false`.
- A refused state changes nothing: the card keeps its last good state.
- The new state replaces the whole state, its `next` and `refresh` included. It also ends "Open to reconnect" and "No longer available".
- Its refresh, if it has one, first runs after its interval.
- Images in the state download once the user has left your Mini App.

### `setToken(id, token)`

Stores a token for the widget. Nimiq Pay sends it as `Authorization: Bearer <token>` with the widget's refreshes, and with its images marked `sendToken`. Nothing reads it back.

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | string | The widget's `id`. |
| `token` | string or `null` | 1 to 2048 visible ASCII characters, or `null` to clear the widget and its token ([Clearing and removing](#clearing-and-removing)). |

**Resolves** `true` once the token is stored. **Resolves** `false` when it isn't: the widget isn't in My Apps from your page's folder, Nimiq Pay finds no valid widget file for your page or can't reach it, Nimiq Pay is still starting or can't read the widgets in My Apps, Nimiq has blocked your site's widgets, your Mini App closed first, or Nimiq Pay couldn't store it.

**Rejects** with:

| `type` | When |
| --- | --- |
| `INVALID_TOKEN` | `token` is neither `null` nor 1 to 2048 visible ASCII characters. Nothing is stored. |
| `WIDGETS_UNAVAILABLE_HERE` | A popup your page opened is open. |
| `WIDGETS_DISABLED` | My Apps is off, and `token` is not `null`. |

- **A different token clears what came with the one before:** the widget's state, and the images downloaded with that token. A first token, or the same token again, clears nothing. So set the token, then send the state with `update`. The two apply in the order you call them; wait for `setToken` to resolve `true` when you want to send the state only to a widget that got the token.
- A token ends "Open to reconnect" and "No longer available".
- A new token, or any token while refreshes are paused or stopped, makes the next refresh due at once. If your server answered with `Retry-After`, the refresh still waits until then.
- [Give a widget a token](/mini-apps/widgets/per-user-widgets#give-a-widget-a-token) shows the whole flow.

### `remove(id)`

Removes the widget from My Apps, without asking the user.

| Parameter | Type | Description |
| --- | --- | --- |
| `id` | string | The widget's `id`. |

**Resolves** `true` once the removal is stored, even when no widget with that `id` is in My Apps. **Resolves** `false` in the moment after Nimiq Pay starts, before it has read the widgets in My Apps, and when it couldn't store the removal.

**Rejects** with `WIDGETS_UNAVAILABLE_HERE` while a popup your page opened is open, or when Nimiq Pay can't read the widgets in My Apps.

`remove` goes by site, like the clears: see [Clearing and removing](#clearing-and-removing).

### `list()`

**Resolves** with the ids of your widgets in My Apps from your page's folder, the scope where Nimiq Pay found your widget file. **Resolves** `[]` when none is in My Apps, when Nimiq Pay finds no valid widget file for your page or can't reach it, when it is still starting or can't read the widgets in My Apps, when Nimiq has blocked your site's widgets, and while a popup your page opened is open.

**Rejects** with `WIDGETS_DISABLED` while My Apps is off, except while a popup your page opened is open: `list` resolves `[]` then.

Use it to decide whether to offer **Add to My Apps** or to send a state.

Nimiq Pay doesn't tell your Mini App when the user adds a widget from the Widgets sheet, removes one or changes its shape, and refresh requests don't say which shape a widget shows. Call `list()` when your Mini App opens.

### `version`

A number: the widget format this Nimiq Pay reads, `1` today. Read it before you send a state that uses a later format ([Versions](/mini-apps/widgets/versions#know-which-format-nimiq-pay-reads)).

## Clearing and removing

Three calls take your data off a widget:

| Call | The state and its images | The token, and the images downloaded with it | The widget |
| --- | --- | --- | --- |
| `update(id, null)` | Cleared | Kept | Stays in My Apps, at rest |
| `setToken(id, null)` | Cleared | Cleared | Stays in My Apps, at rest |
| `remove(id)` | Removed | Removed | Removed from My Apps |

- **An id is per site.** Each call acts on every widget with that `id` on your origin, whichever folder it was added from. So a page in another folder, or a Mini App that moved, can still sign someone out. Mini Apps that share a site should not share widget ids.
- **No network or file needed.** All three work without a network or a widget file, while Nimiq blocks your widgets or My Apps is off, and when your Mini App closes right after the call.
- **`false` until the widgets in My Apps are read.** In the moment after Nimiq Pay starts, before it has read them, all three resolve `false` and change nothing. While Nimiq Pay can't read the widgets in My Apps, `update(id, null)` and `setToken(id, null)` keep resolving `false`, and `remove` rejects, until the user has been on My Apps, where Nimiq Pay reads them again. They also resolve `false` when Nimiq Pay couldn't store the change, so it might not survive a restart.
- **`true` once stored,** even when no widget with that `id` is in My Apps. You can clear every id of your widget file without calling `list` first.
- **A cleared widget rests.** It shows the resting content from your widget file, in its shape and with what the user allowed. "Open to reconnect" and "No longer available" end. It doesn't refresh at once: the widget's `refresh` in the widget file runs after its interval, with the user's addresses if they allowed them.
- **Stored images go.** Nimiq Pay deletes the stored images that no widget uses any more right after the call, or when it next starts.
- **Refused from a popup, and `remove` while the widgets in My Apps can't be read.** While a popup your page opened is open, all three reject with `WIDGETS_UNAVAILABLE_HERE` and change nothing. `remove` also rejects so when Nimiq Pay can't read the widgets in My Apps.

[Sign the user out](/mini-apps/widgets/per-user-widgets#sign-the-user-out) shows a sign-out that clears every widget.

## Consent sheets

`add` asks the user with a native sheet. It shows your Mini App's icon, the title "Add {widget name} to My Apps?" with the widget's name in the user's language, and these lines, where `{host}` is your site's hostname:

- "Appears as {name} in My Apps", only when the widget shows a name instead of your address: your widget file's top-level `name` or, for a Mini App listed in Nimiq Pay, the name in your [nimiq/awesome listing](/mini-apps/development/mini-app-icon#set-your-icon-with-a-listing-logo);
- "Shows what {host} sends";
- "May contact {host} regularly to stay up to date";
- "Cannot see your balance or move funds", or, for a widget with the `addresses` permission, "Sends your addresses to {host} with every refresh" and "Cannot move funds";
- "Remove it any time from its menu".

The buttons are **Add to My Apps** and **Not now**. The widget's description is never on the sheet.

When the widget is already in My Apps, `add` resolves `true` without that sheet, but may first ask about a change in your widget file that waits for the user's approval ([Change, rename or withdraw widgets](/mini-apps/widgets/widget-file#change-rename-or-withdraw-widgets)): "Show {address} as {name}?" for a new top-level `name`, and "Let {name} send your addresses to {host}?" for a permission the file added. Each is asked at most once while your Mini App stays open, unless its sheet closed by itself after 2 minutes.

- **Once per widget.** After **Not now**, `add` for that widget resolves `false` at once until the user closes your Mini App. Closing the sheet any other way counts as **Not now**, and so does another sheet that replaces it. Only a sheet that closed by itself after 2 minutes doesn't count.
- **Closes after 2 minutes.** A sheet closes 2 minutes after the call that asked for it, time spent waiting behind another sheet included. `add` then resolves `false`, and may ask again later.
- **One sheet at a time.** A sheet replaces any other sheet still on screen, such as a payment approval, which then answers as if the user said no. Ask for one thing at a time.

Adding a widget from the Widgets sheet needs no sheet: picking an entry or tapping **Add** there is the user's consent. Only a widget with the `addresses` permission asks first.

## Where calls work

- **Your page's top frame reaches Nimiq Pay,** on the origin Nimiq Pay opened. On older Android System WebView versions, frames inside your page can reach Nimiq Pay too, although they get no `window.nimiqPay.widgets`. Don't embed frames you don't trust in a page of your Mini App.
- **Not while your page is away.** While the in-app browser shows another origin, and after it comes back until your page has fired `load`, Nimiq Pay neither hears your calls nor answers them. A call made then rejects after 155 seconds. On a page you return to from another site, such as after a sign-in, call only after `load`. A clear Nimiq Pay accepted before your page left still applies.
- **Not from popups.** A popup window's own calls are never answered. While a popup your page opened is open, `add`, `update`, `setToken` and `remove` reject with `WIDGETS_UNAVAILABLE_HERE`, clears included, and `list` resolves `[]`.
- **In order.** `update`, `setToken` and `remove` apply in the order you made them, so a state sent before a sign-out can't land after its clear. `add` is not part of that order: call `setToken` and `update` for a new widget once `add` has resolved `true`.
- **One folder per visit.** Nimiq Pay looks for your widget file from the first page your Mini App loads, and keeps that folder while your Mini App stays open ([Where to put the file](/mini-apps/widgets/widget-file#where-to-put-the-file)).

## Rejections

A call rejects with a plain object, `{ code, message, type }`, not an `Error`. Branch on `type`, never on `message`. A call Nimiq Pay never answers rejects after 155 seconds with an `Error` that has no `type`. Nimiq Pay shows the user nothing when a widget call fails, so your page must.

The [Errors reference](/mini-apps/widgets/errors) describes the shape and every `type`.
