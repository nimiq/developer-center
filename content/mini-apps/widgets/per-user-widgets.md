---
title: Show Each User Their Own Data
description: Show each user their own data with tokens, private images and addresses
icon: i-tabler:user-circle
navigation:
  title: Per-User Widgets
  order: 4
---

# Show Each User Their Own Data

Your widget file is the same for everyone who adds a widget. To show a user their own points, orders or cashback after your Mini App has closed, your server must know whose data a refresh asks for. This guide shows how to tell it, how to show a private image, and how to sign the user out.

## Choose how your server knows the user

Nimiq Pay never sends cookies with widget requests, so your session cookie doesn't reach your server. Use one of these instead:

| Way | How | What it costs |
| --- | --- | --- |
| An id in the refresh URL | Your Mini App sends a state whose `refresh.url` names the user's data, such as `./api/points?id=c-1042` | Nothing extra. Anyone who knows the URL can read the answer, so use an id nobody can guess |
| A token | Your Mini App calls `setToken`, and Nimiq Pay sends the token with each refresh | Your endpoint must answer a CORS preflight |
| The user's addresses | Your widget file asks for the `addresses` permission, and the user allows it | Your endpoint must answer a CORS preflight. The addresses are a claim, not proof |

A token or the addresses add a header that browsers don't send without asking first, so Nimiq Pay's web view asks with a CORS preflight, an `OPTIONS` request. Answer it with a `2xx` status and these headers:

```text
Access-Control-Allow-Origin: *
Access-Control-Allow-Headers: Authorization, Nimiq-Pay-Addresses
```

