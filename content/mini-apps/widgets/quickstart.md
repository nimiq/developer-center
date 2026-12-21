---
title: Add Your First Widget
description: Put your first widget in Nimiq Pay's My Apps
icon: i-tabler:rocket
navigation:
  title: Quickstart
  order: 2
---

# Add Your First Widget

In this tutorial, you put an order status widget for a coffee shop, Lumen Coffee, in Nimiq Pay's My Apps, the pages one swipe from Home. You serve a widget file, add an **Add to My Apps** button to your Mini App, and send the widget its first state. You need no server code and no SDK.

## Prerequisites

- **A Mini App you can deploy over https.** Nimiq Pay accepts widget files, images and refresh URLs over https, on a hostname with a dot. It refuses plain http, IP addresses, `localhost` and local names such as `.local`. While **Allow local Mini Apps** is on in its developer menu, it also accepts `localhost`, `.local` hosts and private IPv4 addresses, over plain http too. [Testing and Troubleshooting](/mini-apps/widgets/testing#serve-your-mini-app-over-https) shows how to test over https, or with a [dev server on your computer](/mini-apps/widgets/testing#test-with-a-local-dev-server).
- **Nimiq Pay on your phone, with an account set up.**

The examples use `https://your-app.com` for your site, with your Mini App's `index.html` at its root.

::callout{icon="i-tabler-alert-triangle" color="warning" title="Experimental"}
My Apps and its widgets are an Experimental feature, off until the user turns My Apps on. Nimiq can pause My Apps for everyone, or block a site's widgets.
::

You turn My Apps on in your own Nimiq Pay once your files are deployed, in [Turn on My Apps in Nimiq Pay](#turn-on-my-apps-in-nimiq-pay).

## Serve the widget file

Nimiq Pay learns about your widgets from a file named `nimiq-pay-widgets.json`. Put it in the same folder as your Mini App's `index.html`, so that it is served at `https://your-app.com/nimiq-pay-widgets.json`. If a build step produces your site, put the file where the build copies it unchanged to the root of the site, such as `public/` in a Vite project:

<!-- example: file -->
```json
{
  "v": 1,
  "name": "Lumen Coffee",
  "widgets": [
    {
      "id": "order",
      "name": "Order status",
      "description": "Follows your order from the counter to pickup.",
      "sizes": ["4x1", "2x2", "4x3"],
      "content": {
        "label": "Your order",
        "value": { "text": "No order in progress" },
        "info": "Order ahead and skip the line",
        "path": "./"
      }
    }
  ]
}
```

- `v` is the file format, `1`.
- The top-level `name` is your Mini App's name. Your widgets show it in their header instead of your site's address, except `3x1` and `4x1` cards, which show only your icon. For a Mini App listed in Nimiq Pay, they show the name in its listing instead ([Show your Mini App's name](/mini-apps/widgets/widgets-sheet-and-translations#show-your-mini-apps-name)).
- `id` is what your JavaScript passes to `add` and `update`.
- The widget's `name` appears in the Widgets sheet, on the sheet that asks the user, and in the widget's menu. The `description` appears only in the Widgets sheet.
- `sizes` lists the shapes the widget supports, as columns and rows on My Apps' grid of four columns. The first one, `4x1`, is the default shape. This is also your Mini App's first widget, so it is your default widget.
- `content` is the widget's resting state: what it shows until your Mini App sends something else. `"path": "./"` makes a tap on the card open the folder of the widget file, here the root of your site.

The [Widget File reference](/mini-apps/widgets/widget-file) lists every field.

### Send the CORS header

Nimiq Pay fetches the file from its own web view, which runs on a different origin from your site. It can read the answer only when your server sends this header:

```text
Access-Control-Allow-Origin: *
```

Send it on every answer for a path that ends in `/nimiq-pay-widgets.json`, 404s included. When your Mini App opens at a deeper path, such as `https://your-app.com/index.html`, Nimiq Pay first asks for `/index.html/nimiq-pay-widgets.json`. If that 404 lacks the header, Nimiq Pay cannot read it and stops looking before it reaches your file.

Send the header on your Mini App's icon too: the `apple-touch-icon` or icon link your page declares, or `/favicon.ico` if it declares none. Send it on every answer, not only when the request has an `Origin` header, or add `Vary: Origin`, so that the web view never reuses a copy of the icon cached without the header. When the icon's answer lacks the header, your widget shows a generic globe instead of your icon.

GitHub Pages, for example, sends `Access-Control-Allow-Origin: *` with its files and its 404 pages.

::collapsible{name="how to send the header on Netlify, Cloudflare Pages or Vercel"}

**Netlify and Cloudflare Pages.** Add a file named `_headers`, with no extension, to the folder your site is published from. In a Vite project, put it in `public/`, which the build copies there:

```text
/*
  Access-Control-Allow-Origin: *
```

**Vercel.** Add this to `vercel.json` in your project's root folder:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" }
      ]
    }
  ]
}
```

Each rule matches every path of your site. The hosts' docs explain the files: [Netlify custom headers](https://docs.netlify.com/routing/headers/), [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/) and [Vercel headers](https://vercel.com/docs/project-configuration/vercel-json#headers). Then check with the commands below that a 404 answer carries the header too. A browser lets other sites read an answer with `*` only when their request carries no cookies, so pages behind a sign-in cookie stay private; to keep the header narrower anyway, limit the rule to the paths [Check your headers](/mini-apps/widgets/testing#check-your-headers) lists.

::

Deploy, then check. Each answer must include `access-control-allow-origin`:

```bash
# Your widget file: 200, and the body is your JSON
curl -i -H 'Origin: https://example.com' https://your-app.com/nimiq-pay-widgets.json
# A missing widget file: it needs the header too
curl -I -H 'Origin: https://example.com' https://your-app.com/missing/nimiq-pay-widgets.json
# Your icon, asked for without an Origin header
curl -I https://your-app.com/favicon.ico
```

The first command must print your JSON after the headers. If it prints an HTML page, your host answers unknown paths with your `index.html`, and Nimiq Pay finds no widget file.

Use the path of your own icon in the last command if your page declares one. It must load as an image: a missing icon, or an HTML page your host serves in its place, also shows the generic globe.

## Add an Add to My Apps button

Add a button, a status line and a script to your page's `<body>`:

```html
<button id="add-widget" type="button" hidden>Add to My Apps</button>
<p id="widget-status" role="status"></p>
<script type="module" src="./widget.js"></script>
```

Create `widget.js` next to `index.html`:

```js
const widgets = window.nimiqPay?.widgets
const addButton = document.querySelector('#add-widget')
const statusLine = document.querySelector('#widget-status')

