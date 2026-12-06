---
title: Widgets for Mini Apps
description: Show live cards from your Mini App in Nimiq Pay's My Apps
icon: i-tabler:layout-dashboard
navigation:
  title: Widgets
  order: 1
---

# Widgets for Mini Apps

A widget is a card that your Mini App puts in Nimiq Pay's My Apps, the pages one swipe from Home. It shows something the user wants to check at a glance, such as an order on its way or a points balance, and it stays in My Apps after your Mini App closes. Widgets are an Experimental feature: users turn them on in **Settings > Experimental > My Apps widgets** ([Availability](#availability)).

## What a widget is

Nimiq Pay draws every widget itself. You describe what the card means in JSON: a label, a value, a line of info, a tone such as positive or attention, and, if you like, a progress bar, a countdown, rows, a chart or a background image. You never send layout, colors or fonts, so every widget looks like the rest of Nimiq Pay. No code of yours runs in My Apps.

The card's header belongs to Nimiq Pay: your Mini App's icon and name. A widget has no buttons or inputs. Tapping it opens your Mini App at the page the card names, or else at the widget file's folder, and on a card with room for rows, each row can open its own page. Pressing and holding it opens a card of actions for the user: **Share**, **Widgets** and **Remove**.

## My Apps

My Apps is where Nimiq Pay's users keep their Mini Apps, on pages one swipe from Home laid out like a phone's home screen. A Mini App is a tile on a grid of four columns. At `1x1` it is your Mini App's icon and name. When your Mini App has widgets, its tile can become one of them, and each further widget can have a tile of its own. The user moves the tiles and sets their shapes.

## Shapes

You list the shapes each widget supports in `sizes`, written `<columns>x<rows>`: `2x1`, `3x1`, `4x1`, `2x2`, `3x2`, `4x2`, `2x3`, `4x3`, `2x4` and `4x4`. The first is the widget's default shape. The user can pick any other shape you list in the Widgets sheet, or drag a corner of the card to the shapes you list.

<img class="object-contain max-h-[max(80vh,220px)]" src="/assets/images/mini-apps/widgets/my-apps-shapes.webp" alt="My Apps with the SwapSpace icon, the Lumen Coffee order widget at 4x1 in its ready state (Order A-42, Ready for pickup, Show code A-42 at the counter), the Lumen points widget at 2x2, the Lumen Roastery icon and the Add app tile" />

The more room a shape has, the more of your content it shows:

- `2x1` shows your Mini App's icon and name, the label and the value.
- `3x1` and `4x1` add the info line, and `4x1` adds a countdown and a small chart, or the progress bar.
- `2x2` and bigger add the chart and the progress bar, and the shapes with room for them add rows. Two columns wide, they have no countdown and the progress bar takes the info's place; `3x2`, `4x2`, `4x3` and `4x4` show the countdown beside the value.

![2x2 Lumen Coffee widget: the Lumen Coffee icon and name, then Lumen points, 1240 PTS, 160 to a free coffee](/assets/images/mini-apps/widgets/card-2x2.webp)

![4x1 Lumen Coffee widget: Order A-42, Preparing your latte, Oat latte · Cinnamon bun, the countdown Ready in 4 min, and a progress bar about 40% full](/assets/images/mini-apps/widgets/card-4x1-countdown-progress.webp)

![4x3 Lumen Coffee widget: the Lumen Coffee icon and name with Oat latte · Cinnamon bun on the right, Order A-42, Preparing your latte, the countdown Ready in 4 min, a progress bar, and the rows Items, Oat latte, cinnamon bun; Total, 185 NIM; and Pickup code, A-42](/assets/images/mini-apps/widgets/card-4x3-rows.webp)

