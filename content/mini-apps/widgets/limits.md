---
title: Widget Limits and Timings
description: Every limit, timeout and interval for Mini App widgets
icon: i-tabler:gauge
navigation:
  title: Limits
  order: 14
---

# Widget Limits and Timings

This page lists every limit, timeout and interval Nimiq Pay applies to widgets. Other pages link here for the numbers.

A **site** is your Mini App's origin, such as `https://your-app.com`. Every Mini App served from that origin, in any folder, shares the site's limits and budgets.

## Widgets in My Apps

| Limit | Value | When it is reached |
| --- | --- | --- |
| Widgets in one widget file | at most 6 widgets in one widget file | A file with more is invalid. |
| Widgets in My Apps | at most 10 widgets in My Apps in all | `add` rejects with `MY_APPS_FULL`, and the Widgets sheet says "My Apps holds at most 10 widgets" instead of offering **Add**. |
| Widgets of one site | at most 6 widgets in My Apps for one site, all its Mini Apps together | `add` rejects with `MINI_APP_LIMIT`, and the Widgets sheet says "A Mini App can have at most 6 widgets in My Apps" instead of offering **Add**. |

## Text

| Text | Limit |
| --- | --- |
| Content | label 24, value text 28, info 40, row label 20, countdown label 24 characters |
| Names | Mini App name 24, widget name 32, description 120 characters |