if (widgets) {
  addButton.hidden = false
  addButton.addEventListener('click', async () => {
    try {
      const added = await widgets.add('order')
      statusLine.textContent = added ? 'Added. Open My Apps to see it.' : 'Not added.'
    }
    catch (error) {
      statusLine.textContent = `${error.type ?? 'Error'}: ${error.message}`
    }
  })
}
```

- `window.nimiqPay?.widgets` exists only inside Nimiq Pay, in a version with widgets, and only in your page's top frame. Anywhere else, the button stays hidden.
- `add('order')` asks the user with a sheet. It resolves `true` when the widget is in My Apps, and `false` when it isn't, usually because the user tapped **Not now**. If the widget is already in My Apps, it resolves `true` without asking to add it again.
- A failed call rejects with an object whose `type` says what went wrong, such as `WIDGETS_DISABLED`, and whose `message` explains it. The script shows both on the page: the Nimiq Pay app from the store does not let you attach browser developer tools to a Mini App, so you can't read its console. A call that Nimiq Pay never answers rejects with an `Error` that has no `type`, hence the `'Error'` fallback.

Deploy again.

## Send the widget a state

Until your Mini App sends a state, the card shows the resting content from your widget file. To show an order instead, call `update` once `add` resolves `true`. Replace `widget.js` with this version:

<!-- example: state -->
```js
const widgets = window.nimiqPay?.widgets
const addButton = document.querySelector('#add-widget')
const statusLine = document.querySelector('#widget-status')

if (widgets) {
  addButton.hidden = false
  addButton.addEventListener('click', async () => {
    try {
      const added = await widgets.add('order')
      if (!added) {
        statusLine.textContent = 'Not added.'
        return
      }
      const updated = await widgets.update('order', {
        content: {
          label: 'Order A-42',
          value: { text: 'Preparing your latte' },
          info: 'Oat latte · Cinnamon bun',
          progress: 0.4,
          countdown: { label: 'Ready in', until: Date.now() + 5 * 60_000 },
          path: './',
        },
      })
      statusLine.textContent = updated ? 'Added. Open My Apps to see it.' : 'Added, but the state was not applied.'
    }
    catch (error) {
      statusLine.textContent = `${error.type ?? 'Error'}: ${error.message}`
    }
  })
}
```

- `update` replaces what the widget shows, without asking the user. It works only for a widget that is in My Apps, and resolves `false` otherwise.
- The state's `content` takes the same fields as the content in your file. This one adds a `progress` from 0 to 1 and a `countdown`, which a `4x1` card shows as a bar and a time on the right. Its countdown runs to `until`, a time in milliseconds as `Date.now()` gives it. Only a state can count down to a time; in the widget file, a countdown runs to a Nimiq block height ([Countdowns](/mini-apps/widgets/content-and-states#countdowns)).
- A state that breaks a rule is refused: `update` rejects with `INVALID_STATE`, and the message names the field.
- `path: './'` opens your Mini App's folder again on a tap. A real order would open its own page.

Deploy again.

## Turn on My Apps in Nimiq Pay

Do this now that your files are deployed. Nimiq Pay remembers a missing file until it restarts.

1. In Nimiq Pay, open the menu on Home and tap **Settings**.
2. Tap **Experimental**.
3. Turn on **My Apps**.

![Nimiq Pay's Experimental settings with the My Apps toggle turned on](/assets/images/mini-apps/widgets/settings-experimental-on.webp)

Until you do, Nimiq Pay shows no My Apps, and `add`, `list`, `update` with a state and `setToken` with a token reject with `WIDGETS_DISABLED`.

If Settings has no **Experimental** entry, your version of Nimiq Pay has no widgets, and your page gets no `window.nimiqPay.widgets` either. If the toggle is grayed out, with the note "My Apps is paused for now." below it, Nimiq has paused My Apps for everyone.

## Add the widget from Nimiq Pay

1. In Nimiq Pay, open the menu on Home and tap **Mini Apps**.
2. Type your site's address, such as `your-app.com`, into the **Search or enter App URL** field and confirm with the keyboard's Go or Enter key. Nimiq Pay adds the `https://`. Type the address your Mini App is served at: after a redirect to another origin, `www.` included, your page gets no `window.nimiqPay`.
3. In your Mini App, tap **Add to My Apps**. Nimiq Pay shows a sheet with your Mini App's icon, titled "Add Order status to My Apps?". It says:
   - "Appears as Lumen Coffee in My Apps"
   - "Shows what your-app.com sends"
   - "May contact your-app.com regularly to stay up to date"
   - "Cannot see your balance or move funds"
   - "Remove it any time from its menu"
