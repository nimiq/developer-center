---
title: Keep a Widget Up to Date
description: Update a widget while your Mini App is open, with triggers, or from your server
icon: i-tabler:refresh
navigation:
  title: Keep It Up to Date
  order: 3
---

# Keep a Widget Up to Date

Your Mini App runs only while it is open, but its widget stays in My Apps. This guide shows the three ways a widget changes, and how to combine them, on the Lumen Coffee order widget from the [Quickstart](/mini-apps/widgets/quickstart).

## Choose how your widget updates

| Way | When it runs | Needs a server | Use it for |
| --- | --- | --- | --- |
| Your Mini App calls `update` | While your Mini App is open | No | What the user just did, such as placing an order |
| Triggers in `next` | After your Mini App closes, while My Apps shows a widget | No | Changes you can describe in advance: a time, a block height, a transaction, a payment |
| A `refresh` URL | After your Mini App closes, while My Apps shows a widget, at the interval you set | Yes, on your Mini App's origin | Data that changes on your server |

You can use all three on one widget. Whichever way a new state arrives, it replaces the whole state, its own `next` and `refresh` included.

## Update while your Mini App is open

Call `update(id, state)` whenever your own data changes. Nimiq Pay applies the state without asking the user:

<!-- example: state -->
```js
const widgets = window.nimiqPay?.widgets
const statusLine = document.querySelector('#widget-status')

async function showOrderInMyApps() {
  if (!widgets)
    return
  try {
    const inMyApps = await widgets.list()
    if (!inMyApps.includes('order'))
      return
    await widgets.update('order', {
      content: {
        label: 'Order A-42',
        value: { text: 'Preparing your latte' },
        info: 'Oat latte · Cinnamon bun',
        progress: 0.4,
        path: './orders/a42',
      },
    })
  }
  catch (error) {
    statusLine.textContent = `${error.type ?? 'Error'}: ${error.message}`
  }
}
```