Any other answer, such as a 404 or 405, makes every refresh with a token or addresses fail. The [Refresh Endpoint reference](/mini-apps/widgets/refresh-endpoint#cors-and-preflight) has the details.

## Give a widget a token

Once the user has signed in to your Mini App, store a token for the widget, wait until Nimiq Pay has stored it, then send the state:

<!-- example: state -->
```js
const widgets = window.nimiqPay?.widgets
const statusLine = document.querySelector('#widget-status')

// Call after sign-in, with a token your server issued for this user's widget
async function connectPointsWidget(token) {
  if (!widgets)
    return
  try {
    const stored = await widgets.setToken('points', token)
    if (!stored) {
      statusLine.textContent = 'Add the Lumen points widget to My Apps first.'
      return
    }
    await widgets.update('points', {
      content: {
        label: 'Lumen points',
        value: { amount: '1240', currency: 'PTS' },
        info: '160 to a free coffee',
      },
      refresh: { url: './api/points', every: 900 },
    })
  }
  catch (error) {
    statusLine.textContent = `${error.type ?? 'Error'}: ${error.message}`
  }
}
```

Call it wherever a signed-in user and the widget meet: after sign-in, after your own `add('points')` resolves `true`, and when your Mini App opens, for each id `list()` gives, which also covers a widget the user added from the Widgets sheet.

- Nimiq Pay sends the token as `Authorization: Bearer <token>` with each refresh of that widget, and with its images marked `sendToken`. Your Mini App can't read it back.
- `setToken` resolves `false` when the token isn't stored, for example when the widget isn't in My Apps from your page's folder. [Methods](/mini-apps/widgets/javascript-api#methods) lists every case. A token must be 1 to 2048 visible ASCII characters, so no spaces; otherwise `setToken` rejects with `INVALID_TOKEN` and stores nothing.
- **Set the token first, then send the state.** A different token clears what came with the token before: the state and the images fetched with it. A first token, or the same one again, clears nothing. Sent the other way around, your state is lost as soon as the widget already had a different token.
- A new token makes the next refresh due at once. If your server answered with `Retry-After`, the refresh still waits until then. A state you send after the token resets that: the state's `refresh` first runs after its interval.
- Nimiq Pay uses the token after your Mini App has closed. [Manage the token on your server](#manage-the-token-on-your-server) says how to issue, keep and revoke it.

If your endpoint answers `401` or `403` to a widget with a token, with `Access-Control-Allow-Origin` so that Nimiq Pay can read the status, the card keeps its content, adds "Open to reconnect" (where it shows depends on the shape: [What each shape shows](/mini-apps/widgets/content-and-states#what-each-shape-shows)), and Nimiq Pay pauses its refreshes until your Mini App calls `setToken` or `update`. So answer `401` only while the content on the card still belongs to the phone's user, never for a token whose user signed out.

![4x1 Lumen Coffee widget: Order A-42, Preparing your latte, Ready in 4 min, a progress bar, and, in place of the info line, Open to reconnect](/assets/images/mini-apps/widgets/card-reconnect.webp)

When the user next opens your Mini App, get a fresh token, call `setToken`, and send the state again.

## Manage the token on your server

Nimiq Pay stores the token and sends it. What it means is up to your server:

- **Issue** a token after the user signs in to your Mini App: a random value nobody can guess, such as 32 random bytes in base64url, that your server links to that sign-in. It must be 1 to 2048 visible ASCII characters.
- **Keep** a way to send the same token again. Your Mini App can't read it back from Nimiq Pay, and a different token clears the widget's state, so get it from your server again for the same sign-in, or keep it with the sign-in.
- **Let it live** as long as your server keeps that sign-in, not just while your Mini App is open. Nimiq Pay sends it with every refresh of the widget after your Mini App has closed, until your Mini App replaces or clears it, the widget leaves My Apps, or the user logs out of Nimiq Pay.
- **Revoke** it on your server when the user signs out, before you clear the widget ([Sign the user out](#sign-the-user-out)).

Then answer each refresh by the token it carries:

| The refresh carries | Answer | The card |
| --- | --- | --- |
| No token: the widget was added from the Widgets sheet, isn't connected yet, or was cleared with `setToken(id, null)` | `200` with `null` | Stays at rest, and the `refresh` of your widget file, if it has one, runs on |
| A token you revoked, for example because its user signed out | `200` with `null` | Returns to rest. It keeps the token, so later refreshes bring it again |
| A token for data that is gone for good | `410` | Shows "No longer available" in place of the content, and stops refreshing until your Mini App sends a state or a token, or clears the widget |
| A token that expired, while the card shows its own user's data | `401` | Keeps the content, adds "Open to reconnect", and pauses refreshes until your Mini App sends a token or a state |
| A valid token | `200` with the user's state | Shows it |

- A `401` or `403` to a widget without a token is a failed refresh, and after 3 failed refreshes in a row the card adds "Not updated since …". Answer `null` instead.
- **Resting content with a `sendToken` image.** Back at rest, the card shows your file's image, which is the same for every user, as your file fixes its `sha256`. Until that image has been downloaded, though, the card keeps the image it showed before, which can be the user's own. To take every image off the card at once, answer a revoked token with `410` instead: the card shows "No longer available", without an image, until your Mini App sends a state or a token, or clears the widget.

## Show a private image

An image meant for one user, such as a member card with their name, can go with the token. Send it in a state, with `sendToken: true` on the image. In the widget file, an image has a fixed `sha256`, so it is the same for every user; `sendToken` there only means widgets without a token don't get it:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('points', {
  content: {
    label: 'Lumen points',
    value: { amount: '1240', currency: 'PTS' },
    info: '160 to a free coffee',
    background: {
      image: {
        url: './cards/c-1042.webp',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        sendToken: true,
      },
    },
  },
  refresh: { url: './api/points', every: 900 },
})
```

`sha256` must be the SHA-256 of your image file, as [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds#declare-an-image-in-the-widget-file) explains.

- Nimiq Pay requests the image with the widget's token, as `Authorization: Bearer <token>`, and never without one. Answer its preflight with a `2xx` status, `Access-Control-Allow-Origin` and `Access-Control-Allow-Headers: Authorization`, and the image itself with `Access-Control-Allow-Origin`.
- Answer the image with `Cache-Control: no-store`, so that no cache between Nimiq Pay and your server keeps it for someone else.
- Until the widget has a token, while its refreshes are paused by a `401` or `403`, or while your server asked it to wait with `Retry-After`, Nimiq Pay doesn't request the image. The card keeps the image it showed before, or stays plain.
- After a `410`, the card shows "No longer available" without an image.
- The images go with their token: after a different token, the card has no such image until Nimiq Pay has downloaded it again.
- The Widgets sheet's previews leave these images out, as there is no token before a widget is added.

## Ask for the user's addresses

A widget can send the user's addresses with its refreshes, so your server can show, for example, the cashback earned by payments from them. Add the `addresses` permission to the widget:

<!-- example: file -->
```json
{
  "v": 1,
  "name": "Lumen Coffee",
  "widgets": [
    {
      "id": "cashback",
      "name": "Cashback",
      "description": "Your NIM cashback for payments at Lumen.",
      "sizes": ["4x1"],
      "permissions": ["addresses"],
      "content": {
        "label": "Cashback",
        "value": { "text": "See your cashback" },
        "info": "2% back in NIM at Lumen"
      },
      "demo": {
        "label": "Cashback this month",
        "value": { "amount": "12.5", "currency": "NIM" },
        "info": "2% back on every NIM payment",
        "tone": "positive"
      },
      "refresh": { "url": "./api/cashback", "every": 900 }
    }
  ]
}
```

Nimiq Pay asks the user when the widget is added, from your Mini App or from the Widgets sheet, whether the user taps one of its previews or **Add**. The sheet that asks lists "Appears as {name} in My Apps" when the widget shows your Mini App's name, then "Shows what {host} sends", "May contact {host} regularly to stay up to date", "Sends your addresses to {host} with every refresh", "Cannot move funds" and "Remove it any time from its menu", where `{host}` is your site's hostname. If the user taps **Not now**, the widget isn't added:

![The sheet that asks to add the Cashback widget: Add Cashback to My Apps?, with the lines Appears as Lumen Coffee in My Apps, Shows what 10.0.2.2 sends, May contact 10.0.2.2 regularly to stay up to date, Sends your addresses to 10.0.2.2 with every refresh, Cannot move funds and Remove it any time from its menu, and the buttons Add to My Apps and Not now. The sheet names the site by its host; this one was opened from a local test server](/assets/images/mini-apps/widgets/consent-sheet-addresses.webp)

Once the user has allowed it, each refresh carries a `Nimiq-Pay-Addresses` header. It joins the addresses with a comma and a space: the user's Nimiq addresses, in the spaced form [`listAccounts`](/mini-apps/api-reference/nimiq-provider#listaccounts) gives, then, if the wallet has one, the EVM address that [`eth_requestAccounts`](/mini-apps/api-reference/ethereum-provider) gives (compare it without regard to case):

```text
Nimiq-Pay-Addresses: NQ07 0000 0000 0000 0000 0000 0000 0000 0000, 0x0000000000000000000000000000000000000000
```

- **The header is a claim, not proof of ownership.** Anyone can send any header to your server. Show only what is public or harmless for an address, or combine the addresses with a token your Mini App set.
- Nimiq Pay reads the addresses at each refresh. Without the user's permission, the widget works as usual, without the header.
- Your endpoint must answer the preflight with `Access-Control-Allow-Headers: Nimiq-Pay-Addresses`.
- **Adding the permission later** grants nothing by itself. Once Nimiq Pay has re-read your widget file for My Apps ([When Nimiq Pay reads the file](/mini-apps/widgets/widget-file#when-nimiq-pay-reads-the-file)), the card that opens when the user presses and holds your Mini App in My Apps offers **Allow sending your addresses**, and when your Mini App calls `add` for that widget, Nimiq Pay asks the user too. Until that re-read, `add` resolves `true` without asking.
- **The user decides.** They press and hold the widget, tap the ⓘ on the card that opens, and tap **Stop sharing your addresses**. Removing the widget ends the sharing too. After they stop, that menu offers **Share your addresses again**, but your `add` call no longer asks.

## Sign the user out

When the user signs out of your Mini App, revoke their token on your server, then clear every widget that shows their data. `setToken(id, null)` clears the widget's state, its token and everything that came with the token:

```js
const widgets = window.nimiqPay?.widgets
const ids = ['order', 'points', 'menu', 'cashback']

async function clearWidgets() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const cleared = await Promise.all(ids.map(id => widgets.setToken(id, null).catch(() => false)))
    if (!cleared.includes(false))
      return true
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  return false
}

// Call on sign-out, after your server has revoked the token,
// and before you open a popup or leave your site
async function clearWidgetsOnSignOut() {
  if (widgets && !await clearWidgets()) {
    // Let the user go, and finish the clear when your Mini App next opens
    localStorage.setItem('clearWidgetsOnOpen', 'true')
  }
}

// Call when your Mini App opens, before it sets any token
async function finishPendingClear() {
  if (widgets && localStorage.getItem('clearWidgetsOnOpen') && await clearWidgets())
    localStorage.removeItem('clearWidgetsOnOpen')
}
```

- **Revoke the token first.** Once your server answers its refreshes with `null`, the card returns to rest at its next refresh, even if the clear on the phone fails. A state without a `refresh` stays until its `expiresAt`, so give such states one.
- **Clear every id in your widget file.** A clear goes by id across your whole site, whichever folder the widget was added from.
- **Retry a `false`, then let the user go.** A clear resolves `false` right after Nimiq Pay starts, while it can't read the widgets in My Apps, or when it couldn't store the change. The code retries for a few seconds; if the clear still fails, it finishes the clear the next time your Mini App opens, before it sets any token ([Clearing and removing](/mini-apps/widgets/javascript-api#clearing-and-removing)).
- **Clear before you open a popup or leave your site.** While a popup your page opened is open, your calls that change widgets reject with `WIDGETS_UNAVAILABLE_HERE`. While the in-app browser shows another site, Nimiq Pay doesn't answer your page's calls at all.

The widgets stay in My Apps, at rest. [Clearing and removing](/mini-apps/widgets/javascript-api#clearing-and-removing) has the full rules, and compares `setToken(id, null)` with `update(id, null)`, which keeps the token, and `remove(id)`.

## When the user logs out of Nimiq Pay

Widgets belong to the Nimiq Pay account on the device. When the user logs out of Nimiq Pay and back in to the same account, they find the same widgets, in the same order and shapes, with the same permission to send their addresses. But what your Mini App sent is gone:

- The states your Mini App sent and the tokens it set are gone.
- A widget that had a token shows "Open to reconnect" until your Mini App sends a state or a token, or clears the widget. It makes no refreshes until then.
- A widget that your server ended with `410` stays ended, showing "No longer available".
- Another account on the same device starts without them.

So when your Mini App opens, check `list()`, and give the widgets in My Apps a token and a state again.

::callout{icon="i-tabler-alert-triangle" color="warning" title="Keep your sign-in to one Nimiq Pay account"}
Nimiq Pay asks its in-app browser to delete cookies when your Mini App closes and when one opens, but it doesn't clear your Mini App's local storage or IndexedDB, not even when the user logs out of Nimiq Pay. A sign-in kept there is still there when someone logs in to another account on that phone, and your open-time `setToken` would then put the first user's token on the second account's widgets. Either:

- keep the sign-in in a cookie, so that the user signs in again at each visit while the token stays valid on your server; or
- tie it to the Nimiq Pay account: keep the first address that [`listAccounts`](/mini-apps/api-reference/nimiq-provider#listaccounts) gives at sign-in, the account's own, and send a token only once `listAccounts` gives that address first again. The first `listAccounts` call of a visit asks the user to share their addresses; later calls in that visit answer from a cache.
::

To check your work, sign in, close your Mini App, pull down on Home and swipe to My Apps: the card shows what your server answers for that user. A pull asks at most once a minute per widget, so wait a minute before you pull again. If it shows "Open to reconnect" or "Not updated since …" instead, see [Fix a card that looks wrong](/mini-apps/widgets/testing#fix-a-card-that-looks-wrong).
