---
title: Test and Troubleshoot Widgets
description: Test widgets with the Nimiq Pay app and fix what goes wrong
icon: i-tabler:bug
navigation:
  title: Testing and Troubleshooting
  order: 7
---

# Test and Troubleshoot Widgets

You test widgets with the Nimiq Pay app from the store, and your Mini App on a public https host or on a dev server on your computer. This page sets up that loop, then lists every error and card status with its causes and fixes.

## Serve your Mini App over https

Nimiq Pay opens Mini Apps over https. It refuses an `http://` address, such as the dev server from [Load a Local Mini App](/mini-apps/development/load-local-mini-app), with "Enter a valid app URL", unless you allow local Mini Apps as [Test with a local dev server](#test-with-a-local-dev-server) describes.

Nimiq Pay accepts widget files, images and refresh URLs over https, on a hostname with a dot. It refuses plain http, IP addresses, `localhost` and local names such as `.local`, apart from the local hosts that [Test with a local dev server](#test-with-a-local-dev-server) lets in. An https address on any other IP address or local name may still open, but its widgets don't work: `add` rejects with `NO_WIDGET_FILE`, and the message says that your origin cannot serve widgets.

So deploy each change to a host that serves your files directly, on https on a hostname with a dot:

- **A hosting service.** GitHub Pages, for example, sends `Access-Control-Allow-Origin: *` with its files and its 404 pages. [Send the CORS header](/mini-apps/widgets/quickstart#send-the-cors-header) shows how to add it on some other hosts. A preview deploy works too, if it is public, with no login or password page in front of it, and sends the header.
- **A tunnel** from your computer that gives you an https hostname, if it serves browser requests directly.

::callout{icon="i-tabler-alert-triangle" color="warning" title="No interstitial pages"}
Some hosts and tunnels put a warning, consent or login page in front of browser requests until a special header or cookie skips it. Nimiq Pay sends no cookies and can't add such a header, so it gets that page instead of your widget file. Check your host with the `curl` commands below.
::

## Test with a local dev server

You can also test with your Mini App served from your computer, such as the dev server from [Load a Local Mini App](/mini-apps/development/load-local-mini-app). Nimiq Pay accepts it only while a setting in its developer menu is on. To test this way:

1. Turn on widgets, as [Turn on widgets](#turn-on-widgets) shows.
2. Turn on **Allow local Mini Apps** in Nimiq Pay's developer menu, as [Load a Local Mini App](/mini-apps/development/load-local-mini-app#allow-local-mini-apps) shows.
3. Make your dev server send `Access-Control-Allow-Origin` on every answer, as any host must ([Send the CORS header](/mini-apps/widgets/quickstart#send-the-cors-header)). With Vite, set `server.cors: true` in your `vite.config`. By default, Vite sends the header only to `http` and `https` pages on `localhost`, and Nimiq Pay's page on iOS isn't one of them, so `add` would reject with `WIDGET_FILE_UNREACHABLE`.

While it is on, Nimiq Pay opens Mini Apps on `localhost`, on `.local` hosts and on private IPv4 addresses such as `192.168.1.42`, over plain http too, and accepts their widget files, images and refresh URLs. Every other host still needs https on a hostname with a dot. The developer menu warns that anyone on your network can tamper with a page served over plain http, so turn the setting off when you're done.

### Serve your widgets on localhost

Nimiq Pay downloads widget files, images and refresh answers in its own page, not in your Mini App. On Android, that page is served over https, so its web view blocks plain http requests to your computer's network address as mixed content. On an Android phone over Wi-Fi, your Mini App opens from `http://192.168.1.42:5173`, but its widgets don't load, and `add` rejects with `WIDGET_FILE_UNREACHABLE`. Web views normally exempt `localhost` from this rule, so opening your dev server on `localhost` instead should work:

- **Android emulator, or an Android phone on USB:** run `adb reverse tcp:5173 tcp:5173` with your dev server's port, then open `http://localhost:5173` in Nimiq Pay. The phone's port 5173 then leads to the same port on your computer.
- **iOS Simulator:** open `http://localhost:5173`. The Simulator reaches your computer as `localhost`.

If the widgets still don't load, serve your Mini App over https, as described above.

### While the setting is off

While **Allow local Mini Apps** is off:

- Nimiq Pay refuses an `http://` address on a local host with "Enter a valid app URL".
- Widgets from a local host stay in My Apps as "Not available" under a generic globe, like the widgets of a blocked site. Nimiq Pay sends them no requests, and a tap on them opens nothing.
- `add` rejects with `NO_WIDGET_FILE`, and the message says that your origin cannot serve widgets. `update` and `setToken` with a state or a token resolve `false`, and `list` resolves `[]`.
- The card of your Mini App in My Apps has no **Widgets**.

When you turn the setting on again, the widgets pick up where they left off.

## Turn on widgets

Widgets are off until you turn on **Settings > Experimental > My Apps widgets** in Nimiq Pay:

![Nimiq Pay's Experimental settings with the My Apps widgets toggle turned on](/assets/images/mini-apps/widgets/settings-experimental-on.webp)

- While widgets are off, `add`, `list`, `update` with a state and `setToken` with a token reject with `WIDGETS_DISABLED`. Calls that clear or remove a widget still work.
- Turning widgets off hides the widgets in My Apps and keeps them. Nothing reaches the network. They come back when you turn widgets on again.
- Your Mini App is not told when the setting changes. Call again the next time it opens.
- If the toggle is grayed out, with the note "Widgets are paused for now." below it, Nimiq has turned widgets off for everyone.

## Check your headers

Nimiq Pay reads your widget file, images and refresh answers from its own web view, on a different origin from your site. Each answer needs `Access-Control-Allow-Origin`, errors included. Check them with `curl`. Every answer must show `access-control-allow-origin`:

```bash
# Your widget file: 200, and the body is your JSON, not an HTML page
curl -i -H 'Origin: https://example.com' 'https://your-app.com/nimiq-pay-widgets.json?nimiqPayWidgets=1'

# A missing widget file in a folder Nimiq Pay looks in first: a 404 with the header
curl -I -H 'Origin: https://example.com' https://your-app.com/orders/nimiq-pay-widgets.json

# An image from your widget file
curl -I -H 'Origin: https://example.com' https://your-app.com/images/specials-warm.webp

# Your icon, asked for without an Origin header
curl -I https://your-app.com/favicon.ico

# A refresh URL, with a test token your server issued if your endpoint reads tokens
curl -i -H 'Origin: https://example.com' -H 'Authorization: Bearer YOUR_TEST_TOKEN' 'https://your-app.com/api/points?lang=en&network=mainnet&nimiqPayWidgets=1'

# The preflight before a refresh with a token or addresses: a 2xx status that allows both headers
curl -i -X OPTIONS -H 'Origin: https://example.com' -H 'Access-Control-Request-Method: GET' -H 'Access-Control-Request-Headers: authorization, nimiq-pay-addresses' 'https://your-app.com/api/points'
```

Use your own paths. Nimiq Pay adds `nimiqPayWidgets` to every request for the widget file or a refresh URL, and `lang` and `network` to refreshes ([Request](/mini-apps/widgets/refresh-endpoint#request)); the commands add them only to ask as Nimiq Pay does. For the icon, check the URL your widgets actually use ([Your widgets' icon](/mini-apps/widgets/widget-file#your-widgets-icon)). It must load as an image, and carry the header even when the request has no `Origin`, or send `Vary: Origin`.

If you limit the header to some paths on a production host, it is needed on every path that ends in `/nimiq-pay-widgets.json`, 404s and single-page-app fallback pages included, on your images, on your refresh answers and on your icon.

## See your changes

A state you send with `update` shows in My Apps at once. An edit to your widget file takes longer, because Nimiq Pay keeps the file it read:

- **Pull down on Home to refresh.** For widgets in My Apps, Nimiq Pay re-checks their widget file while My Apps shows one of them once the last check is an hour old; on pull to refresh once it is a minute old. Pull to refresh also asks their refresh URLs again ([When Nimiq Pay refreshes](/mini-apps/widgets/refresh-endpoint#when-nimiq-pay-refreshes)).
- **Restart Nimiq Pay** to see an edit when none of that folder's widgets is in My Apps, for example to test the Widgets sheet or `add` again, and after a call found no valid file. Close Nimiq Pay completely and open it again. If the card of your Mini App still has no **Widgets**, see [The card has no Widgets entry](#the-card-has-no-widgets-entry).

## Test on testnet

To test triggers and payments without real funds, switch Nimiq Pay to testnet as [Load a Local Mini App](/mini-apps/development/load-local-mini-app#test-on-testnet) describes.

- Refresh requests then carry `network=testnet` in the query, so your endpoint can answer with testnet data.
- Chain triggers look on testnet: Nimiq triggers on Nimiq's testnet, and `polygonTx` on Polygon's Amoy testnet. Your Mini App's own EVM requests stay on mainnet, so on testnet a `polygonTx` trigger doesn't find a transaction your Mini App sent through `window.ethereum`.
- Widgets belong to the network they were added on: widgets you added on mainnet don't show on testnet, and the other way around.

## Test a per-user widget

Nimiq Pay doesn't show when a widget's next refresh is due, so drive each case yourself and watch your server's log:

1. **Your endpoint alone.** Call your refresh URL with `curl` as above, once with a test token and once without `Authorization`. You should get that user's state, then `null` ([Manage the token on your server](/mini-apps/widgets/per-user-widgets#manage-the-token-on-your-server)).
2. **A signed-in user.** Sign in, add the widget, close your Mini App, pull down on Home and swipe to My Apps. The card shows that user's data.
3. **A refused token.** Make your endpoint answer `401` for the test token, wait a minute and pull down again: the card adds "Open to reconnect", and it stops refreshing. Then make your endpoint answer `null` for that token, as for a revoked one, open your Mini App so that it sends the token again, close it, wait a minute and pull down: the card returns to rest.
4. **A sign-out.** Sign out in your Mini App: the card returns to rest at once.
5. **A Nimiq Pay logout.** Log out of Nimiq Pay and back in: the widget shows "Open to reconnect" until your Mini App opens and sends a token. Then log in to another account, add the widget and open your Mini App: it must not send the first user's token.

## Read the error

The Nimiq Pay app from the store does not let you attach browser developer tools to a Mini App, so you can't read its console. Show the result of each widget call on your page instead, with the error's `type` and `message`:

```js
const widgets = window.nimiqPay?.widgets
const statusLine = document.querySelector('#widget-status')

async function tryWidgetCall(name, call) {
  try {
    statusLine.textContent = `${name}: ${JSON.stringify(await call())}`
  }
  catch (error) {
    statusLine.textContent = `${name} failed: ${error.message} (${error.type ?? 'no type'})`
  }
}

if (widgets)
  tryWidgetCall(`add('order')`, () => widgets.add('order'))
```

`INVALID_STATE` names the field at fault. Here the state's value had both a text and an amount:

![A Lumen Coffee demo page listing its widgets (Order status, Lumen points, Today's specials, Cashback), each with an Add button, and below the list the line: update('order') failed: Invalid widget state: state.content.value: expected only one of text, amount](/assets/images/mini-apps/widgets/miniapp-invalid-state.webp)

Nimiq Pay doesn't tell your server why it refused a refresh answer. To find out, fetch the answer in your Mini App and send it with `update`, whose rejection names the field. If your endpoint reads the widget's token, send it in this request too. Nimiq Pay doesn't give the token back, so use the one your server issued:

```js
if (widgets) {
  tryWidgetCall('refresh answer', async () => {
    // The token your server issued for this widget; no cookies, as Nimiq Pay sends none
    const token = 'YOUR_TEST_TOKEN'
    const answer = await fetch('./api/points?lang=en&network=mainnet&nimiqPayWidgets=1', { credentials: 'omit', headers: { Authorization: `Bearer ${token}` } }).then(response => response.json())
    // update(id, null) would clear the widget, so only test an answer that is a state
    return answer === null ? 'null, which clears the widget' : widgets.update('points', answer)
  })
}
```

Nimiq Pay resolves a relative refresh URL against the folder of your widget file, while this `fetch` resolves it against your page's address. Change the path if your page is not in that folder.

The [Errors reference](/mini-apps/widgets/errors) explains every message.

## Fix a failed call

**No Add to My Apps button: `window.nimiqPay?.widgets` is missing.** Nimiq Pay adds it only to your page's top frame, on the origin it opened. Check that:

- your page doesn't run in a frame;
- the launch didn't redirect to another origin, `www.` included;
- this Nimiq Pay has widgets: without them, Settings has no **Experimental** entry.

**`update` or `setToken` resolves `false`, or `list` resolves `[]`.** For a state or a token, one of these holds:

- the widget isn't in My Apps from your page's folder;
- Nimiq Pay has no valid widget file for this page: it is missing, invalid or unreachable, or Nimiq Pay is still starting;
- Nimiq Pay can't read the widgets in My Apps;
- Nimiq has blocked your site's widgets;
- your Mini App closed first;
- for `setToken`, Nimiq Pay couldn't store the token.

`list` also resolves `[]` while a popup your page opened is open. A clear, `update(id, null)` or `setToken(id, null)`, resolves `true` even when the widget isn't in My Apps, and `false` only until Nimiq Pay has read the widgets in My Apps or when it couldn't store the change. To find out which, call `add`: when Nimiq Pay finds no valid file or your site is blocked, it rejects with the reason.

Every other failure rejects the call with an error whose `type` is in this table. The [Errors reference](/mini-apps/widgets/errors#error-types) says what each type means.

| `type` | Causes | Fix |
| --- | --- | --- |
| `WIDGETS_DISABLED` | Widgets are off in this Nimiq Pay, or Nimiq has turned them off for everyone. | [Turn on widgets](#turn-on-widgets). If the toggle is grayed out, wait until Nimiq turns widgets on again. |
| `WIDGETS_UNAVAILABLE_HERE` | A popup your page opened is still open. Or, for `add` and `remove`, Nimiq Pay can't read the widgets in My Apps right now. | Call again once the popup has closed. Otherwise, call again after the user has been on My Apps: Nimiq Pay reads its widgets again when My Apps shows. |
| `NO_WIDGET_FILE` | None of the folders Nimiq Pay searched has a valid file: each answered with a status other than `200` (a `404`, or a `403` on some hosts), a redirect, a body that isn't JSON (a syntax error, or an HTML page your host serves for unknown paths), or a file over the size limit ([Where to put the file](/mini-apps/widgets/widget-file#where-to-put-the-file)). Or your site can't serve widgets: it isn't on https on a hostname with a dot, nor on a local host while **Allow local Mini Apps** is on ([Test with a local dev server](#test-with-a-local-dev-server)). | Fix the file or the host, and check with `curl`. The message lists each folder Nimiq Pay tried and why it failed. After fixing the file, restart Nimiq Pay before trying again: it remembers the missing or invalid file until it restarts. When your site can't serve widgets, the message names only your origin: `<origin> cannot serve widgets`. For a local host, turn on **Allow local Mini Apps**, which works at once, without a restart. |
| `WIDGET_FILE_UNREACHABLE` | Nimiq Pay got no answer it could use: `Access-Control-Allow-Origin` is missing on the file, or on any answer of a folder it looks in first, such as a 404, a 403 or a single-page-app fallback page; your server answered with a 5xx or 429; the request timed out; the phone is offline or can't reach your host; on Android, the file is on plain http on a host other than `localhost` ([Serve your widgets on localhost](#serve-your-widgets-on-localhost)); or Nimiq Pay is still starting. | Send the header on every answer for paths that end in `/nimiq-pay-widgets.json`, 404s included, and check with `curl`. Then call again: no restart is needed. |
| `INVALID_WIDGET_FILE` | Nimiq Pay found JSON but refused it. The message names the field and the problem. | Fix that field ([Widget File reference](/mini-apps/widgets/widget-file)). After fixing the file, restart Nimiq Pay before trying again: it remembers the missing or invalid file until it restarts. |
| `WIDGETS_BLOCKED` | Nimiq has blocked your site's widgets. | Your code can't change this. The block lasts until Nimiq lifts it. |
| `NO_SUCH_WIDGET` | The file Nimiq Pay found declares no widget with that id that this Nimiq Pay can show: a typo; a file in another folder than you expect, such as the site root's when the file in your Mini App's folder is invalid; a widget with no shape this Nimiq Pay knows ([Versions](/mini-apps/widgets/versions#add-features-without-breaking-older-versions)); or an edit Nimiq Pay hasn't read yet. | Compare the id with your file. The message names the file Nimiq Pay found. [See your changes](#see-your-changes) after an edit. |
| `MY_APPS_FULL` | My Apps is full: at most 10 widgets in My Apps in all. | Ask the user to remove a widget from My Apps, then call `add` again. |
| `MINI_APP_LIMIT` | Your site has reached its share of My Apps: at most 6 widgets in My Apps for one site, all its Mini Apps together. | Ask the user to remove one of your site's widgets, then call `add` again. |
| `INVALID_STATE` | The state breaks a rule, or `update` was called without a state. The message names the field. | Fix the field ([Content and States](/mini-apps/widgets/content-and-states)). |
| `INVALID_TOKEN` | The token is neither `null` nor 1 to 2048 visible ASCII characters. Spaces are not allowed. | Encode the token, for example as base64url, and keep it within the limit. |
| `INVALID_REQUEST` | The id doesn't follow the widget id rules ([Widget fields](/mini-apps/widgets/widget-file#widget-fields)). | Pass the `id` from your widget file. |
| `INTERNAL_ERROR` | Something failed inside Nimiq Pay. | Try again. |
| An `Error` without `type` | Nimiq Pay never answered the call, and the call rejects after 155 seconds. Nimiq Pay doesn't answer calls from a popup window, nor calls made while the in-app browser shows another site or before your page has finished loading after coming back from one. | Call from your own page, on the origin Nimiq Pay opened, after it has loaded. |

## Fix a card that looks wrong

| What you see | Causes | Fix |
| --- | --- | --- |
| "Open to reconnect" | Your refresh URL answered `401` or `403`, with `Access-Control-Allow-Origin`, to a widget with a token, or the user logged out of Nimiq Pay and back in while the widget had a token. Refreshes are paused. Without the header, Nimiq Pay can't read the status, and the answer counts as a failed refresh. | When your Mini App opens, call `setToken` with a valid token, then send the state again ([Give a widget a token](/mini-apps/widgets/per-user-widgets#give-a-widget-a-token)). |
| "Not updated since …" | The card shows it after 3 failed refreshes in a row, and keeps its last content. A refresh fails when the phone can't reach your host, or when the answer lacks `Access-Control-Allow-Origin`, has a status other than `200` that the rows above and below don't cover (a redirect included), takes more than 15 seconds, or is a `200` whose body is over the [size limit](/mini-apps/widgets/limits#files-states-and-tokens), not JSON or not a valid state. | Check the URL with `curl`, and send its answer with `update` to read why it is refused ([Read the error](#read-the-error)). The line goes away with the next good answer. |
| "No longer available" | Your refresh URL answered `410`, with `Access-Control-Allow-Origin`. Nimiq Pay stops refreshing the widget, even after the user logs out and back in. | Send a state or a token from your Mini App to bring it back. The user can remove it from its card: press and hold it, then tap **Remove**. |
| "Not available" under a generic globe | Nimiq has blocked your site's widgets, or the widget comes from a local host while **Allow local Mini Apps** is off. They open nothing, and Nimiq Pay sends no requests to your site. | For a local host, turn the setting on again ([Test with a local dev server](#test-with-a-local-dev-server)). Otherwise your code can't change this: the block lasts until Nimiq lifts it. |
| A generic globe instead of your icon, with your name and content as usual | Your icon's answer lacks `Access-Control-Allow-Origin`, or sends it only when the request has an `Origin` without `Vary: Origin`, or it is not an image, for example a 404 page or the HTML page your host serves for unknown paths. A widget in another folder of a listed Mini App's site shows that site's `/favicon.ico`. | Send the header on your icon's every answer ([Your widgets' icon](/mini-apps/widgets/widget-file#your-widgets-icon)). |
| A card with no background image | The image failed: see [When an image doesn't show](/mini-apps/widgets/images-and-backgrounds#when-an-image-doesnt-show). | Fix the image. Nimiq Pay tries a failed image again only after a wait, or at once for a new image with a new hash. |
| Old content after you edited the file | Nimiq Pay hasn't re-read the file yet. Or the edited file is invalid or can't be read: a re-check ignores it, and the widgets keep what they last read. Or the card shows a state, one you sent or a refresh answer, which hides the file's content until it ends. Or the user's language has a `translations` entry whose `content` replaces the one you edited. | Pull to refresh ([See your changes](#see-your-changes)). Check the file with `curl`, or restart Nimiq Pay and call `add`, which then names what is wrong with it. To see the file's content, clear the state with `update(id, null)`. |
| "A Mini App can have at most 6 widgets in My Apps" under **More widgets** in the Widgets sheet, with no **Add** | Your site has reached its share of My Apps: at most 6 widgets in My Apps for one site, all its Mini Apps together. | The user must remove one of your site's widgets first. Your own `add` call rejects with `MINI_APP_LIMIT` instead. |
| "My Apps holds at most 10 widgets" under **More widgets** in the Widgets sheet, with no **Add** | My Apps is full: at most 10 widgets in My Apps in all. | The user must remove a widget first. Your own `add` call rejects with `MY_APPS_FULL` instead. |

The statuses look like this. "Open to reconnect" and "Not updated since …" take the place of the info line, and on some shapes of other parts of the card: [What each shape shows](/mini-apps/widgets/content-and-states#what-each-shape-shows) says which. On a `2x2` card they replace the info line, as the second shot below shows; the card shows the tone's dot, the label and the value as usual.

![4x1 Lumen Coffee widget, Order A-42, Preparing your latte, with a progress bar and, in place of the info line, Open to reconnect](/assets/images/mini-apps/widgets/card-reconnect.webp)

![2x2 Lumen Coffee widget with a green dot before Lumen points, 1360 PTS, and the line Not updated since the time of the last update in place of the info](/assets/images/mini-apps/widgets/card-stale.webp)

![4x1 Lumen Coffee widget: the icon and the words No longer available, and nothing else](/assets/images/mini-apps/widgets/card-gone.webp)

A blocked widget shows a generic globe instead of your icon. The header shows your site's address, or your listing's name for a listed Mini App, instead of the name from your widget file, and the card reads "Not available". A widget that only lacks its icon shows the same globe, but with your Mini App's name and its usual content.

![2x2 widget of a blocked site: a generic globe icon with the site's address as its header (here a local test server, 127.0.0.1/lumen), and the words Not available](/assets/images/mini-apps/widgets/card-blocked.webp)

When a limit is reached, the Widgets sheet says so under **More widgets**, in place of **Add**:

![The More widgets section of the Widgets sheet reading A Mini App can have at most 6 widgets in My Apps, above a widget called Pickup queue with no Add button](/assets/images/mini-apps/widgets/limit-mini-app-widgets.webp)

![The More widgets section of the Widgets sheet reading My Apps holds at most 10 widgets, above two widgets, Order status and Lumen points, with no Add button](/assets/images/mini-apps/widgets/limit-my-apps-full.webp)

## The card has no Widgets entry

When the user presses and holds your Mini App in My Apps, its card shows **Widgets** only when Nimiq Pay has read a widget file with at least one widget it can show, and widgets are on. It is missing when:

- widgets are off, or Nimiq has turned them off for everyone ([Turn on widgets](#turn-on-widgets));
- the widget file is missing or invalid, or declares no widget this Nimiq Pay can show;
- none of the folders Nimiq Pay searched, from the URL My Apps holds your Mini App by, has the file; for a listed Mini App that is the URL in your listing ([Listed Mini Apps](/mini-apps/widgets/widget-file#listed-mini-apps));
- its site can't serve widgets, such as a local host while **Allow local Mini Apps** is off;
- Nimiq has blocked your site's widgets.

A missing file is remembered until Nimiq Pay restarts. To fix it, fix the file, restart Nimiq Pay, then press and hold your Mini App in My Apps again, or open your Mini App and tap its **Add to My Apps** button: both search for the file again. [Widgets Sheet and Translations](/mini-apps/widgets/widgets-sheet-and-translations#how-people-find-your-widgets) has the details.
