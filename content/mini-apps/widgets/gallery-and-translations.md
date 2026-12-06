---
title: Present and Translate Your Widgets
description: Help people find, preview and read your widgets in their language
icon: i-tabler:layout-grid-add
navigation:
  title: Gallery and Translations
  order: 6
---

# Present and Translate Your Widgets

Besides your own **Add to Home** button, people add widgets from Nimiq Pay's widget gallery. This guide shows how your widgets appear there, how to show them at their best before anyone adds them, and how to translate them.

## How people find your widgets

The gallery opens from three places in Nimiq Pay:

- **Add widgets** on Home, while Home has no widgets:

  ![The Add widgets button on Nimiq Pay's Home screen](/assets/images/mini-apps/widgets/home-empty.webp)

- **Add**, next to the Widgets heading on Home, once Home has widgets.
- The **Widgets** button on the Mini Apps screen, whose title reads "Discover":

  ![The top of the Mini Apps screen: the title Discover with a Widgets button next to it, above the Search or enter App URL field](/assets/images/mini-apps/widgets/miniapps-widgets-button.webp)

The gallery lists the widgets of the Mini Apps the user has opened, from Nimiq Pay's Recently Viewed list: the 20 most recently opened sites, of which the Mini Apps screen shows 5. At its end, **Find widgets from more Mini Apps** also asks the Mini Apps listed in Nimiq Pay (your [nimiq/awesome listing](/mini-apps/development/mini-app-icon#set-your-icon-with-a-listing-logo)), so people can add a listed Mini App's widgets without opening it first:

![The end of the gallery: the note Mini Apps with widgets appear here once you've opened them, above a Find widgets from more Mini Apps button](/assets/images/mini-apps/widgets/gallery-find-more.webp)

When the gallery asks the listed Mini Apps, it looks for the widget file only in the folder of the URL in your listing, taking its path as a folder, and not in the folders above it. If your listing's URL is `https://your-app.com/coffee`, serve the file at `https://your-app.com/coffee/nimiq-pay-widgets.json`.

A Mini App with an invalid widget file doesn't appear in the gallery. The [Widget File reference](/mini-apps/widgets/widget-file#invalid-files) explains what makes a file invalid.

## Name and describe each widget

Each gallery tile shows the widget's `name`, its `description`, the looks it comes in, and a preview:

![Gallery tile for Lumen points: the description Your loyalty points, refreshed from our server., the sizes Icon · Small, an Add button, and a small preview reading Lumen points, 1240 PTS, 160 to a free coffee](/assets/images/mini-apps/widgets/gallery-widget-tile.webp)

- **`name`** appears in the gallery, on the sheet that asks the user to add the widget, and in the widget's ⋯ menu.
- **`description`** appears only in the gallery, never on that sheet. Say what the widget shows and where the data comes from.
- Nimiq Pay cuts longer text, with these caps: Mini App name 24, widget name 32, description 120 characters.

## Pick the default size

The first look your `sizes` give is the default: `2x2` is the small card, `4x1` the medium card and `4x2` the large card. A widget is added in that look, and the gallery previews it in that look. The user can switch to any other look from the widget's ⋯ menu. The icon is always offered, and you never list it.

The Lumen Coffee order widget lists `["4x1", "2x2", "4x2"]`, because the medium card (`4x1`) shows the countdown and the progress bar. The gallery lists the looks in a fixed order and previews the first look your list gives:

![Gallery tile for Order status, already added: an On Home label in place of Add, the sizes Small · Medium · Large, and a medium preview reading Order A-42, Preparing your latte, Oat latte · Cinnamon bun, Ready in 4 min, with a progress bar](/assets/images/mini-apps/widgets/gallery-on-home.webp)

Put first the shape of the look that shows what you want to show off. [Content and States](/mini-apps/widgets/content-and-states#what-each-size-shows) lists what each look shows.

## Show the widget in use with a demo

A resting state often says little: "No order in progress". A `demo` shows the widget in use, and the gallery previews it instead of the resting state. The preview above is this demo:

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
      "sizes": ["4x1", "2x2", "4x2"],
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
      }
    }
  ]
}
```

- A demo takes the same fields as `content`. Its countdown is written as `in`, a number of seconds, and holds still in the gallery.
- A demo is only a picture. It never shows on Home: a widget the user adds starts on its resting state.
- An invalid demo makes the whole file invalid.

[Content and States](/mini-apps/widgets/content-and-states#demo-content) has the full rules.

## Show your Mini App's name

Every widget's header shows your Mini App's icon and a name. Nimiq Pay picks the name in this order:

1. Your listing's name, when the widget's folder is the URL in your listing.
2. The top-level `name` in your widget file.
3. Your site's host and folder, such as `your-app.com/coffee`.

Your site's address stays visible in each widget's ⋯ menu and in the gallery.

The first widget the user adds from your folder brings its `name` with it. When your Mini App calls `add`, the sheet that asks the user says "Appears as {name} on Home". After that, **a new name waits for the user's approval.** Your widgets keep the name the user approved until they tap **Use the new name**, followed by the name, in a widget's ⋯ menu, or until your Mini App calls `add` for a widget that is on Home, which asks them. Dropping `name`, or setting it to your address, applies at once, since that only shows your address.

The top-level `name` is not translated.

## Translate your widgets

Add `translations` to a widget, keyed by two-letter language code. Each entry can repeat `name`, `description`, `content` and `demo`:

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
      "sizes": ["4x1", "2x2", "4x2"],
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
          "description": "Begleitet deine Bestellung von der Theke bis zur Abholung.",
          "content": {
            "label": "Deine Bestellung",
            "value": { "text": "Keine offene Bestellung" },
            "info": "Vorbestellen statt anstehen",
            "path": "./"
          },
          "demo": {
            "label": "Bestellung A-42",
            "value": { "text": "Dein Latte entsteht" },
            "info": "Hafer-Latte · Zimtschnecke",
            "progress": 0.45,
            "countdown": { "label": "Fertig in", "in": 270 }
          }
        }
      }
    }
  ]
}
```

