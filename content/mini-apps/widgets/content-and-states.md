---
title: Content and States Reference
description: What a widget can show, and how a state changes over time
icon: i-tabler:layout-list
navigation:
  title: Content and States
  order: 10
---

# Content and States Reference

A widget's **content** says what the card shows: texts, a value, a tone and a few optional parts. A **state** wraps content with what happens next: an expiry, triggers and a refresh URL. Your widget file gives each widget its resting content; your Mini App, its triggers and your server send states. This page lists every field and every rule Nimiq Pay checks.

## Content

Nimiq Pay draws the card itself from the content, so you send no layout, colors or fonts.

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | none | A small heading above the value. |
| `value` | object | required | The big line: a text or an amount ([Values and amounts](#values-and-amounts)). |
| `info` | string | none | The line under the value. |
| `tone` | string | `"neutral"` | `"neutral"`, `"positive"`, `"attention"` or `"negative"`. Any tone but neutral adds a colored dot: green, orange or red. Screen readers read it as "Good", "Needs attention" or "Problem". |
| `progress` | number | none | How far along something is, from `0` to `1`. Medium and large cards show it as a bar. A number outside the range is moved to its nearest end. |
| `countdown` | object | none | `{ "label", "until" }`, a time in milliseconds as `Date.now()` gives it, in states only; or `{ "label", "untilNimiqHeight" }`, a Nimiq block height. Both fields are required. Medium and large cards show it to the right of the value. |
| `rows` | array | `[]` | Rows of `{ "label", "value", "path" }`, where `label` and `value` are required and `path` is optional. At most 3 rows: a fourth row is refused, not cut. Large cards only. A row with a `path` opens that page. |
| `chart` | object | none | `{ "kind": "line" \| "bars", "points": [...] }`, on large cards only, below the value when there are no rows. |
| `background` | object | none | An image or a faint chart behind the text ([Backgrounds](#backgrounds)). |
| `path` | string | the widget's folder | The page a tap on the card opens ([URLs in the file](/mini-apps/widgets/widget-file#urls-in-the-file)). |

Longer text is cut to its cap: label 24, value text 28, info 40, row label 20, countdown label 24 characters ([Limits](/mini-apps/widgets/limits#text)). [Text rules](#text-rules) describes how.

The Lumen Coffee order, as a large card shows it:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: {
    label: 'Order A-42',
    value: { text: 'Preparing your latte' },
    info: 'Oat latte · Cinnamon bun',
    progress: 0.4,
    countdown: { label: 'Ready in', until: Date.now() + 5 * 60_000 },
    rows: [
      { label: 'Items', value: { text: 'Oat latte, cinnamon bun' } },
      { label: 'Total', value: { amount: '185', currency: 'NIM' } },
      { label: 'Pickup code', value: { text: 'A-42' }, path: './orders/a42' },
    ],
    path: './orders/a42',
  },
})
```

![Large Lumen Coffee widget: Order A-42, Preparing your latte, Oat latte · Cinnamon bun, the countdown Ready in 4 min, a progress bar, and the rows Items, Oat latte, cinnamon bun; Total, 185 NIM; and Pickup code, A-42, with an arrow, as that row opens a page](/assets/images/mini-apps/widgets/card-large-rows.webp)

A large card without rows shows the `chart`:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('menu', {
  content: {
    label: 'Visitors today',
    value: { text: 'Busiest at 10:00' },
    info: 'Quietest after 16:00',
    chart: { kind: 'line', points: [6, 14, 31, 38, 27, 19, 24, 33, 21, 15, 9, 5] },
    path: './menu',
  },
})
```

![Large Lumen Coffee widget: Visitors today, Busiest at 10:00, Quietest after 16:00, above a blue line chart that peaks twice](/assets/images/mini-apps/widgets/card-chart.webp)

### Countdowns

- A countdown shows the time left in whole minutes, at least 1, then in hours from an hour, and in days from 48 hours. It disappears when the time is up.
- A countdown to `until` is allowed only in a state. In your widget file, a countdown can only run to `untilNimiqHeight`, because a time must be within 30 days of now, and a fixed time in a file would soon not be, so the file would be refused from then on.
- A countdown to `untilNimiqHeight` counts one second per block from the latest block Nimiq Pay knows. It shows only once Nimiq Pay knows the chain's height.
- When a countdown to `until` reaches 0 in a state that has a `refresh`, Nimiq Pay refreshes once early ([When Nimiq Pay refreshes](/mini-apps/widgets/refresh-endpoint#when-nimiq-pay-refreshes)). A countdown to a block height doesn't.

## Values and amounts

A value is one of two kinds, never both:

| Kind | Example | Rules |
| --- | --- | --- |
| Text | `{ "text": "Preparing your latte" }` | A text, cut to the value text limit. |
| Amount | `{ "amount": "1240", "currency": "PTS" }` | `amount` is a string that matches `^\d{1,18}(\.\d{1,18})?$`, such as `"0.05"`. `currency` matches `^[A-Z0-9]{2,8}$`. |

A number in `amount`, such as `1240` instead of `"1240"`, is refused. So is a value with both `text` and `amount`.

Nimiq Pay formats amounts in the user's language:

- **A currency with an ISO 4217 code**, such as `EUR`, `USD` or `CHF`, is shown as money and rounded to the currency's usual decimals: `€5.00`, `¥1,235`. A non-zero amount below the currency's smallest unit keeps up to three significant digits instead of showing as zero: `€0.00421`. On older web views that can't list the ISO codes, only `USD`, `EUR`, `CRC` and `GMD` are shown as money.
- **Any other code**, such as `NIM`, `PTS`, `ETH` or `USDT`, follows the number. The number is rounded half up to at most 2 decimals from 1,000, 4 decimals from 1, and 8 decimals below 1 (18 below 0.00000001). Trailing zeros are dropped, the decimal separator is the user's, and from 10,000 a narrow space separates the thousands: `12 345.68 USDT`, `1234.57 NIM`, `0.12345679 ETH`.

A card shows an amount too long for it in a smaller font, and as a last resort cuts it with an ellipsis.

## What each size shows

| Look | Shape in `sizes` | Shows |
| --- | --- | --- |
| Icon | none: always offered | Your Mini App's icon and name, with a dot in the tone's color. A neutral tone shows no dot. No background. |
| Small | `2x2` | The label, the value and the info. A text value can take two lines. |
| Medium | `4x1` | The same, plus the countdown on the right and the progress bar. |
| Large | `4x2` | The same, plus the rows, or the chart when there are no rows. Each row can open its own page. |

Small, medium and large cards also show a header with your Mini App's icon and name and the ⋯ menu, the background, and the statuses "Open to reconnect" and "Not updated since …" below the content. On an icon-size widget, a long press opens the ⋯ menu.

The tone's dot sits before the label. Icon-size widgets show it on the icon:

![Four icon-size widgets: three Lumen Roastery icons with an orange, a green and a red dot, and a Lumen Coffee icon without a dot](/assets/images/mini-apps/widgets/card-icon-tone-dots.webp)

Without a label, the dot sits before the value:

![Small Lumen Coffee widget with no label: a green dot before 1360 PTS, above the info 40 to a free coffee](/assets/images/mini-apps/widgets/card-small-tone-dot-no-label.webp)

## How much text fits

The [length limits](/mini-apps/widgets/limits#text) are what Nimiq Pay keeps, not what a card shows: text longer than its line ends in an ellipsis. Measured in Nimiq Pay's font on a 360 dp wide screen, a common phone width, with ordinary English text:

| Part | Small card | Medium and large cards |
| --- | --- | --- |
| Label, info | One line of about 18 characters, about 16 for a label next to the tone's dot | One line that holds the whole label and info |
| Text value | Two lines of about 12 characters | One line of about 24 characters, fewer next to a countdown |
| Amount | A smaller font from about 9 characters with its currency, and smaller again as its number grows; sooner next to the tone's dot | The small card's steps next to a countdown; otherwise full size, smaller only for a number of over 16 characters, or over 14 next to the tone's dot |

- An amount's number is never broken across lines. Only the currency moves to a second line, and a number that still doesn't fit ends in an ellipsis.
- Wide letters fit fewer, narrower screens show less, and wider screens more.
- Put what matters first in each text, and check your strings in every size your widget offers.

## Text rules

Every text, from a label to a widget name, goes through these steps:

1. It must be a string. Anything else is refused.
2. It is normalized to Unicode NFC. Then control characters, lone surrogates, line and paragraph separators, and bidirectional control characters are removed, and the text is trimmed.
3. It is cut to its [length limit](/mini-apps/widgets/limits#text), counted in characters as the user sees them: an emoji counts once, and a character is never cut in half.
4. A character made of more than 12 code points or 6 combining marks ends the text there.
5. It is trimmed again. A text that is then empty, or only invisible characters, is refused.

Text that is too long is cut, not refused.

## Backgrounds

`background` takes one of three forms, in the widget file, in a state or in a demo:

| Form | Where | Shows |
| --- | --- | --- |
| `{ "image": "<key>" }` | Anywhere | An image declared under that key in the widget's `images`. The key follows the `id` rules, even in a state: a key that breaks them, such as `"Card"`, is refused. A well-formed key the widget doesn't declare leaves the card plain. |
| `{ "image": { "url", "sha256", "sendToken" } }` | States only, refresh answers and `next` states included | The image itself, with an optional `sendToken`, as in an [image object](/mini-apps/widgets/widget-file#image-object). In the widget file or a demo, it makes the file invalid. |
| `{ "chart": { "kind", "points" } }` | Anywhere | A chart drawn faintly in the text color, with the rules of `chart`: bars for `"bars"`, and for `"line"` the area under the line, filled. |

- A background has an image or a chart, not both.
- Icon-size widgets draw no background.
- An image sits under a white layer of 85% opacity, and covers the card as CSS `object-fit: cover` does.
- Screen readers skip the background, so it must not carry anything the text doesn't say.

[Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds) shows how to add one, and what to check when an image doesn't show.

## States

A state is what your Mini App sends with `update`, what a refresh answer contains, and what a trigger switches to:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `content` | object | Yes | What the card shows ([Content](#content)). |
| `expiresAt` | number | No | A time in milliseconds. Once it has passed, the widget returns to its resting state, and this state's triggers and refresh end. |
| `next` | array | No | Triggers, each `{ "on": <trigger>, "state": <state or null> }`, where both are required. When the trigger fires, its `state` replaces this one; `null` returns the widget to its resting state ([Triggers](#triggers)). |
| `refresh` | object | No | `{ "url", "every" }`, as in the [refresh object](/mini-apps/widgets/widget-file#refresh-object) of the file. While this state is shown, only its refresh runs; at rest, the file's refresh runs again. |

- **A new state replaces the whole state,** its `next` and `refresh` included, whether it comes from `update`, a fired trigger or a refresh answer.
- **A state that breaks a rule is refused whole,** and the card keeps its last good state. `update` rejects with `INVALID_STATE`, naming the field ([Invalid state messages](/mini-apps/widgets/errors#invalid-state-messages)). A refused refresh answer counts as a failed refresh.
- **Relative URLs** in a state resolve against the folder where Nimiq Pay found your widget file, not against the page that sends the state.
- **A status isn't part of the state.** "Open to reconnect", "Not updated since …" and "No longer available" come from Nimiq Pay, even on a widget at rest ([Error answers](/mini-apps/widgets/refresh-endpoint#error-answers)). Your `update`, `setToken` or a clear ends the first and the last.
- **A widget returns to its resting state** when `expiresAt` passes, when a trigger with `state: null` fires, when a refresh answers JSON `null`, on `update(id, null)` and `setToken(id, null)`, when `setToken` replaces a different token, and when the user logs out of Nimiq Pay and back in.

A state is at most 8 KB, with at most 4 different images in a state and its later states, and at most 8 triggers per state, `next` nested at most 3 levels deep ([Limits](/mini-apps/widgets/limits#content)). Images are told apart by their hash, and images the state names by key don't count.

## Triggers

Each trigger in `next` has exactly one of these kinds:

| Trigger | Fields | Fires when |
| --- | --- | --- |
| `{ "at": <time> }` | A time in milliseconds | The time has come. |
| `{ "nimiqHeight": <height> }` | A positive whole number | The Nimiq chain reaches that block height. |
| `{ "nimiqTx": "<hash>", "status": "confirmed" }` | A Nimiq transaction hash, 64 hex digits; `status` is required, `"confirmed"` or `"failed"` | The transaction is included and executed successfully (`confirmed`), or failed, was invalidated or expired (`failed`). |
| `{ "nimiqPayment": { "to", "minValue", "since" } }` | `to`, a Nimiq address; `minValue`, a whole number of luna above 0 (100000 luna are 1 NIM); `since`, a time in milliseconds | One transaction to `to` of at least `minValue`, with a timestamp of `since` or later, executed successfully. |
| `{ "polygonTx": "<hash>", "status": "confirmed" }` | A Polygon transaction hash, `0x` and 64 hex digits; `status` as for `nimiqTx` | The transaction succeeded and is 10 blocks deep (`confirmed`), or reverted (`failed`). |

Hashes are matched in lower case, so upper-case hex works too. A Nimiq address needs a valid checksum; spaces in it are optional, and lower-case letters work too.

This state follows a Nimiq payment the user just sent. Use your transaction's hash in place of the example's:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: { label: 'Order A-42', value: { text: 'Payment sent' }, info: 'Waiting for confirmation', tone: 'attention', path: './orders/a42' },
  next: [
    {
      on: { nimiqTx: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', status: 'confirmed' },
      state: { content: { label: 'Order A-42', value: { text: 'Preparing your latte' }, info: 'Payment confirmed', tone: 'positive', path: './orders/a42' }, expiresAt: Date.now() + 60 * 60_000 },
    },
    {
      on: { nimiqTx: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', status: 'failed' },
      state: { content: { label: 'Order A-42', value: { text: 'Payment failed' }, info: 'Order again in the app', tone: 'negative', path: './' }, expiresAt: Date.now() + 60 * 60_000 },
    },
  ],
  expiresAt: Date.now() + 30 * 60_000,
})
```

How Nimiq Pay checks triggers:

- **In order, and the first that fires wins.** Its `state` replaces the current one. That state can carry its own `next`.
- **A trigger that can't be checked holds back the triggers after it.** Nimiq Pay stops there and tries again at the next check, so a deadline (`at`) placed after a payment never wins over a payment that couldn't be checked. What can't be checked depends on the kind:
  - `at` can always be checked.
  - `nimiqHeight` can't while Nimiq Pay doesn't know the chain's height, before it has consensus.
  - `nimiqPayment` can't when its lookup runs without consensus, fails or times out.
  - `nimiqTx` can't only when its lookup runs without consensus or times out. Any other failure, such as a hash the chain doesn't know, counts as not confirmed yet, so a hash that was never sent doesn't hold back the triggers after it.
  - `polygonTx` can't when its lookup fails or times out. A transaction without a receipt yet counts as not confirmed yet.
- **A lookup that fails never fires a trigger.**
- **A state with lookup triggers is checked whole or not at all:** only when all of its lookups fit in the check's lookup budget, at most every 30 seconds. Its `at` and `nimiqHeight` triggers wait with it. Its `expiresAt` doesn't.
- **`nimiqPayment` looks for one transaction.** Two smaller payments don't add up. It reads only the address's newest 25 transactions, so on a busy address an older payment can drop out of view.
- **Only while Home is on screen,** with Nimiq Pay in the foreground. A trigger whose moment passed while Home was hidden fires when the user next looks at Home, unless the state's `expiresAt` has passed too: expiry is checked first, and the widget returns to its resting state instead. A state that a trigger brings shows only until its own `expiresAt`, even when the trigger fires late.

Give every state with lookup triggers an `expiresAt`, so that the widget returns to rest if a lookup never answers. Triggers use Nimiq Pay's own Nimiq client and Polygon connection, on the network Nimiq Pay is on, and nothing they look up goes to your Mini App or your server. [Chain lookups](/mini-apps/widgets/limits#chain-lookups) has the numbers.

## Demo content

A widget's `demo` in the widget file is content that the gallery previews instead of the resting content:

```json
{
  "demo": {
    "label": "Order A-42",
    "value": { "text": "Preparing your latte" },
    "info": "Oat latte · Cinnamon bun",
    "progress": 0.45,
    "countdown": { "label": "Ready in", "in": 270 }
  }
}
```

- It has the fields and rules of [content](#content), as in the widget file: images by key only.
- Its countdown is `{ "label", "in" }`, where `in` is a number of seconds: more than 0 seconds, at most 30 days. It holds still in the gallery. `until` and `untilNimiqHeight` are refused in a demo.
- A demo is content, not a state: `expiresAt`, `next` and `refresh` in it are ignored.
- The gallery previews it in the widget's default look, the first one your `sizes` give, and takes a translated `demo` for the user's language.
- It never shows on Home. A widget the user adds starts on its resting state.
- An invalid demo makes the whole file invalid.

## Validation rules

Nimiq Pay checks the widget file, every state you send and every refresh answer with the same rules:

- **One kind at a time.** A value with `text` and `amount`, a countdown with `until` and `untilNimiqHeight`, a background with `image` and `chart`, or a trigger with two kinds is refused.
- **Types.** A known field of the wrong type is refused, such as a number for a text or a string for `progress`. `null` counts as a wrong type: leave out a field you don't need, rather than sending `"label": null`, `"expiresAt": null` or `"refresh": null`. Only a whole state can be `null`, as a refresh answer, in `update(id, null)` or as a trigger's `state`. In the widget file, `permissions` must be a list, but an entry that is not a string is dropped, like a repeated or unknown one.
- **Plain JSON.** Send only data that JSON can hold: no `BigInt`, and no object that contains itself.
- **Lists over their limit are refused,** not cut like a text: a fourth row, for example, refuses the whole file or state.
- **Texts** follow the [text rules](#text-rules): an empty text is refused.
- **Paths.** A `path`, on the content or on a row, that is not a string is refused. A `path` that leaves your origin, is not https, carries a user name or password, or doesn't parse is dropped. On the content, a tap then opens the widget's folder. A row whose `path` is dropped is a plain row: a tap on it opens the card's page, like the rest of the card. A `path` keeps its fragment, so a hash-routed Mini App opens at the right route.
- **Other URLs.** A refresh URL or an image URL must be on your origin over https, without a user name or password, or it is refused.
- **Times.** `until`, `at`, `since` and `expiresAt` must be within 30 days of now, before or after, and are rounded to whole milliseconds. Build them from the clock, such as `Date.now() + 15 * 60_000`. Nimiq Pay checks and runs them by the phone's clock, so build the times in refresh answers from a server clock that is set right.
- **Countdowns in the file.** The widget file's content and its translations can't count down to `until`. Count down to `untilNimiqHeight`, or send the time in a state.
- **Charts** have 2 to 48 points, each a finite number between -1e15 and 1e15.
- **Chain values.** Block heights are positive whole numbers. `minValue` is a whole number of luna above 0, so a string such as `"10.5"` is refused. Hashes and addresses follow [Triggers](#triggers).
- **Numbers that are moved, not refused:** `progress` is kept between 0 and 1, and `every` is kept between 60 seconds and 24 hours.
- **Size.** A state is at most 8 KB, as JSON in UTF-8, and holds at most 4 different images in a state and its later states. A refresh answer counts as sent, whitespace included.

## Values a later Nimiq Pay may add

A later Nimiq Pay may add values to format 1, and an older one still reads your file and your states. So in files, states and refresh answers alike, Nimiq Pay leaves out what it doesn't know, where nothing is lost:

- a shape it doesn't know is dropped, and a widget with no shape it knows is left out of the file, while the rest of the file stays valid and a copy of that widget already on Home stays as it was last read;
- a tone it doesn't know is shown as `neutral`;
- a chart of a kind it doesn't know isn't drawn, and its `points` aren't checked, though its `kind` must still be a string; a background of a kind it doesn't know leaves the card plain;
- a translation key that isn't a two-letter code is ignored;
- fields it doesn't know are ignored, and permissions it doesn't know are dropped.

A widget left out for its shapes still counts toward the at most 6 widgets in one widget file, and its `id` and `sizes` are still checked: the `id` must follow its rules and be unique. The rest of it isn't checked.

Still refused: a `v` other than `1`; a value, countdown or trigger of a kind it doesn't know, which has none of the kinds this page lists; a transaction `status` other than `"confirmed"` or `"failed"`; and a known field of the wrong type, such as a shape or a tone that is not a string. [Versions](/mini-apps/widgets/versions) shows how to ship such changes.