4. Tap **Add to My Apps** on the sheet. Your status line reads "Added. Open My Apps to see it."
5. Close your Mini App, then the Mini Apps screen. Nimiq Pay has already turned to My Apps, the page beside Home, where the widget landed. Your Mini App is there as a `4x1` card, its first shape when the page has room for it, and it shows the order you sent:

![4x1 Lumen Coffee widget in My Apps: Order A-42, Preparing your latte, Oat latte · Cinnamon bun, the countdown Ready in 4 min, and a progress bar](/assets/images/mini-apps/widgets/card-4x1-countdown-progress.webp)

Without the `update` call, the card would show the resting content from your widget file:

![4x1 Lumen Coffee widget at rest: Your order, No order in progress, Order ahead and skip the line](/assets/images/mini-apps/widgets/card-4x1-resting.webp)

If you tap **Not now** on the sheet, `add` resolves `false` and doesn't ask again for that widget until you close and reopen your Mini App.

To run through the steps again after adding the widget, press and hold the card in My Apps, tap **Widgets**, pick **Icon**, and reopen your Mini App. Your Mini App stays in My Apps as an icon, and the widget is removed once the Undo toast goes away.

## If the widget doesn't appear

Your status line shows the error's `type`. These are the likeliest causes:

- **No Add to My Apps button.** Your page has no `window.nimiqPay?.widgets`. Either the page runs in a frame (only the top frame gets the object), the launch redirected to another origin (`www.` included, as Nimiq Pay adds the object only on the origin it opened), or your Nimiq Pay has no widgets (Settings has no **Experimental** entry).
- **`WIDGETS_DISABLED`.** My Apps is off. [Turn it on](#turn-on-my-apps-in-nimiq-pay).
- **`NO_WIDGET_FILE`.** Nimiq Pay found no widget file. The file isn't in your Mini App's folder, its answer redirects, it isn't valid JSON, or your site isn't served over https on a hostname with a dot, nor from a local host while **Allow local Mini Apps** is on. Nimiq Pay may also have looked before you deployed the file: a user tapping Try it in the **New in My Apps** sheet searches the first 6 Mini App icons on the first page of My Apps, and a missing file is remembered until Nimiq Pay restarts.
- **`WIDGET_FILE_UNREACHABLE`.** Nimiq Pay got no answer it could use. Usually the `Access-Control-Allow-Origin` header is missing, on the file or on a 404 for a deeper folder. A server error, a timeout or Nimiq Pay still starting up can also cause it; then try again.
- **`INVALID_WIDGET_FILE`.** The file is JSON but breaks a rule. The message names the field.

After you fix a missing or invalid file, close Nimiq Pay completely and open it again before you try once more: Nimiq Pay remembers a missing or invalid file until it restarts. Do the same when an earlier widget call, a press and hold on your Mini App in My Apps, or Try it in the **New in My Apps** sheet looked for the file before you deployed it.

[Testing and Troubleshooting](/mini-apps/widgets/testing#fix-a-failed-call) lists every error with its fix.

## Next steps

- [Keep It Up to Date](/mini-apps/widgets/keep-widgets-current): change the widget at a set time, on a payment, or from your server, even after your Mini App closes.
- [Widgets Sheet and Translations](/mini-apps/widgets/widgets-sheet-and-translations): how people find your widgets in My Apps, how the Widgets sheet previews them, and how to translate them.
- [Widget File](/mini-apps/widgets/widget-file): every field and rule of `nimiq-pay-widgets.json`.