- Longer text is cut to its limit, not refused. Characters are counted as the user sees them, so an emoji counts once.
- A character made of more than 12 code points or 6 combining marks ends the text there.
- The same limits apply to translations, demos and the states you send.
- A card may show less than the limit allows. [How much text fits](/mini-apps/widgets/content-and-states#how-much-text-fits) says how much each shape shows.

## Files, states and tokens

| Limit | Value | Notes |
| --- | --- | --- |
| Widget file | at most 32 KB | Counted after decompression. Nimiq Pay stops the download at the limit, and the folder counts as having no file. |
| State you send, or refresh answer | at most 8 KB | A state you send is counted as JSON in UTF-8; a refresh answer as sent, after decompression, whitespace included. A larger state is refused with `INVALID_STATE`; a larger refresh answer counts as a failed refresh. |
| States you send with `update` | no limit on how often | Each state follows the other limits on this page. Only refreshes, image downloads and chain lookups have budgets. |
| Token | 1 to 2048 visible ASCII characters | `!` to `~`, so no spaces. Anything else makes `setToken` reject with `INVALID_TOKEN`. |
| Widget id, image key | at most 32 characters | Lower-case letters, digits and dashes, not starting with a dash. |

## Content

| Limit | Value |
| --- | --- |
| Rows | at most 3 rows |
| Chart | 2 to 48 points, each a finite number between -1e15 and 1e15 |
| Triggers | at most 8 triggers per state, `next` nested at most 3 levels deep |
| `amount` | 1 to 18 digits, then optionally a dot and 1 to 18 digits, as a string |
| `currency` | 2 to 8 upper-case letters or digits |
| Demo countdown `in` | more than 0 seconds, at most 30 days |

"3 levels deep" means that the state you send, its `next` states and their `next` states can have triggers. A state three steps down cannot.

## Images

| Limit | Value | Notes |
| --- | --- | --- |
| Images in a widget file | at most 8 images per widget | |
| Images in a state | at most 4 different images in a state and its later states | Told apart by their hash. The keys of the file's images don't count. |
| One image | a PNG, JPEG or WebP file of at most 1 MB and 1024 × 1024 pixels | 1 MB is 1,048,576 bytes. The format is read from the file's bytes. |
| Image budget | 60 image downloads per hour and 120 per 24 hours for one site | Every download attempt counts, failed ones included. Widgets sheet previews don't count. |
| Downloads at once | 3 per site, 6 in all | Images that cards show now go first. The Widgets sheet downloads up to 6 previews at once. |
| Retries | 5 minutes after the start of the failed download, then 10, 20 and so on, at most every 6 hours | Also when the image didn't match its hash. |
| `Retry-After` on an image | counted up to a day | Readable only with `Access-Control-Expose-Headers: Retry-After`. |

Nimiq Pay downloads no widget images while a Mini App is open. The images of the states you send arrive once the user has left your Mini App.

## Refreshes

| Limit | Value | Notes |
| --- | --- | --- |
| Interval | `every` is kept between 60 seconds and 24 hours | `every` is in seconds and rounded. A value outside the range is moved to its nearest end, not refused. |
| Random delay | up to 30 seconds | Added to each interval, so that phones don't all ask at once. |
| Refresh budget | 30 refreshes per hour, 60 per 3 hours and 180 per 24 hours for one site | All widgets of the site share it. Every attempt counts, failed ones included, and a restart doesn't reset it. |
| Pull to refresh and countdown refreshes | at most once a minute per widget | They wait until a minute has passed since the widget's last request or clear. The refreshes after an add, a login or a new token don't wait for the minute. |
| Back-off | twice the interval after the first failure, doubling with each failure, at most 30 minutes after the failure | A long interval is retried sooner than its interval while it fails. |
| `Retry-After` | counted up to a day | In seconds or as a date. Readable only with `Access-Control-Expose-Headers: Retry-After`. The next try waits at least that long. |
| Stale card | after 3 failed refreshes in a row | The card adds "Not updated since …", until the next good answer or any other new state: one you send, a clear, a trigger that fires or an expiry. |

A refresh over budget waits until the budget allows it. Pull to refresh and a widget's first refresh, after it is added or after the user logs in again, don't wait for the budget, but they count. A preflight counts with its refresh, not on its own. [When Nimiq Pay refreshes](/mini-apps/widgets/refresh-endpoint#when-nimiq-pay-refreshes) lists every refresh.

A card that asks for 60 seconds uses up the hour's 30 refreshes within 30 to 45 minutes of My Apps on screen. Its refreshes then pause until the budget frees up, and the card shows no note, because a refresh that waits is not a failed one. Pull to refresh still asks, at most once a minute, and the triggers in `next` still fire. Ask for 120 seconds or more on a card people watch for long. At 120 seconds the 3-hour limit is reached after a little over two hours on screen. A card meant to stay current all day needs 480 seconds or more, and more if its users pull to refresh.

## Chain lookups

Triggers on a transaction or a payment need a lookup on the chain. Times and block heights don't, but a block height trigger can't be checked until Nimiq Pay knows the chain's height.

| Limit | Value |
| --- | --- |
| How often | at most every 30 seconds |
| Lookups per check | 10 for all widgets, 8 for one site |
| One lookup | 15 seconds, then it counts as unanswered |
| `nimiqPayment` | looks at the newest 25 transactions of the address |
| `polygonTx` confirmed | 10 blocks deep: 10 blocks after the block that includes the transaction |

A state with lookup triggers is checked only when all of its lookups fit in what is left of the check, and at most every 30 seconds. Each check starts one widget further along, so every widget gets a turn. [Triggers](/mini-apps/widgets/content-and-states#triggers) explains what an unanswered lookup does.

## Times and timeouts

| What | Value |
| --- | --- |
| Times in a state (`until`, `at`, `since`, `expiresAt`) | within 30 days of now, before or after |
| Widget file and refresh request | 15 seconds |
| Image download | 60 seconds per image to download it, and up to 60 seconds more to decode it |
| A widget call Nimiq Pay doesn't answer | rejects after 155 seconds |
| Consent sheet that a widget call opens | closes 2 minutes after the call. A sheet the user opens from My Apps stays until they answer. |
| Triggers and refreshes | checked every 15 seconds while My Apps shows a widget, with Nimiq Pay in the foreground and no Mini App or sheet other than My Apps' own open over it, and once on pull to refresh on Home |

## When Nimiq Pay checks again

| Event | When Nimiq Pay reads your widget file |
| --- | --- |
| Your Mini App's first `add`, `list`, `update` with a state or `setToken` with a token | Searches for the file: in the opened folder, its two nearest parent folders, then the site root. |
| The user presses and holds your Mini App in My Apps | Searches for the file, if Nimiq Pay doesn't know yet whether the Mini App has widgets. |
| The user taps Try it in the **New in My Apps** sheet | Searches for the file of the first 6 Mini App icons on the first page of My Apps, and waits up to 4 seconds for an answer. |
| A network error, or a `5xx` or `429` answer | Your Mini App's next widget call, and the next press and hold, search again. |
| Widgets in My Apps | Re-checks the file while My Apps shows one of them once the last check is an hour old; on pull to refresh once it is a minute old. |

A missing or invalid file is remembered until Nimiq Pay restarts. [When Nimiq Pay reads the file](/mini-apps/widgets/widget-file#when-nimiq-pay-reads-the-file) has the details.
