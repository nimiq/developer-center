---
title: Widget File Reference
description: Every field and rule of nimiq-pay-widgets.json
icon: i-tabler:file-code
navigation:
  title: Widget File
  order: 9
---

# Widget File Reference

`nimiq-pay-widgets.json` declares your Mini App's widgets: their names, shapes and resting content, and the images and refresh URLs they use. Nimiq Pay reads it from your site. This page lists every field, where the file may live, and when Nimiq Pay reads it.

## Example

The Lumen Coffee file, with three widgets. The first, `order`, is the app's default widget ([Default widget and default shape](#default-widget-and-default-shape)):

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
      },
      "demo": {
        "label": "Order A-42",
        "value": { "text": "Preparing your latte" },
        "info": "Oat latte · Cinnamon bun",
        "progress": 0.45,
        "countdown": { "label": "Ready in", "in": 270 }
      },
      "translations": {
        "de": {
          "name": "Bestellstatus",
          "description": "Begleitet deine Bestellung von der Theke bis zur Abholung."
        }
      }
    },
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
      "refresh": { "url": "./api/points", "every": 900 }
    },
    {
      "id": "menu",
      "name": "Today's specials",
      "description": "What's on the counter today, with prices in NIM.",
      "sizes": ["4x3"],
      "images": {
        "warm": { "url": "./images/specials-warm.webp", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" }
      },
      "content": {
        "label": "Today's specials",
        "value": { "text": "Pumpkin spice latte" },
        "info": "With a pastry until 11:00",
        "rows": [
          { "label": "Flat white", "value": { "amount": "68", "currency": "NIM" } },
          { "label": "Cardamom bun", "value": { "amount": "45", "currency": "NIM" } },
          { "label": "Cold brew", "value": { "amount": "72", "currency": "NIM" } }
        ],
        "background": { "image": "warm" },
        "path": "./menu"
      }
    }
  ]
}
```

Each `sha256` must be the SHA-256 of your image file, as [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds#declare-an-image-in-the-widget-file) explains. The value here is a placeholder. The `points` refresh URL names no user: the endpoint tells users apart by the token your Mini App sets, and answers `null` to a widget that has none yet ([Manage the token on your server](/mini-apps/widgets/per-user-widgets#manage-the-token-on-your-server)).

## Where to put the file

Put the file in your Mini App's folder, next to its `index.html`. For a Mini App at the root of `https://your-app.com`, that is `https://your-app.com/nimiq-pay-widgets.json`.

