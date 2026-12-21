---
title: Present and Translate Your Widgets
description: Help people find, preview and read your widgets in their language
icon: i-tabler:layout-grid-add
navigation:
  title: Widgets Sheet and Translations
  order: 6
---

# Present and Translate Your Widgets

Besides your own **Add to My Apps** button, people add and resize your widgets in the Widgets sheet in Nimiq Pay. This guide shows where people find your widgets, how the sheet shows them, how to show them at their best before anyone adds them, and how to translate them.

## How people find your widgets

Your Mini App's widgets are in its tile in My Apps. The user presses and holds the tile, and a card opens next to it with **Share**, **Widgets** and **Remove**. **Widgets** opens the Widgets sheet:

![The held Lumen Coffee icon in My Apps, between a Lumen Coffee widget and the Add app tile, with a card below it: Lumen Coffee and an info button, then Share, Widgets and Remove](/assets/images/mini-apps/widgets/hold-card.webp)

- **Widgets appears only when** Nimiq Pay has read a widget file with at least one widget it can show for your Mini App.
- **Nimiq Pay reads the file when the user holds your Mini App,** if it doesn't know yet whether your Mini App has widgets. It searches from the URL My Apps holds your Mini App by, as [Where to put the file](/mini-apps/widgets/widget-file#where-to-put-the-file) describes. For a listed Mini App that is the URL in your listing: for `https://your-app.com/coffee`, serve the file at `https://your-app.com/coffee/nimiq-pay-widgets.json` ([Listed Mini Apps](/mini-apps/widgets/widget-file#listed-mini-apps)).
- **A Mini App with an invalid widget file** has no **Widgets** entry. The [Widget File reference](/mini-apps/widgets/widget-file#invalid-files) explains what makes a file invalid.
- **A Mini App must be in My Apps** for the user to hold it. Your Mini App's `add` call keeps it there ([Methods](/mini-apps/widgets/javascript-api#methods)).

## The Widgets sheet

The sheet is titled with your Mini App's name followed by "widgets", and a line under the title says what a tap does. Each widget in your file has a heading with its `name` and `description`, followed by a live preview of every shape you list, at almost its real size, from the narrowest shape to the widest. Under each preview is its shape, such as "2 × 1". Widgets come in the order of your file, and **Icon** comes last.

![The Widgets sheet titled Lumen Coffee widgets, with a heading per widget and a preview per shape: Order status at 2 × 2, 4 × 1 (marked On your page) and 4 × 3; Lumen points, marked On your page next to its name, at 2 × 1 and 2 × 2; Today's specials, with an Add button next to its name, at 4 × 3; and the Icon entry at the end](/assets/images/mini-apps/widgets/widgets-sheet-entries.webp)

- **On your Mini App's icon,** the user taps a preview, and the icon becomes that widget in that shape, in place.
- **On a tile that shows a widget,** a tap on another shape of that widget resizes it in place. A tile can't switch to another widget.
- **Icon** is listed when the held tile is your Mini App's own tile. Picking it removes the widget and leaves your Mini App's icon. The widget leaves My Apps once the Undo toast is gone.
- **"On your page"** marks the held tile's current shape, which is also outlined. A widget that is on another tile has "On your page" next to its name, and its previews can't be picked.
- A shape that has no room on the page is dimmed, shown with "No room on this page", and tapping it says "No room for {w} × {h} on this page" above the sheet.
- **Add** stands next to the name of each widget that isn't in My Apps yet. It gives that widget a tile of its own, in its default shape: after the last tile on the last page, in the first gap on that page where it fits, or else on a new page. When the held tile shows a widget, a tap on another widget's preview adds that widget too, in the shape the user tapped.
- Picking a preview or tapping **Add** is the user's consent, except for a widget with the `addresses` permission, which asks first ([Ask for the user's addresses](/mini-apps/widgets/per-user-widgets#ask-for-the-users-addresses)).
- When a limit is reached, the sheet hides **Add** and says why in one line under the widgets: "My Apps holds at most 10 widgets" or "A Mini App can have at most 6 widgets in My Apps" ([Limits](/mini-apps/widgets/limits#widgets-in-my-apps)).

## Name and describe each widget

- **`name`** appears in the Widgets sheet, on the sheet that asks the user to add the widget, and in the widget's menu.
- **`description`** appears only in the Widgets sheet, never on that sheet. Say what the widget shows and where the data comes from.
- Nimiq Pay cuts longer text, with these caps: Mini App name 24, widget name 32, description 120 characters.

## Pick the default widget and the default shape

- **The default widget** is the first widget in `widgets`. It is the one your Mini App's icon turns into when the user drags its corner.
- **The default shape** is the first shape in a widget's `sizes`. A widget your Mini App adds takes it, and so does one the user adds with **Add** in the Widgets sheet. When your default widget turns your Mini App's icon into a card, it takes it too, or else the largest shape it lists that fits the page. When the user drags the icon's corner, the widget takes the shape the user drags to.
- The Widgets sheet lists every shape you list, so list only the shapes you designed for.

The Lumen Coffee order widget lists `["4x1", "2x2", "4x3"]`, because a `4x1` card shows the countdown and the progress bar, and it comes first in the file. Put first the widget, and the shape, that show what you want to show off. [What each shape shows](/mini-apps/widgets/content-and-states#what-each-shape-shows) lists what every shape draws.

## Show the widget in use with a demo

A resting state often says little: "No order in progress". A `demo` shows the widget in use, and the Widgets sheet previews it instead of the resting state. The previews above are this demo:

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
        "countdown": { "label": "Ready in", "in": 270 },
        "rows": [
          { "label": "Items", "value": { "text": "Oat latte, cinnamon bun" } },
          { "label": "Total", "value": { "text": "185 NIM" } },
          { "label": "Pickup code", "value": { "text": "A-42" } }
        ]
      }
    }
  ]
}
```

- A demo takes the same fields as `content`. Its countdown is written as `in`, a number of seconds, and holds still in the previews.
- A demo is only a picture: the Widgets sheet shows it, and so does your Mini App's icon while the user drags its corner. A widget the user adds starts on its resting state.
- The Widgets sheet shows the demo in every shape you list, so check that each shape shows what you want to show off.
- An invalid demo makes the whole file invalid.

[Content and States](/mini-apps/widgets/content-and-states#demo-content) has the full rules.

## Show your Mini App's name

Every widget's header shows your Mini App's icon and, except on `3x1` and `4x1`, a name. Nimiq Pay picks the name in this order:

1. Your listing's name, when the widget's folder is the URL in your listing.
2. The top-level `name` in your widget file.
3. Your site's host and folder, such as `your-app.com/coffee`.

Your site's address stays visible in each widget's menu: the ⓘ on the card that opens when the user presses and holds the widget.

The first widget the user adds from your folder brings its `name` with it. When your Mini App calls `add`, the sheet that asks the user says "Appears as {name} in My Apps". After that, **a new name waits for the user's approval.** Your widgets keep the name the user approved until they tap **Use the new name: {name}** on the card that opens when they press and hold your Mini App, or until your Mini App calls `add` for a widget that is in My Apps, which asks them. Dropping `name`, or setting it to your address, applies at once, since that only shows your address.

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
        "countdown": { "label": "Ready in", "in": 270 },
        "rows": [
          { "label": "Items", "value": { "text": "Oat latte, cinnamon bun" } },
          { "label": "Total", "value": { "text": "185 NIM" } },
          { "label": "Pickup code", "value": { "text": "A-42" } }
        ]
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
            "countdown": { "label": "Fertig in", "in": 270 },
            "rows": [
              { "label": "Artikel", "value": { "text": "Hafer-Latte, Zimtschnecke" } },
              { "label": "Summe", "value": { "text": "185 NIM" } },
              { "label": "Abholcode", "value": { "text": "A-42" } }
            ]
          }
        }
      }
    }
  ]
}
```

The Widgets sheet takes each widget's name, description and demo from the entry for the language set in Nimiq Pay. With German, the name, description and demo of each widget come from the `de` texts in the file:

![The top of the Widgets sheet with the file's German texts: the heading Bestellstatus with the description Begleitet deine Bestellung von der Theke bis zur Abholung. and an Add button, then the 2 × 2 preview reading Bestellung A-42, Dein Latte entsteht, and the 4 × 1 preview reading Bestellung A-42, Dein Latte entsteht, Hafer-Latte · Zimtschnecke, Fertig in 4 Min.](/assets/images/mini-apps/widgets/widgets-sheet-translated.webp)

- Nimiq Pay picks the entry for the language set in Nimiq Pay, and takes each field that entry lacks from the top level. A language without an entry gets the top-level fields. Nimiq Pay's languages today are `en`, `de`, `es`, `fr` and `pt`.
- Keys are two lower-case letters. Nimiq Pay ignores other keys, such as `pt-BR`.
- A translated `content` or `demo` replaces the top-level one whole. Repeat every field you need, `path` and `background` included.
- **States you send are not translated.** Send them in the user's language, which your Mini App reads from `window.nimiqPay.language` ([Localization](/mini-apps/features/localization)).
- **Refresh requests carry the language** as `lang` in the query, so your endpoint can answer in it.

To check your work, press and hold your Mini App in My Apps, tap **Widgets** and look at each widget: its name, its description and the preview of each shape. Nimiq Pay keeps the widget file it read. After an edit, pull down on Home when one of that folder's widgets is in My Apps, which reads the file again once the last read is a minute old, and restart Nimiq Pay otherwise ([See your changes](/mini-apps/widgets/testing#see-your-changes)). If **Widgets** is missing from the card, see [The card has no Widgets entry](/mini-apps/widgets/testing#the-card-has-no-widgets-entry).
