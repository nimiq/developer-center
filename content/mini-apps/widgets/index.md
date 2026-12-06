---
title: Home Screen Widgets for Mini Apps
description: Show live cards from your Mini App on the Nimiq Pay Home screen
icon: i-tabler:layout-dashboard
navigation:
  title: Widgets
  order: 1
---

# Home Screen Widgets for Mini Apps

A widget is a small card that your Mini App puts on the Nimiq Pay Home screen. It shows something the user wants to check at a glance, such as an order on its way or a points balance, and it stays on Home after your Mini App closes. Widgets are an Experimental feature: users turn them on in **Settings > Experimental > Home screen widgets** ([Availability](#availability)).

## What a widget is

Nimiq Pay draws every widget itself. You describe what the card means in JSON: a label, a value, a line of info, a tone such as positive or attention, and, if you like, a progress bar, a countdown, rows, a chart or a background image. You never send layout, colors or fonts, so every widget looks like the rest of Nimiq Pay. No code of yours runs on Home.

The card's header belongs to Nimiq Pay: your Mini App's icon and name, and a ⋯ menu for the user. A widget has no buttons or inputs. Tapping it opens your Mini App at the page the card names, or else at the widget file's folder, and on a large card each row can open its own page.

## Sizes

A widget file lists shapes in `sizes`. A shape is its columns × rows on Home's four-column grid, written `<columns>x<rows>`. Nimiq Pay accepts `2x1`, `3x1`, `4x1`, `2x2`, `3x2`, `4x2`, `2x3`, `4x3`, `2x4` and `4x4`. Home draws three of them, and each gives the widget a look:

| Shape in `sizes` | Look on Home |
| --- | --- |
| `2x2` | Small card |
| `4x1` | Medium card |
| `4x2` | Large card |

A widget also comes as an icon. Nimiq Pay always offers it, so you never list it. The first look your shapes give is the default. The ⋯ menu and the gallery list the looks in a fixed order: Icon, Small, Medium, Large. The user can switch to any other look from the widget's ⋯ menu. A shape Home doesn't draw is accepted and not offered on Home. A widget that lists none of the three shows as the medium card.

On Home, an icon takes a quarter of the width, a small card half, and medium and large cards the full width.

<img class="object-contain max-h-[max(80vh,220px)]" src="/assets/images/mini-apps/widgets/home-all-sizes.webp" alt="Nimiq Pay Home with widgets from two Mini Apps: a large Today's specials card from Lumen Coffee, a small Roast of the week card from Lumen Roastery between two of its icon widgets, and a small Lumen points card from Lumen Coffee" />

An **icon** shows your Mini App's icon and name, with a colored dot when the tone isn't neutral.

![Icon-size widget: the Lumen Coffee icon with a green dot, above the name Lumen Coffee](/assets/images/mini-apps/widgets/card-points-icon.webp)

A **small** card (`2x2`) shows the label, the value and the info line.

![Small Lumen Coffee widget: Lumen points, 1240 PTS, 160 to a free coffee](/assets/images/mini-apps/widgets/card-small.webp)

A **medium** card (`4x1`) shows the same, plus a countdown on the right and a progress bar.

![Medium Lumen Coffee widget: Order A-42, Preparing your latte, Oat latte · Cinnamon bun, the countdown Ready in 4 min, and a progress bar about 40% full](/assets/images/mini-apps/widgets/card-medium-countdown-progress.webp)

A **large** card (`4x2`) adds rows below, or a chart when there are no rows.

![Large Lumen Coffee widget: the same order with the rows Items, Oat latte, cinnamon bun; Total, 185 NIM; and Pickup code, A-42](/assets/images/mini-apps/widgets/card-large-rows.webp)

[Content and States](/mini-apps/widgets/content-and-states) lists everything each look shows.

## How a widget stays current

What your widget file declares is the widget's resting state: what it shows when nothing else was sent. A Mini App runs only while it is open, so a widget changes from its resting state in three ways:

- **Your Mini App sends a state.** While your Mini App is open, it calls `update` with what the widget should show now. The card changes without asking the user.
- **Nimiq Pay follows what you described.** A state can say what comes next and when, with **triggers**: at a time, at a Nimiq block height, when a Nimiq or Polygon transaction is confirmed or fails, or when a Nimiq payment arrives. A state can also expire, which returns the widget to its resting state. Nimiq Pay applies these changes by itself, with no server of yours.
- **Nimiq Pay asks your server.** A widget can name a refresh URL on your site. Nimiq Pay asks it for a new state at the interval you set, even after your Mini App has closed. This is the only way that needs a server.

You can combine all three. Nimiq Pay checks triggers and refreshes only while Home is on screen and Nimiq Pay is in the foreground. [Keep a Widget Up to Date](/mini-apps/widgets/keep-widgets-current) shows each way.

## What users see and control

The user decides which widgets are on Home.

**Adding a widget.** When your Mini App calls `add`, Nimiq Pay first shows a sheet titled "Add {widget name} to Home?". It says that the widget shows what your site sends, that it may contact your site regularly to stay up to date, that it cannot see the user's balance or move funds, and that it can be removed any time from its menu. When the widget will show your Mini App's name rather than your site's address, the sheet also says "Appears as {name} on Home". The user taps **Add to Home** or **Not now**. The sheet never shows your widget's description.

Users can also add widgets from the gallery. They open it from Home, with **Add widgets** while Home has no widgets and **Add** next to the Widgets heading after that, or from the **Widgets** button on the Mini Apps screen. Tapping **Add** in the gallery is the user's consent.

**The ⋯ menu.** Each widget has a ⋯ menu; on an icon-size widget, a long press opens it. The menu starts with your Mini App's icon and name, the widget's name and your site's address. Below them, the user can pick another look, share your Mini App, or remove the widget from Home:

![The widget's menu: Size with the choices Small, Medium and Large, then Share, Remove from Home, and Cancel](/assets/images/mini-apps/widgets/menu-basic.webp)

For a Mini App listed in Nimiq Pay (your [nimiq/awesome listing](/mini-apps/development/mini-app-icon#set-your-icon-with-a-listing-logo)), the menu also offers **Report**.

**Addresses.** A widget can ask to send the user's addresses to your server with its refreshes. Nimiq Pay then asks first, even when the widget is added from the gallery, and the sheet says "Sends your addresses to {host} with every refresh" and "Cannot move funds". The user can stop sharing from the widget's ⋯ menu. See [Per-User Widgets](/mini-apps/widgets/per-user-widgets#ask-for-the-users-addresses).

**Accounts.** Widgets belong to the Nimiq Pay account on that device. After logging out and back in, the user finds the same widgets in the same sizes, but what your Mini App sent is gone. Another account on the same device starts without them. [Per-User Widgets](/mini-apps/widgets/per-user-widgets#when-the-user-logs-out-of-nimiq-pay) has the details.

## Availability

::callout{icon="i-tabler-alert-triangle" color="warning" title="Experimental"}
Widgets are an Experimental feature. They are off until the user turns them on, and they may still change. Nimiq can turn widgets off for everyone, and can block a site's widgets.
::

Widgets are off until the user turns on **Settings > Experimental > Home screen widgets** in Nimiq Pay:

![Nimiq Pay's Experimental settings with the Home screen widgets toggle off, above the text: Let Mini Apps show live updates on your Home screen. This feature is still being tested and may change.](/assets/images/mini-apps/widgets/settings-experimental-off.webp)

While widgets are off, Home shows none, the Mini Apps screen has no **Widgets** button, and `add`, `list`, `update` with a state and `setToken` with a token reject with `WIDGETS_DISABLED`. Calls that clear or remove a widget still work. Widgets already on Home are kept, hidden, and come back when the user turns widgets on again.

Nimiq can turn widgets off for everyone. The toggle is then grayed out, with the note "Widgets are paused for now." below it:

![The Home screen widgets toggle grayed out, with the note Widgets are paused for now.](/assets/images/mini-apps/widgets/settings-experimental-paused.webp)

Nimiq can also block a site's widgets. They then show **Not available** on Home, and `add` rejects with `WIDGETS_BLOCKED`.

Versions of Nimiq Pay without widgets have no `window.nimiqPay.widgets`, so check for it before you offer to add a widget. [Versions](/mini-apps/widgets/versions) explains how to support older and newer versions.

## What you need

- **A Mini App on https.** Nimiq Pay accepts widget files, images and refresh URLs over https, on a hostname with a dot. It refuses plain http, IP addresses, `localhost` and local names such as `.local`. For testing, it also accepts `localhost`, `.local` hosts and private IPv4 addresses, over plain http too, while **Allow local Mini Apps** is on in its developer menu ([Test with a local dev server](/mini-apps/widgets/testing#test-with-a-local-dev-server)).
- **A widget file.** `nimiq-pay-widgets.json` next to your Mini App, served with the `Access-Control-Allow-Origin` header.
- **A few lines of JavaScript** that call `window.nimiqPay.widgets`. Nimiq Pay adds this object to your page, so you need no SDK: `@nimiq/mini-app-sdk` has no widget functions.
- **A server on your Mini App's origin**, only if you want refreshes or [private images](/mini-apps/widgets/per-user-widgets#show-a-private-image). A static host is enough for everything else.

A **site** is your Mini App's origin, such as `https://your-app.com`, so `https://www.your-app.com` is another site. Limits, budgets, clears and `remove` go by site, whichever folder a widget comes from ([Limits](/mini-apps/widgets/limits)).

## Next steps

- [Quickstart](/mini-apps/widgets/quickstart): put your first widget on Home.
- Guides: [Keep It Up to Date](/mini-apps/widgets/keep-widgets-current), [Per-User Widgets](/mini-apps/widgets/per-user-widgets), [Images and Backgrounds](/mini-apps/widgets/images-and-backgrounds), [Gallery and Translations](/mini-apps/widgets/gallery-and-translations), [Testing and Troubleshooting](/mini-apps/widgets/testing) and [Versions](/mini-apps/widgets/versions).
- Reference: [Widget File](/mini-apps/widgets/widget-file), [Content and States](/mini-apps/widgets/content-and-states), [JavaScript API](/mini-apps/widgets/javascript-api), [Refresh Endpoint](/mini-apps/widgets/refresh-endpoint), [Errors](/mini-apps/widgets/errors) and [Limits](/mini-apps/widgets/limits).