When your Mini App makes its first widget call that needs the file ([When Nimiq Pay reads the file](#when-nimiq-pay-reads-the-file)), Nimiq Pay looks for it from the path of the first page your Mini App loaded, on the origin Nimiq Pay opened. It keeps that page's result for as long as your Mini App stays open, wherever the page navigates. When the user presses and holds your Mini App in My Apps, it looks from the URL My Apps holds the Mini App by ([Listed Mini Apps](#listed-mini-apps)). A launch that redirects to another origin, `www.` included, gets no `window.nimiqPay` there, so it can't use widgets.

Nimiq Pay takes that path as a folder, then tries its two nearest parent folders, then the site root:

| Page opened | Folders tried, in order |
| --- | --- |
| `https://your-app.com/` | `/` |
| `https://your-app.com/index.html` | `/index.html/`, `/` |
| `https://your-app.com/coffee/` | `/coffee/`, `/` |
| `https://your-app.com/coffee/orders/a42` | `/coffee/orders/a42/`, `/coffee/orders/`, `/coffee/`, `/` |
| `https://your-app.com/a/b/c/d` | `/a/b/c/d/`, `/a/b/c/`, `/a/b/`, `/` |

The first folder with a valid file wins. For each folder:

- **The search stops** at a network error, a timeout, a `5xx` or `429` answer, or an answer without `Access-Control-Allow-Origin`, whatever its status. `add` then rejects with `WIDGET_FILE_UNREACHABLE`; `update` and `setToken` with a state or a token resolve `false`, and `list` resolves `[]`. This way a parent folder's file is never taken for your Mini App's when your own folder couldn't be reached. A `404` without the header in a nearer folder stops the search before it reaches your file, so send the header on every path that ends in `/nimiq-pay-widgets.json`.
- **The search moves up a folder** at any other answer that gives no valid file: a status other than `200`, such as a `404`; a redirect; a body that is not JSON; a file over the size limit; or an invalid file.

When no folder has a valid file, `add` rejects with `NO_WIDGET_FILE`, or with `INVALID_WIDGET_FILE` if one of them answered with JSON that breaks a rule. `update` and `setToken` with a state or a token resolve `false` then too, and `list` resolves `[]`.

### Scope

The folder where Nimiq Pay found the file is the widgets' scope:

- Relative URLs in the file, and in the states you send, resolve against it.
- `list`, and `update` and `setToken` with a state or a token, act on the widgets of that folder.
- Two Mini Apps in different folders of one origin keep their widgets apart. They still share the site's limits and budgets ([Limits](/mini-apps/widgets/limits)), and the clears and `remove`, which go by site ([Clearing and removing](/mini-apps/widgets/javascript-api#clearing-and-removing)).
- The folder doesn't protect one Mini App from another. A page in one folder can act for another folder's widgets, as pages of one origin can already script each other and read each other's storage. Put Mini Apps that must not trust each other on different origins.

### Pages a widget opens

A tap on a card opens your Mini App at the card's `path`, and that page searches for the file again. Keep each `path`, rows' included, in the widget's folder or at most two levels below it. For a widget in `/coffee/`, the page `/coffee/orders/a42` still finds `/coffee/nimiq-pay-widgets.json`, but `/coffee/orders/a42/receipt` doesn't, so the Mini App opened from that page could not update the widget. The site root is searched last, so for a file at the root any path works, as long as no nearer folder stops the search, as described above.

### Listed Mini Apps

My Apps holds a Mini App by its URL. For a Mini App listed in Nimiq Pay (your [nimiq/awesome listing](/mini-apps/development/mini-app-icon#set-your-icon-with-a-listing-logo)), that is the URL in your listing. When the user presses and holds the Mini App in My Apps, Nimiq Pay searches for the file from that URL, taking its path as a folder, as the table above shows. For the URL `https://your-app.com/coffee`, serve `https://your-app.com/coffee/nimiq-pay-widgets.json`.

### A Mini App in a project folder

On a host that serves sites from folders, such as GitHub Pages with `https://your-name.github.io/lumen-coffee/`, put the file in that folder: `https://your-name.github.io/lumen-coffee/nimiq-pay-widgets.json`. Its `"path": "./"` then opens `https://your-name.github.io/lumen-coffee/`.

A file at the root of such a host, `https://your-name.github.io/nimiq-pay-widgets.json`, is found by every Mini App on that host that has no file in a nearer folder.

### Keep the file where it is

Don't move the file to another folder once users have added your widgets. Those widgets stay tied to the old folder:

- `update` and `setToken` from your Mini App resolve `false` for them, as they look in the new folder.
- `add` adds a second widget from the new folder, and the old one stays.
- The clears and `remove` still reach them, as they go by site.

## How Nimiq Pay fetches the file

Nimiq Pay requests `nimiq-pay-widgets.json` in each folder it tries, with `?nimiqPayWidgets=1` added: the widget format this Nimiq Pay reads ([Versions](/mini-apps/widgets/versions#know-which-format-nimiq-pay-reads)). A static file can ignore the query.

- **Over https.** Nimiq Pay accepts widget files, images and refresh URLs over https, on a hostname with a dot. It refuses plain http, IP addresses, `localhost` and local names such as `.local`. On such a site, `add` rejects with `NO_WIDGET_FILE`, and the message says that your origin cannot serve widgets. The exception is for testing: while **Allow local Mini Apps** is on in Nimiq Pay's developer menu, a site on `localhost`, on a `.local` host or on a private IPv4 address can serve widgets, over plain http too. Wherever the widget docs ask for https, http on that site's own origin then works as well ([Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server)).
- **A plain request.** A `GET` with only an `Accept: application/json` header, no cookies and no referrer, so no CORS preflight comes first.
- **From another origin.** Nimiq Pay reads your answers from its own web view, so every answer needs `Access-Control-Allow-Origin` (`*` works), errors such as a `404` included. Without it, Nimiq Pay can't read the answer, not even its status, and counts it as a network error.
- **The header on every path that needs it.** If your host sends `Access-Control-Allow-Origin` only on some paths, include every path that ends in `/nimiq-pay-widgets.json`, 404s and single-page-app fallback pages included, your images, your refresh URLs and your icon.
- **No redirects,** not even within your own origin.
- **`200` only.** Any other status gives no file from that folder, and a `5xx` or `429` also stops the search.
- **Size and time.** The file must be at most 32 KB, and arrive within 15 seconds. It may be served compressed: the limit counts the decompressed bytes.

### Your widgets' icon

Each widget shows your Mini App's icon in its header, and so do the sheets that ask the user about your widgets. Nimiq Pay picks it like this:

1. Your listing's logo, when the widget's folder is the URL of your listing.
2. `/favicon.ico` on your origin, for a widget in another folder of a site that has a listing.
3. Otherwise, the icon your page declares: the `apple-touch-icon`, then the largest `<link rel="icon">`, then `/favicon.ico`, as [Icons from your page](/mini-apps/development/mini-app-icon#icons-from-your-page) describes.

Widget icons load without cookies, as cross-origin images. So the icon's answer must carry `Access-Control-Allow-Origin` too, on every answer, not only when the request has an `Origin` header, or with `Vary: Origin`, so that the web view never reuses a copy cached without the header. It must load as an image, so a missing icon, or an HTML page your host serves in its place, doesn't work. When the icon can't load, the widget shows a generic globe instead, without the Google fallback other Mini App icons get.

## Top-level fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `v` | number | Yes | The file format: `1`. Any other value, the string `"1"` included, makes the file invalid. |
| `name` | string | No | Your Mini App's name. Your widgets show it in their header, on every shape but `3x1` and `4x1`, instead of your site's address, which stays in each widget's menu. Cut to its [length limit](/mini-apps/widgets/limits#text). Not translated. A Mini App whose folder is its listing's URL shows the listing's name instead. Once widgets of the folder are in My Apps, a new name waits for the user's approval ([Change, rename or withdraw widgets](#change-rename-or-withdraw-widgets)). |
| `widgets` | array | Yes | Your widgets, at most 6 widgets in one widget file. The first is your Mini App's default widget. An empty list is valid: it withdraws every widget of this folder. |

Nimiq Pay ignores fields it doesn't know.

## Widget fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | Yes | Lower-case letters, digits and dashes, not starting with a dash, at most 32 characters. Unique in the file. Your JavaScript passes it to `add`, `update`, `setToken` and `remove`. |
| `name` | string | Yes | Shown in the Widgets sheet, on the sheet that asks the user to add the widget, and in the widget's menu. Cut to its [length limit](/mini-apps/widgets/limits#text). |
| `description` | string | No | Shown in the Widgets sheet only, never on the sheet that asks the user to add the widget. Cut to its [length limit](/mini-apps/widgets/limits#text). |
| `sizes` | array of strings | Yes | The shapes the widget comes in, at least one, each written `<columns>x<rows>` on My Apps' grid of four columns: `"2x1"`, `"3x1"`, `"4x1"`, `"2x2"`, `"3x2"`, `"4x2"`, `"2x3"`, `"4x3"`, `"2x4"` or `"4x4"`. The first is the default shape ([below](#default-widget-and-default-shape)). Repeated shapes count once. An empty list, or a value that is not a string, makes the file invalid. A string Nimiq Pay doesn't know as a shape is dropped, and a widget left with none is left out of the file ([Values a later Nimiq Pay may add](/mini-apps/widgets/content-and-states#values-a-later-nimiq-pay-may-add)). |
| `content` | object | Yes | The widget's resting state: what it shows when nothing else was sent. See [Content](/mini-apps/widgets/content-and-states#content). In the file, a countdown counts down to a block height only, and a background image is a key. |
| `demo` | object | No | What the Widgets sheet previews instead of the resting content, and what your Mini App's icon shows while the user drags its corner. See [Demo content](/mini-apps/widgets/content-and-states#demo-content). |
| `images` | object | No | The images a background can name by key, at most 8 images per widget. Each key follows the `id` rules. See [Image object](#image-object). |
| `permissions` | array of strings | No | What the widget asks to send with its refreshes. Today only `"addresses"` ([Per-User Widgets](/mini-apps/widgets/per-user-widgets#ask-for-the-users-addresses)). Nimiq Pay drops values it doesn't know. |
| `refresh` | object | No | A URL that keeps the resting state current. See [Refresh object](#refresh-object). |
| `translations` | object | No | Texts in other languages, keyed by two-letter language code. See [Translations](#translations). |

### Default widget and default shape

- **The default widget** is the first widget in `widgets`. It is the one your Mini App's icon in My Apps turns into when the user drags the icon's corner. Put first the widget you most want people to see.
- **The default shape** is the first shape in a widget's `sizes`. A widget your Mini App adds takes it. When your default widget turns your Mini App's icon into a card, it takes it too, or else the largest shape it lists that fits the page. When the user drags the icon's corner, the widget takes the shape the user drags to. In the Widgets sheet the user can pick any shape you list ([The Widgets sheet](/mini-apps/widgets/widgets-sheet-and-translations#the-widgets-sheet)).
- **List only the shapes you designed for.** A widget drawn at a shape nobody designed for looks empty. [What each shape shows](/mini-apps/widgets/content-and-states#what-each-shape-shows) lists what every shape draws.

### Image object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `url` | string | Yes | The image, relative to the file's folder or absolute. It must be on your Mini App's origin, with the same scheme, host and port, or the file is invalid. |
| `sha256` | string | Yes | The SHA-256 of the image file, as 64 hex digits, in lower or upper case. |
| `sendToken` | boolean | No | `true` requests the image with the widget's token, and never without one ([Show a private image](/mini-apps/widgets/per-user-widgets#show-a-private-image)). |

The image itself must be a PNG, JPEG or WebP file of at most 1 MB and 1024 × 1024 pixels. [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds) explains how Nimiq Pay downloads and checks it.

### Refresh object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `url` | string | Yes | Your refresh endpoint, relative to the file's folder or absolute. It must be on your Mini App's origin, with the same scheme, host and port, without a user name or password, or the file is invalid. |
| `every` | number | Yes | Seconds between refreshes, rounded to whole seconds. `every` is kept between 60 seconds and 24 hours. |

[Refresh Endpoint](/mini-apps/widgets/refresh-endpoint) describes the request and the answer.

### Translations

Each key is a language code of two lower-case letters, such as `de`. Nimiq Pay ignores other keys, such as `pt-BR`, without checking their entries. It checks the entry of every two-letter key, even of a language Nimiq Pay doesn't offer, such as `it`: an entry that is not an object, or that breaks a rule, makes the file invalid. Each entry can have:

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Replaces the widget's `name`. |
| `description` | string | Replaces the widget's `description`. |
| `content` | object | Replaces the whole `content`. Repeat every field you need, `path` and `background` included. |
| `demo` | object | Replaces the whole `demo`. |

Nimiq Pay picks the entry for the language set in Nimiq Pay, and takes each field it lacks from the top level. Nimiq Pay's languages today are `en`, `de`, `es`, `fr` and `pt`. The top-level `name` and the states you send are not translated ([Translate your widgets](/mini-apps/widgets/widgets-sheet-and-translations#translate-your-widgets)).

## URLs in the file

- **Relative URLs** resolve against the folder where Nimiq Pay found the file. In the Lumen Coffee file at the site root, `"./api/points"` is `https://your-app.com/api/points`.
- **Image and refresh URLs** must be on your Mini App's origin, with the same scheme, host and port, without a user name or password. Any other makes the file invalid.
- **A `path`**, on the content or on a row, is where a tap opens your Mini App. A `path` that is not a string makes the file invalid. A `path` that leaves your origin, carries a user name or password, or doesn't parse is dropped: a tap on the card then opens the widget's folder. A row whose `path` is dropped is a plain row: a tap on it opens the card's page, like the rest of the card.
- **A `path` keeps its fragment,** so a hash-routed Mini App can use `"./#/orders"`. A refresh URL's fragment is not sent.

## When Nimiq Pay reads the file

- **On your Mini App's first widget call that needs it:** `add`, `list`, `update` with a state or `setToken` with a token. `remove`, `update(id, null)` and `setToken(id, null)` don't read the file, and neither does opening your Mini App.
- **When the user presses and holds your Mini App in My Apps,** if Nimiq Pay doesn't know yet whether the Mini App has widgets. It searches from the URL My Apps holds the Mini App by. The card shows **Widgets** once the file is read, and the Widgets sheet reads it when it opens.
- **When the user taps Try it** in the **New in My Apps** sheet. Nimiq Pay then searches for the file of the first 6 Mini App icons on the first page of My Apps, and waits up to 4 seconds for an answer.
- **For the rest of the run,** Nimiq Pay keeps what the search found, a missing or invalid file included, until Nimiq Pay restarts. After a search that stopped, as [Where to put the file](#where-to-put-the-file) describes, your Mini App's next widget call searches again, and so does the next press and hold.
- **For widgets in My Apps,** Nimiq Pay re-checks their widget file while My Apps shows one of them, once the last check is an hour old. It re-checks on pull to refresh once the last check is a minute old. One request serves all of a folder's widgets.
- **`add` and the Widgets sheet use the re-checked file** too. A widget added from a copy read long ago is re-checked at the next check.

So an edit to your file reaches widgets in My Apps within the hour, while the user looks at My Apps, or at once on pull to refresh. To see an edit while no widget of that folder is in My Apps, or after a call found no valid file, restart Nimiq Pay ([See your changes](/mini-apps/widgets/testing#see-your-changes)). After a restart, your Mini App's widget calls search again.

## Change, rename or withdraw widgets

When a re-check finds a valid file:

- **Edits apply** to the widgets in My Apps: content, demo, images, refresh, shapes, translations and the widget's `name` and `description`. Nobody approves them.
- **A widget whose shape is no longer listed** takes the largest shape you list that fits where it is on the page. When none fits, a widget on its Mini App's own tile is removed and the tile becomes the icon, and a widget on a tile of its own is removed.
- **A new top-level `name` waits for the user's approval.** Your widgets keep the name the user approved until they tap **Use the new name: {name}** in the card that opens when they press and hold your Mini App in My Apps, or your Mini App calls `add` for a widget that is in My Apps, which asks them. Dropping `name`, or setting it to your address, applies at once, as that only shows your address.
- **A new permission waits too.** Adding `"addresses"` grants nothing by itself: the same card offers **Allow sending your addresses**, and your `add` call for that widget asks. Removing a permission applies at once.
- **A widget leaves My Apps** when a valid file no longer declares it, or lists no shape that fits, as above. A Mini App's tile that showed it becomes the icon, and a tile of its own disappears. `{ "v": 1, "widgets": [] }` withdraws every widget of that folder, and `add` then rejects with `NO_SUCH_WIDGET`.

A missing or broken file, from a `404` to an invalid file or a network error, changes nothing: the widgets in My Apps stay as they are.

## Invalid files

A file is invalid when it is JSON that breaks a rule on this page or on [Content and States](/mini-apps/widgets/content-and-states). Then:

- The card that opens when the user presses and holds your Mini App in My Apps has no **Widgets**, so the user can't add its widgets from there.
- `add` rejects with `INVALID_WIDGET_FILE`, and the message names the field and the problem ([Widget file messages](/mini-apps/widgets/errors#widget-file-messages)).
- Widgets already in My Apps keep what they last read.
- The search doesn't stop at an invalid file: a valid file in a parent folder or at the site root wins over it.

A body that is not JSON, such as a syntax error or an HTML page your host serves for unknown paths, counts as no file: `add` rejects with `NO_WIDGET_FILE`.

After fixing the file, restart Nimiq Pay before trying again: it remembers a missing or invalid file until it restarts.
