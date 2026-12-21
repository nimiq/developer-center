---
title: Widget Errors Reference
description: Every error a widget call can reject with
icon: i-tabler:alert-triangle
navigation:
  title: Errors
  order: 13
---

# Widget Errors Reference

When a call to `window.nimiqPay.widgets` fails, its promise rejects. This page describes what it rejects with, what each error `type` means, and how to read the messages. [Fix a failed call](/mini-apps/widgets/testing#fix-a-failed-call) lists the causes and fixes of each type.

## Rejection shape

A widget call rejects with a plain object, not an `Error`:

| Field | Type | Description |
| --- | --- | --- |
| `type` | string | What went wrong, one of the [error types](#error-types). Branch on it. |
| `message` | string | An explanation for you to read. It can change between versions, so never branch on it. |
| `code` | number | `-32603` for `INTERNAL_ERROR`, `-32602` for every other type. |

A call that Nimiq Pay never answers is the exception: it rejects after 155 seconds with an `Error` that has a `message` but neither `type` nor `code`. [Where calls work](/mini-apps/widgets/javascript-api#where-calls-work) says when that happens. A state that JSON can't hold, such as one with a `BigInt`, can end this way too ([Validation rules](/mini-apps/widgets/content-and-states#validation-rules)).

Nimiq Pay shows the user nothing when a widget call fails, and the store app doesn't let you read a Mini App's console. Show the error on your page, in a status element or an `alert`:

```js
const widgets = window.nimiqPay?.widgets
const statusLine = document.querySelector('#widget-status')

async function addOrderWidget() {
  if (!widgets)
    return
  try {
    const added = await widgets.add('order')
    statusLine.textContent = added ? 'Added. Open My Apps to see it.' : 'Not added.'
  }
  catch (error) {
    if (error.type === 'MY_APPS_FULL')
      statusLine.textContent = 'My Apps is full. Remove a widget there, then try again.'
    else
      statusLine.textContent = `${error.type ?? 'Error'}: ${error.message}`
  }
}
```

`error.type ?? 'Error'` covers the call Nimiq Pay never answered.

## Error types

| `type` | Meaning | Calls |
| --- | --- | --- |
| `WIDGETS_DISABLED` | My Apps is off in this Nimiq Pay: the user hasn't turned on **Settings > Experimental > My Apps**, or Nimiq has paused My Apps for everyone. | `add`, `list`, `update` with a state, `setToken` with a token |
| `WIDGETS_UNAVAILABLE_HERE` | Your page can't change widgets now: a popup it opened is open, or, for `add` and `remove`, Nimiq Pay can't read the widgets in My Apps. | `add`, `update`, `setToken`, `remove` |
| `NO_WIDGET_FILE` | No folder Nimiq Pay searched answered with JSON: each one answered `404` or another status, redirected, or sent a body that is not JSON or is too large. A syntax error in your file counts as not JSON. Or your origin cannot serve widgets. | `add` |
| `WIDGET_FILE_UNREACHABLE` | Nimiq Pay got no answer it could read, or a `429` or `5xx` answer, while searching for the file, or is still starting. Try again. | `add` |
| `INVALID_WIDGET_FILE` | At least one folder answered with JSON that breaks a rule of the format, every other folder answered too, and none has a valid file. | `add` |
| `WIDGETS_BLOCKED` | Nimiq has blocked your site's widgets. | `add` |
| `NO_SUCH_WIDGET` | The widget file Nimiq Pay found declares no widget with that `id`. | `add` |
| `MY_APPS_FULL` | My Apps is full: at most 10 widgets in My Apps in all. | `add` |
| `MINI_APP_LIMIT` | Your site has reached its share of My Apps: at most 6 widgets in My Apps for one site, all its Mini Apps together. | `add` |
| `INVALID_STATE` | `update` got no state, or a state that breaks a rule. | `update` |
| `INVALID_TOKEN` | The token is neither `null` nor 1 to 2048 visible ASCII characters. | `setToken` |
| `INVALID_REQUEST` | The `id` doesn't follow the [id rules](/mini-apps/widgets/widget-file#widget-fields). | `add`, `update`, `setToken`, `remove` |
| `INTERNAL_ERROR` | Something failed inside Nimiq Pay. | Any call |

Only `add` rejects when Nimiq Pay finds no valid widget file or your site is blocked. `update` and `setToken` resolve `false` then, and `list` resolves `[]`. [Methods](/mini-apps/widgets/javascript-api#methods) lists each call's rejections in the order Nimiq Pay checks them.

## Invalid state messages

When `update` gets a state that breaks a rule, it rejects with `INVALID_STATE` and a message in this form:

```text
Invalid widget state: <field>: <problem>
```

`<field>` is the path to the value at fault, starting at `state`, such as `state.content.value` or `state.next[0].on.at`. Nimiq Pay refuses the state whole, and the card keeps its last good state. The rules are in [Content and States](/mini-apps/widgets/content-and-states#validation-rules).

A value with both a text and an amount:

<!-- example: invalid-state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: { label: 'Order A-42', value: { text: 'Paid', amount: '185', currency: 'NIM' } },
})
```

```text
Invalid widget state: state.content.value: expected only one of text, amount
```

An amount written as a number:

<!-- example: invalid-state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: { label: 'Order A-42', value: { amount: 185, currency: 'NIM' } },
})
```

```text
Invalid widget state: state.content.value.amount: expected a decimal string such as "0.05"
```

A payment trigger whose `minValue` is a string of NIM instead of a number of luna:

<!-- example: invalid-state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: { label: 'Order A-42', value: { text: 'Waiting for your payment' } },
  next: [{ on: { nimiqPayment: { to: 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000', minValue: '185', since: Date.now() } }, state: null }],
})
```

```text
Invalid widget state: state.next[0].on.nimiqPayment.minValue: expected a whole number of luna, such as 100000 for 1 NIM
```

A countdown more than 30 days away:

<!-- example: invalid-state -->
```js
await window.nimiqPay.widgets.update('order', {
  content: { label: 'Pre-order', value: { text: 'Winter blend' }, countdown: { label: 'Ships in', until: Date.now() + 45 * 24 * 60 * 60_000 } },
})
```

```text
Invalid widget state: state.content.countdown.until: must be within 30 days from now
```

More messages you may see:

| Problem | Message |
| --- | --- |
| `update` called without a state | `Invalid widget state: state: expected an object or null` |
| No `content` | `Invalid widget state: state.content: expected an object` |
| An empty label | `Invalid widget state: state.content.label: must not be empty` |
| A tone that is not a string | `Invalid widget state: state.content.tone: expected one of neutral, positive, attention, negative` |
| Four rows | `Invalid widget state: state.content.rows: at most 3 rows` |
| A refresh URL on another site | `Invalid widget state: state.refresh.url: must stay on https://your-app.com, without credentials` |
| A trigger of no known kind | `Invalid widget state: state.next[0].on: expected one of at, nimiqHeight, nimiqTx, nimiqPayment, polygonTx` |
| A state over the size limit | `Invalid widget state: state: is larger than 8192 bytes` |

A refresh answer that breaks a rule is refused the same way, but Nimiq Pay doesn't tell your server why. Send the answer with `update` to read the message ([Read the error](/mini-apps/widgets/testing#read-the-error)).

## Widget file messages

When `add` finds no valid widget file, `NO_WIDGET_FILE` and `INVALID_WIDGET_FILE` carry the same kind of message. It lists each folder Nimiq Pay tried, nearest first, with what went wrong there:

```text
no valid nimiq-pay-widgets.json in https://your-app.com/coffee/ (https://your-app.com/coffee/nimiq-pay-widgets.json not found), https://your-app.com/ (https://your-app.com/nimiq-pay-widgets.json not found)
```

`INVALID_WIDGET_FILE` means that at least one folder answered with JSON that breaks a rule. Its reason names the field, starting at `file`:

```text
no valid nimiq-pay-widgets.json in https://your-app.com/ (file.widgets[0].sizes: expected at least one shape)
```

| Reason in the message | Meaning |
| --- | --- |
| `<file URL> not found` | The folder answered `404`. |
| `<file URL> answered 403` | The folder answered another status that doesn't stop the search, such as `403` or `204`. A `429` or `5xx` stops it with `WIDGET_FILE_UNREACHABLE` instead. |
| `<file URL> must not redirect` | The answer was a redirect. |
| `<file URL> is not JSON` | The body is not JSON, such as an HTML page your host serves for unknown paths. |
| `<file URL> is larger than 32768 bytes` | The file is over the size limit. |
| `file.<field>: <problem>` | The file is JSON that breaks a rule. Only this reason makes the error `INVALID_WIDGET_FILE`; with the others alone it is `NO_WIDGET_FILE`. |

When your site can't serve widgets, Nimiq Pay searches no folder, and the whole message of `NO_WIDGET_FILE` is `<origin> cannot serve widgets`. Your site is then not on https on a hostname with a dot, or its hostname is an IP address or a local name such as `.local`. A site on `localhost`, on a `.local` host or on a private IPv4 address can serve widgets only while **Allow local Mini Apps** is on ([How Nimiq Pay fetches the file](/mini-apps/widgets/widget-file#how-nimiq-pay-fetches-the-file)). If the setting goes off while the sheet is open, the message is `This site cannot serve widgets`.

`WIDGET_FILE_UNREACHABLE` names the one answer that stopped the search, such as `https://your-app.com/coffee/nimiq-pay-widgets.json answered 503`, or a request Nimiq Pay couldn't read:

```text
could not reach https://your-app.com/coffee/nimiq-pay-widgets.json: offline, timed out, or its answer has no Access-Control-Allow-Origin
```

`NO_SUCH_WIDGET` names the file Nimiq Pay found:

```text
https://your-app.com/nimiq-pay-widgets.json declares no widget "orders"
```

After fixing a missing or invalid file, restart Nimiq Pay before trying again: it remembers a missing or invalid file until it restarts. Nimiq Pay keeps a file it found too, until it restarts or re-checks that folder, which it does only for a folder with a widget in My Apps. After you add a widget to your file, restart Nimiq Pay before you call `add` for it, or `add` may reject with `NO_SUCH_WIDGET`.
