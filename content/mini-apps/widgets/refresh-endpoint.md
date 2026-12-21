---
title: Refresh Endpoint Reference
description: What Nimiq Pay sends to your refresh URL and what it expects back
icon: i-tabler:server
navigation:
  title: Refresh Endpoint
  order: 12
---

# Refresh Endpoint Reference

A widget whose state has a `refresh` asks your server for a new state at the interval you set, without your Mini App being open. This page describes the request Nimiq Pay sends, the answer it accepts, and what every other answer does to the card.

## Request

Nimiq Pay sends a `GET` request to the `refresh.url` of the state the widget shows or, when it shows no state, to the URL of the widget's `refresh` in the widget file.

- **Where.** The URL is on your Mini App's origin, without a user name or password: https on a public domain name, or a local host while you test ([Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server)). Nimiq Pay refuses a file or state whose refresh URL breaks this. A relative URL resolves against the folder where Nimiq Pay found your widget file.
- **Query.** Nimiq Pay adds three parameters at the end, and removes any parameter of the same name from your URL. The rest of your query is kept as you wrote it, not re-encoded, except for the characters a URL parser percent-encodes, such as a space, and the fragment is dropped.
- **No cookies and no referrer.** Your session cookie never reaches the endpoint.
- **Two headers of its own, each only when it applies:**
  - `Authorization: Bearer <token>`, once your Mini App has set a token for the widget with `setToken` ([Give a widget a token](/mini-apps/widgets/per-user-widgets#give-a-widget-a-token)).
  - `Nimiq-Pay-Addresses`, for a widget the user lets share their addresses ([Ask for the user's addresses](/mini-apps/widgets/per-user-widgets#ask-for-the-users-addresses)). It joins the addresses with a comma and a space: the user's Nimiq addresses in the spaced form `listAccounts` gives, then the EVM address, if the wallet has one. Compare the EVM address without regard to case. Nimiq Pay reads them at each refresh. They are a claim, not proof of ownership.

| Parameter | Value |
| --- | --- |
| `lang` | The language set in Nimiq Pay: today `en`, `de`, `es`, `fr` or `pt`. |
| `network` | `mainnet` or `testnet`, the Nimiq network Nimiq Pay is on. |
| `nimiqPayWidgets` | The widget format this Nimiq Pay reads, `1` today ([Versions](/mini-apps/widgets/versions#know-which-format-nimiq-pay-reads)). |

For the refresh URL `./api/points?id=c-1042` in a widget file at the root of `https://your-app.com`, Nimiq Pay requests:

```text
https://your-app.com/api/points?id=c-1042&lang=en&network=mainnet&nimiqPayWidgets=1
```

The URL is the same for everyone who has the widget. To tell users apart, put something in the URL that only that user's widget has, such as an id your Mini App sends in a state, or use a token or the addresses ([Choose how your server knows the user](/mini-apps/widgets/per-user-widgets#choose-how-your-server-knows-the-user)).

## CORS and preflight

Nimiq Pay sends the request from its own web view, which runs on a different origin from your site:

- **Every answer needs `Access-Control-Allow-Origin`** (`*` works), errors included. Without it, Nimiq Pay can't read the answer, not even its status, and counts a failed refresh.
- **Answer with `*`, not a list of origins.** The `Origin` of these requests is that of Nimiq Pay's own web view: no public site, and not the same on Android and iOS. `*` is enough, as Nimiq Pay sends no cookies.
- **A token or the addresses bring a preflight.** `Authorization` and `Nimiq-Pay-Addresses` are headers that browsers don't send without asking first, so the web view asks with a CORS preflight, an `OPTIONS` request, before a refresh that carries one. Answer it with a `2xx` status, such as `204`, `Access-Control-Allow-Origin` and `Access-Control-Allow-Headers: Authorization, Nimiq-Pay-Addresses`. Name both headers: `*` doesn't cover `Authorization`. Any other answer, such as a `404` or `405`, makes every refresh with a token or the addresses fail.
- **A preflight belongs to its refresh.** It doesn't count toward the refresh budget on its own, and the 15 seconds a refresh has cover both. Answer every preflight, and don't rely on the web view reusing an earlier answer: a refresh with a token or the addresses may send its own preflight each time.
- **To let Nimiq Pay read `Retry-After`,** send `Access-Control-Expose-Headers: Retry-After` with the answer.
- **Keep answers out of shared caches.** Send `Cache-Control: no-store` with an answer meant for one user, so that no cache between Nimiq Pay and your server keeps it for someone else.

The headers of an endpoint that serves tokens and addresses:

```text
Access-Control-Allow-Origin: *
Access-Control-Allow-Headers: Authorization, Nimiq-Pay-Addresses
Access-Control-Expose-Headers: Retry-After
Cache-Control: no-store
```

## Response

Answer with status `200` and JSON in the body:

- **A state** replaces the widget's whole state, as [States](/mini-apps/widgets/content-and-states#states) describes. Repeat `refresh` in every answer that should be followed by another: an answer without it stops the refreshes, until the widget returns to its resting state and the file's refresh runs again.
- **`null`** returns the widget to its resting state. Nimiq Pay keeps the widget's token, and the `refresh` of your widget file, if it has one, runs on at its interval. [Manage the token on your server](/mini-apps/widgets/per-user-widgets#manage-the-token-on-your-server) says when to answer `null`.

The answer must be at most 8 KB, counted after decompression, and arrive within 15 seconds. Nimiq Pay reads the body as JSON whatever its `Content-Type`. Relative URLs in the state resolve against the folder where Nimiq Pay found your widget file, not against the refresh URL.

These count as a failed refresh: a redirect, `204`, `304` or any other status than `200` except those [Error answers](#error-answers) treats apart (`410`, and `401` or `403` to a widget with a token), a body that is not JSON, a body over the size limit, and a state that breaks a rule. Nimiq Pay doesn't tell your server why it refused an answer. To find out, send the same JSON from your Mini App with `update`, whose rejection names the field ([Read the error](/mini-apps/widgets/testing#read-the-error)).

If your Mini App sends a new state or token, or clears or removes the widget, while a refresh is under way, Nimiq Pay ignores that refresh's answer.

## Error answers

| Answer | What Nimiq Pay does |
| --- | --- |
| `401` or `403`, to a widget with a token | Keeps the card's content and adds "Open to reconnect", where [What each shape shows](/mini-apps/widgets/content-and-states#what-each-shape-shows) says. Refreshes pause, and so do the images that need the token, until your Mini App calls `setToken` or `update`, or clears the widget. |
| `401` or `403`, to a widget without a token | A failed refresh, as below. |
| `410` | Shows "No longer available" in place of the content. Refreshes and trigger checks stop until your Mini App calls `setToken` or `update`, or clears the widget, even after the user logs out of Nimiq Pay and back in. The user can remove the widget by pressing and holding it, then tapping **Remove**. |
| Any other failure: a network error, a timeout, a missing `Access-Control-Allow-Origin`, a redirect, `429`, `503` or any status other than `200`, or a `200` that is not a valid state | The card keeps its last state. The next try waits for the back-off, and at least as long as `Retry-After` asks. After 3 failed refreshes in a row, the card adds "Not updated since …" with the time of its last update, until the next good answer or any other new state: one you send, a clear, a trigger that fires or an expiry. |

`Retry-After` takes seconds or a date. It works with any failed status but a redirect or `410`, and with `401` or `403` only for a widget without a token. While it lasts, every refresh of that widget waits, a pull to refresh and the one a new token makes due included, and so do the images that need the token. A state your Mini App sends or a clear doesn't end the wait.

The statuses look like this:

![2x2 Lumen Coffee widget with a green dot before Lumen points, 1360 PTS, and the line Not updated since the time of the last update in place of the info](/assets/images/mini-apps/widgets/card-stale.webp)

![4x1 Lumen Coffee widget: the icon and the words No longer available, and nothing else](/assets/images/mini-apps/widgets/card-gone.webp)

[Fix a card that looks wrong](/mini-apps/widgets/testing#fix-a-card-that-looks-wrong) lists the causes of each status, and how to fix them.

## When Nimiq Pay refreshes

- **At the interval.** After each change of state, from an answer it accepts, a state you send, a trigger that fires, an expiry or a clear, the next refresh is due `every` seconds later, plus a random delay of up to 30 seconds so that phones don't all ask at once. `every` is kept between 60 seconds and 24 hours. A card that asks for 60 seconds soon uses up its site's budget: [Limits](/mini-apps/widgets/limits#refreshes) says what happens then. A state you send with a `refresh` is first refreshed after its interval, not at once.
- **Early, in five cases:**
  - as soon as My Apps shows the widget after it is added, if the widget has a `refresh` in the widget file;
  - after the user logs out of Nimiq Pay and back in, for each widget that has a `refresh` in the widget file and had no token;
  - when your Mini App sets a token other than the widget's current one, or any token, the current one included, while its refreshes are paused or stopped;
  - when a countdown to `until` in the shown state reaches 0, once, if that state has a `refresh`;
  - on pull to refresh on Home.
- **Within your site's budget.** All widgets of your site share one budget: 30 refreshes per hour, 60 per 3 hours and 180 per 24 hours for one site. The widget that has waited longest goes first, and a refresh over budget waits until the budget allows it. The first refresh after an add or after logging in again, and pull to refresh, don't wait for the budget, but they count.
- **Pull to refresh and countdowns: at most once a minute per widget.** A pull to refresh asks only for widgets whose last request or clear is at least a minute old, and changes nothing for the others. The countdown refresh waits until a minute has passed since the widget's last request or clear. Neither asks while the widget's refreshes are paused or stopped, as on a card with "Open to reconnect" or "No longer available" ([Error answers](#error-answers)), or while a `Retry-After` lasts. The other early refreshes don't wait for the minute: a new token makes a refresh due at once, however recent the last one.
- **Back-off after failures.** The back-off is twice the interval after the first failure, doubling with each failure, at most 30 minutes after the failure. A `Retry-After` is counted up to a day.
- **Only at a check.** Nimiq Pay checks every 15 seconds while My Apps shows a widget, with Nimiq Pay in the foreground and no Mini App or sheet other than My Apps' own open over it, and once on pull to refresh on Home. My Apps must be on and your site not blocked. A refresh that came due in between runs at the next check.

A clear, with `update(id, null)` or `setToken(id, null)`, doesn't refresh at once: the widget's `refresh` in the widget file runs after its interval. [Limits](/mini-apps/widgets/limits#refreshes) has every number in one table.

## Example endpoint

A minimal endpoint for the Lumen points widget, with a token from [Give a widget a token](/mini-apps/widgets/per-user-widgets#give-a-widget-a-token), in the style of a Cloudflare Worker. It answers the preflight that a token or the addresses bring, sends the CORS headers with every answer, and `Cache-Control: no-store` with every answer to a refresh:

```js
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Nimiq-Pay-Addresses',
  'Access-Control-Expose-Headers': 'Retry-After',
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: CORS })

    // Also on errors, so that Nimiq Pay can read the status
    const headers = { ...CORS, 'Cache-Control': 'no-store' }
    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
    let card
    try {
      // Your own lookup of the loyalty card you issued this token for;
      // new URL(request.url).searchParams.get('lang') gives the user's language
      card = token ? await findCardForToken(token) : undefined
    }
    catch {
      return new Response(null, { status: 503, headers })
    }
    // No token, or one you revoked: back to the resting state
    if (!card)
      return Response.json(null, { headers })
    if (card.closed)
      return new Response(null, { status: 410, headers })

    const left = Math.max(0, 1400 - card.points)
    return Response.json({
      content: {
        label: 'Lumen points',
        value: { amount: String(card.points), currency: 'PTS' },
        info: `${left} to a free coffee`,
        tone: left <= 50 ? 'positive' : 'neutral',
        background: { image: 'card' },
      },
      // Repeated in every answer, or the refreshes stop
      refresh: { url: './api/points', every: 900 },
    }, { headers })
  },
}
```

`findCardForToken` stands for your own data lookup. Without a token, or with one you revoked, the endpoint answers `null`, so the card shows its resting state. When the lookup fails, it answers `503`, which Nimiq Pay counts as a failed refresh and retries after the back-off. For a card closed for good, it answers `410`, so the card shows "No longer available" and stops asking. At 1240 points, the card shows what [Refresh from your server](/mini-apps/widgets/keep-widgets-current#refresh-from-your-server) shows; at 1360, the green dot of the `positive` tone appears.