[Content and States](/mini-apps/widgets/content-and-states#what-each-shape-shows) lists everything each shape shows. The first widget in your file is your Mini App's **default widget**: the one your Mini App's icon in My Apps turns into when the user drags the icon's corner. Put first the widget you most want people to see.

## How a widget stays current

What your widget file declares is the widget's resting state: what it shows when nothing else was sent. A Mini App runs only while it is open, so a widget changes from its resting state in three ways:

- **Your Mini App sends a state.** While your Mini App is open, it calls `update` with what the widget should show now. The card changes without asking the user.
- **Nimiq Pay follows what you described.** A state can say what comes next and when, with **triggers**: at a time, at a Nimiq block height, when a Nimiq or Polygon transaction is confirmed or fails, or when a Nimiq payment arrives. A state can also expire, which returns the widget to its resting state. Nimiq Pay applies these changes by itself, with no server of yours.
- **Nimiq Pay asks your server.** A widget can name a refresh URL on your site. Nimiq Pay asks it for a new state at the interval you set, even after your Mini App has closed. This is the only way that needs a server.

You can combine all three. Nimiq Pay checks triggers and refreshes only while My Apps shows a widget and Nimiq Pay is in the foreground. [Keep a Widget Up to Date](/mini-apps/widgets/keep-widgets-current) shows each way.

## What users see and control

The user decides which widgets are in My Apps, where, and in which shape.

**Adding a widget.** When your Mini App calls `add`, Nimiq Pay first shows a sheet titled "Add {widget name} to My Apps?". It says that the widget shows what your site sends, that it may contact your site regularly to stay up to date, that it cannot see the user's balance or move funds, and that it can be removed any time from its menu. When the widget will show your Mini App's name rather than your site's address, the sheet also says "Appears as {name} in My Apps". The user taps **Add to My Apps** or **Not now**. The sheet never shows your widget's description.

Users can also add widgets from the Widgets sheet. They press and hold your Mini App in My Apps, tap **Widgets**, and pick a widget and a shape, or tap **Add** under **More widgets**. Picking a widget or tapping **Add** there is the user's consent. [Widgets Sheet and Translations](/mini-apps/widgets/widgets-sheet-and-translations) shows the sheet.

**The card of actions.** Pressing and holding a tile opens a card with your Mini App's icon and name, an ⓘ, and **Share**, **Widgets** and **Remove**. **Widgets** appears when your Mini App has widgets and widgets are on. The ⓘ opens the widget's menu, which shows your site's address. **Remove** on your Mini App's own tile removes your Mini App and all its widgets from My Apps; on a tile that holds one extra widget, it removes that widget.

For a Mini App listed in Nimiq Pay (your [nimiq/awesome listing](/mini-apps/development/mini-app-icon#set-your-icon-with-a-listing-logo)), the menu behind the ⓘ also offers **Report**.

**Addresses.** A widget can ask to send the user's addresses to your server with its refreshes. Nimiq Pay then asks first, even when the widget is added from the Widgets sheet, and the sheet says "Sends your addresses to {host} with every refresh" and "Cannot move funds". The user can stop sharing from the menu behind the ⓘ. See [Per-User Widgets](/mini-apps/widgets/per-user-widgets#ask-for-the-users-addresses).

**Accounts.** Widgets belong to the Nimiq Pay account on that device. After logging out and back in, the user finds the same widgets in the same shapes, but what your Mini App sent is gone. Another account on the same device starts without them. [Per-User Widgets](/mini-apps/widgets/per-user-widgets#when-the-user-logs-out-of-nimiq-pay) has the details.

## Availability

::callout{icon="i-tabler-alert-triangle" color="warning" title="Experimental"}
Widgets are an Experimental feature. They are off until the user turns them on, and they may still change. Nimiq can turn widgets off for everyone, and can block a site's widgets.
::

Widgets are off until the user turns on **Settings > Experimental > My Apps widgets** in Nimiq Pay:

![Nimiq Pay's Experimental settings with the My Apps widgets toggle off, above the text: Let Mini Apps show live updates in My Apps. This feature is still being tested and may change.](/assets/images/mini-apps/widgets/settings-experimental-off.webp)

While widgets are off, My Apps shows no widgets, the card of actions has no **Widgets**, and `add`, `list`, `update` with a state and `setToken` with a token reject with `WIDGETS_DISABLED`. Calls that clear or remove a widget still work. Widgets already in My Apps are kept, hidden, and come back when the user turns widgets on again.

Nimiq can turn widgets off for everyone. The toggle is then grayed out, with the note "Widgets are paused for now." below it:

![The My Apps widgets toggle grayed out, with the note Widgets are paused for now.](/assets/images/mini-apps/widgets/settings-experimental-paused.webp)

Nimiq can also block a site's widgets. They then show **Not available** in My Apps, and `add` rejects with `WIDGETS_BLOCKED`.

Versions of Nimiq Pay without widgets have no `window.nimiqPay.widgets`, so check for it before you offer to add a widget. [Versions](/mini-apps/widgets/versions) explains how to support older and newer versions.

## What you need

- **A Mini App on https.** Nimiq Pay accepts widget files, images and refresh URLs over https, on a hostname with a dot. It refuses plain http, IP addresses, `localhost` and local names such as `.local`. For testing, it also accepts `localhost`, `.local` hosts and private IPv4 addresses, over plain http too, while **Allow local Mini Apps** is on in its developer menu ([Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server)).
- **A widget file.** `nimiq-pay-widgets.json` next to your Mini App, served with the `Access-Control-Allow-Origin` header.
- **A few lines of JavaScript** that call `window.nimiqPay.widgets`. Nimiq Pay adds this object to your page, so you need no SDK: `@nimiq/mini-app-sdk` has no widget functions.
- **A server on your Mini App's origin**, only if you want refreshes or [private images](/mini-apps/widgets/per-user-widgets#show-a-private-image). A static host is enough for everything else.

A **site** is your Mini App's origin, such as `https://your-app.com`, so `https://www.your-app.com` is another site. Limits, budgets, clears and `remove` go by site, whichever folder a widget comes from ([Limits](/mini-apps/widgets/limits)).

## Next steps

- [Quickstart](/mini-apps/widgets/quickstart): put your first widget in My Apps.
- Guides: [Keep It Up to Date](/mini-apps/widgets/keep-widgets-current), [Per-User Widgets](/mini-apps/widgets/per-user-widgets), [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds), [Widgets Sheet and Translations](/mini-apps/widgets/widgets-sheet-and-translations), [Testing and Troubleshooting](/mini-apps/widgets/testing) and [Versions](/mini-apps/widgets/versions).
- Reference: [Widget File](/mini-apps/widgets/widget-file), [Content and States](/mini-apps/widgets/content-and-states), [JavaScript API](/mini-apps/widgets/javascript-api), [Refresh Endpoint](/mini-apps/widgets/refresh-endpoint), [Errors](/mini-apps/widgets/errors) and [Limits](/mini-apps/widgets/limits).