- `list()` resolves with the ids of your widgets in My Apps from your page's folder, the one where Nimiq Pay found your widget file ([Scope](/mini-apps/widgets/widget-file#scope)). Use it to decide whether to offer **Add to My Apps** or to send a state.
- `update` resolves `true` when the state is applied, and `false` when it isn't, for example when the widget isn't in My Apps from your page's folder. [Methods](/mini-apps/widgets/javascript-api#methods) lists every case of both calls.
- A state that breaks a rule is refused whole (a text over its length limit is only cut): `update` rejects with `INVALID_STATE`, the message names the field, and the card keeps its last good state. The script shows the error on the page ([Read the error](/mini-apps/widgets/testing#read-the-error)).

`path` is the page a tap on the card opens. That page searches for the widget file again, so keep each `path`, rows' included, in your widget file's folder or at most two levels below it ([Pages a widget opens](/mini-apps/widgets/widget-file#pages-a-widget-opens)).

## Schedule changes with triggers

A state can say what comes next. `next` is a list of triggers, each with the state that replaces the current one when it fires. Nimiq Pay follows them by itself, after your Mini App has closed:

| Trigger | Fires when |
| --- | --- |
| `{ at }` | The time has come, in milliseconds as `Date.now()` gives it |
| `{ nimiqHeight }` | The Nimiq chain reaches that block height |
| `{ nimiqTx, status }` | That Nimiq transaction is `confirmed` or `failed`, as `status` says |
| `{ nimiqPayment: { to, minValue, since } }` | One transaction of at least `minValue` luna (100000 luna are 1 NIM) arrives at `to`, at `since` or later, and executes successfully |
| `{ polygonTx, status }` | That Polygon transaction is `confirmed` or `failed` |

This state waits for a payment of 185 NIM, with a deadline 15 minutes away. Replace the address with your own receiving address:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: {
    label: 'Order A-42',
    value: { amount: '185', currency: 'NIM' },
    info: 'Waiting for your payment',
    tone: 'attention',
    countdown: { label: 'Pay within', until: Date.now() + 15 * 60_000 },
    path: './orders/a42',
  },
  next: [
    {
      on: { nimiqPayment: { to: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000', minValue: 18_500_000, since: Date.now() } },
      state: {
        content: { label: 'Order A-42', value: { text: 'Payment received' }, info: 'Preparing your latte', tone: 'positive', path: './orders/a42' },
        expiresAt: Date.now() + 60 * 60_000,
      },
    },
    {
      on: { at: Date.now() + 15 * 60_000 },
      state: {
        content: { label: 'Order A-42', value: { text: 'Payment window closed' }, info: 'Order again in the app', tone: 'negative', path: './' },
        expiresAt: Date.now() + 75 * 60_000,
      },
    },
  ],
  expiresAt: Date.now() + 2 * 60 * 60_000,
})
```

- Nimiq Pay checks the triggers in order, and the first that fires wins. A trigger's `state` can carry its own `next`, and `state: null` returns the widget to its resting state.
- A trigger that needs a lookup, such as a payment, can't always be checked at once, for example right after Nimiq Pay starts. Until it can, it holds back the triggers after it. That is why the payment comes before the deadline: the deadline never wins over a payment that has not been checked yet. Give states with lookup triggers an `expiresAt`, as this one has. [Content and States](/mini-apps/widgets/content-and-states#triggers) has the exact rules.
- A `nimiqPayment` looks for one transaction: two smaller payments don't add up. It reads only the address's most recent transactions ([Limits](/mini-apps/widgets/limits#chain-lookups)).
- Nimiq Pay checks triggers every 15 seconds while My Apps shows a widget, with Nimiq Pay in the foreground and no Mini App or sheet other than My Apps' own open over it. It also checks them once when the user pulls to refresh on Home. A state with lookup triggers is checked at most every 30 seconds, on a pull to refresh too. A trigger whose moment passed in between fires at the next check, unless the state's `expiresAt` has passed too: then the widget returns to its resting state instead. Likewise, a state that a trigger brings shows only until its own `expiresAt`, even when the trigger fires late.

## Refresh from your server

With a `refresh` URL, Nimiq Pay asks your server for a new state after your Mini App has closed. Put `refresh` in the widget file to keep the resting state current, or in a state you send. The Lumen points widget refreshes its resting state every 15 minutes:

<!-- example: file -->
```json
{
  "v": 1,
  "name": "Lumen Coffee",
  "widgets": [
    {
      "id": "points",
      "name": "Lumen points",
      "description": "Your loyalty points, refreshed from our server.",
      "sizes": ["2x2", "2x1"],
      "images": {
        "card": { "url": "./images/points-card.webp", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" }
      },
      "content": {
        "label": "Lumen points",
        "value": { "text": "Open to check" },
        "info": "Collect with every coffee",
        "background": { "image": "card" }
      },
      "refresh": { "url": "./api/points?id=c-1042", "every": 900 }
    }
  ]
}
```

This URL names one loyalty card for everyone who adds the widget. To refresh each user's own data, see [Per-User Widgets](/mini-apps/widgets/per-user-widgets). The background image is explained in [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds). Its `sha256` here is a placeholder: use your image's own ([Declare an image in the widget file](/mini-apps/widgets/images-and-backgrounds#declare-an-image-in-the-widget-file)).

Your endpoint answers with a state in JSON:

<!-- example: state -->
```json
{
  "content": {
    "label": "Lumen points",
    "value": { "amount": "1240", "currency": "PTS" },
    "info": "160 to a free coffee",
    "background": { "image": "card" }
  },
  "refresh": { "url": "./api/points?id=c-1042", "every": 900 }
}
```

When the points change, the next answer shows the new count. Here the server also sends `"tone": "positive"`, which adds the green dot. In this shot two `2x2` widgets sit side by side: the left one shows the earlier answer, 1240 points, and the right one the next answer, 1360 points:

![Two 2x2 Lumen Coffee widgets side by side: the left one reads Lumen points, 1240 PTS, 160 to a free coffee; the right one, after a refresh, a green dot before Lumen points, 1360 PTS, 40 to a free coffee](/assets/images/mini-apps/widgets/example-refresh-server.webp)

- An answer replaces the whole state. Repeat `refresh` in every answer that should be followed by another one: an answer without it stops the refreshes. JSON `null` returns the widget to its resting state.
- While a state you sent is shown, only that state's `refresh` runs. The widget file's `refresh` runs again once the widget is back at rest.
- `every` is in seconds. `every` is kept between 60 seconds and 24 hours.
- All widgets of your site share one refresh budget, whichever Mini App they belong to, so more widgets don't buy more requests ([Limits](/mini-apps/widgets/limits#refreshes)).
- The refresh URL must be on your Mini App's origin: https on a public domain name, or a local host while you test ([Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server)). If your API runs on another host, add a route on your Mini App's origin that answers for it.
- Every answer needs `Access-Control-Allow-Origin`. Without it, Nimiq Pay can't read the answer and counts it as a failure.

The [Refresh Endpoint reference](/mini-apps/widgets/refresh-endpoint) lists what Nimiq Pay sends, what each answer status does to the card, and a [complete example endpoint](/mini-apps/widgets/refresh-endpoint#example-endpoint) for this widget that tells users apart by a token instead of an id in the URL.

## Return to the resting state

A widget goes back to the resting state from your widget file in these ways:

- **`expiresAt`** on a state: once that time has passed, the state ends, with its triggers and refreshes.
- **A trigger with `state: null`.**
- **A refresh answer of `null`.**
- **`update(id, null)`** from your Mini App. It clears every widget with that id on your site and keeps its token. See [Clearing and removing](/mini-apps/widgets/javascript-api#clearing-and-removing).
- **`setToken(id, null)`**, which clears the token too, or a token that replaces a different one ([Give a widget a token](/mini-apps/widgets/per-user-widgets#give-a-widget-a-token)).
- **A logout from Nimiq Pay.** When the user logs back in, each widget is at rest ([When the user logs out of Nimiq Pay](/mini-apps/widgets/per-user-widgets#when-the-user-logs-out-of-nimiq-pay)).

## Example: an order tracker

The Lumen Coffee order widget uses all three ways. When the user places an order, the Mini App sends this state:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: {
    label: 'Order A-42',
    value: { text: 'Preparing your latte' },
    info: 'Oat latte · Cinnamon bun',
    progress: 0.4,
    // The time the order will be ready
    countdown: { label: 'Ready in', until: Date.now() + 5 * 60_000 },
    rows: [
      { label: 'Items', value: { text: 'Oat latte, cinnamon bun' } },
      { label: 'Total', value: { amount: '185', currency: 'NIM' } },
      { label: 'Pickup code', value: { text: 'A-42' }, path: './orders/a42' },
    ],
    path: './orders/a42',
  },
  next: [{
    // The same ready time: in your code, compute it once
    on: { at: Date.now() + 5 * 60_000 },
    state: {
      content: {
        label: 'Order A-42',
        value: { text: 'Ready for pickup' },
        info: 'Show code A-42 at the counter',
        tone: 'positive',
        path: './orders/a42',
      },
      // 30 minutes after the ready time
      expiresAt: Date.now() + 35 * 60_000,
    },
  }],
  refresh: { url: './api/order?id=a42', every: 120 },
})
```

A `4x1` card shows the countdown and the progress bar; `4x3` adds the rows:

![4x1 Lumen Coffee widget: Order A-42, Preparing your latte, Oat latte · Cinnamon bun, the countdown Ready in 4 min, and a progress bar](/assets/images/mini-apps/widgets/example-order-tracker.webp)

While the order is being prepared and My Apps shows the widget, Nimiq Pay asks `./api/order?id=a42` for the latest state about every two minutes, as `every: 120` asks. That alone comes close to your site's 30 refreshes per hour ([Limits](/mini-apps/widgets/limits#refreshes)), which suits a state that lasts minutes, like this one; give longer-lived states, and sites with several widgets, longer intervals. Your endpoint answers with the same shape, with the progress and ready time it knows now, and builds `next` and the countdown from the ready time it stores, so that every answer names the same moment. It repeats `next` and `refresh`, because each answer replaces the whole state. [Example endpoint](/mini-apps/widgets/refresh-endpoint#example-endpoint) shows one that reads a token.

At the ready time, the trigger fires, even if your server doesn't answer:

![4x1 Lumen Coffee widget: a green dot before Order A-42, Ready for pickup, Show code A-42 at the counter](/assets/images/mini-apps/widgets/example-order-tracker-ready.webp)

The ready state has no `refresh`, so the refreshes stop. Its `expiresAt` takes the widget back to its resting state, "No order in progress", 30 minutes later.

If the order is ready early, your endpoint builds the ready state itself and sends it as JSON. It has no `refresh`, so it is the last answer:

<!-- example: state -->
```js
// What ./api/order?id=a42 sends, as JSON, once the order is ready
const answer = {
  content: {
    label: 'Order A-42',
    value: { text: 'Ready for pickup' },
    info: 'Show code A-42 at the counter',
    tone: 'positive',
    path: './orders/a42',
  },
  expiresAt: Date.now() + 30 * 60_000,
}
```

To check the tracker, place an order, close your Mini App and watch the card in My Apps. Pull down on Home to make Nimiq Pay ask your refresh URL right away. A pull asks at most once a minute per widget ([When Nimiq Pay refreshes](/mini-apps/widgets/refresh-endpoint#when-nimiq-pay-refreshes)). If the card doesn't change, [Testing and Troubleshooting](/mini-apps/widgets/testing) maps each symptom to its cause.