The gallery takes each widget's name, description and demo from the entry for the language set in Nimiq Pay. With German, these tiles show the `de` texts from the file:

![Two gallery tiles with German texts from the widget file: Bestellstatus, Begleitet deine Bestellung von der Theke bis zur Abholung., with a medium preview reading Bestellung A-42, Dein Latte entsteht, Hafer-Latte · Zimtschnecke, Fertig in 4 Min.; and Lumen-Punkte, Deine Treuepunkte, von unserem Server aktualisiert., with a small preview reading Lumen-Punkte, 1240 PTS](/assets/images/mini-apps/widgets/german-gallery.webp)

- Nimiq Pay picks the entry for the language set in Nimiq Pay, and falls back to the top-level fields for a language without one. Nimiq Pay's languages today are `en`, `de`, `es`, `fr` and `pt`.
- Keys are two lower-case letters. Nimiq Pay ignores other keys, such as `pt-BR`.
- A translated `content` or `demo` replaces the top-level one whole. Repeat every field you need, `path` and `background` included.
- **States you send are not translated.** Send them in the user's language, which your Mini App reads from `window.nimiqPay.language` ([Localization](/mini-apps/features/localization)).
- **Refresh requests carry the language** as `lang` in the query, so your endpoint can answer in it.

To check your work, open the gallery from the **Widgets** button on the Mini Apps screen and look at each tile: its name, description, looks and preview. Nimiq Pay keeps the widget file it read, so restart it after each edit ([See your changes](/mini-apps/widgets/testing#see-your-changes)). If your Mini App is in a folder and its file was missing when you last opened it, also open it after the restart and tap its **Add to Home** button: that call searches for the file again, and the gallery lists a Mini App in a folder only once a search has found its file ([Your Mini App is missing from the gallery](/mini-apps/widgets/testing#your-mini-app-is-missing-from-the-gallery)).
