---
title: Add a Background Image or Chart
description: Give a widget a background image or a faint chart
icon: i-tabler:photo
navigation:
  title: Images and Backgrounds
  order: 5
---

# Add a Background Image or Chart

A widget card can have a background behind its text: an image from your site, or a faint chart. This guide shows how to add one, how to change it, and what to check when it doesn't show.

## Choose a background

A content's `background` takes one of three forms, in the widget file, in a state or in a demo:

- `{ "image": "<key>" }`: an image you declare in the widget file under that key.
- `{ "image": { "url", "sha256" } }`: the image itself, in a state only.
- `{ "chart": { "kind", "points" } }`: a chart drawn faintly in the text color: bars for `"bars"`, and for `"line"` the area under the line, filled.

Nimiq Pay draws an image under a white layer of 85% opacity, so the text stays readable, and fades the top of the card, behind the header, further to white. A light image barely shows; a dark one shows more:

![4x3 Lumen Coffee widget, Today's specials, over a light background image that barely shows: the icon and name with With a pastry until 11:00 on the right, Pumpkin spice latte, and the rows Flat white 68 NIM, Cardamom bun 45 NIM, Cold brew 72 NIM](/assets/images/mini-apps/widgets/card-bg-light.webp)

![The same Today's specials widget over a dark background image, which shows as a gray tint behind the text](/assets/images/mini-apps/widgets/card-bg-dark.webp)

A chart background suits a number with a history behind it, here on another Lumen Coffee widget, `cups`:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('cups', {
  content: {
    label: 'Cups this week',
    value: { text: '1,867 cups' },
    info: 'Saturday was the busiest day',
    background: { chart: { kind: 'bars', points: [182, 214, 196, 240, 305, 388, 342] } },
    path: './',
  },
})
```

![4x2 Lumen Coffee widget: the icon and name with Saturday was the busiest day on the right, Cups this week, 1,867 cups, over seven faint gray bars rising toward the right](/assets/images/mini-apps/widgets/card-bg-chart.webp)

Before you design an image, know how it will be cut:

- **The image covers the whole card.** Nimiq Pay scales it to fill the card, centers it, and cuts off what doesn't fit, as CSS `object-fit: cover` does. Keep what matters in the middle.
- **Cards have no fixed shape.** A card has the shape the user picked, on a grid whose cells are a little taller than they are wide: a `4x1` card is about three and a half times as wide as it is tall, a `2x2` one a little taller than it is wide, and a `2x4` one about two and a half times as tall as it is wide. These ratios are approximate and vary with the phone: a column is a quarter of the screen's width, and a page has between 4 and 8 rows of about 100 dp. Design for every shape you list.
- **Screen readers skip the background.** It must not carry anything the text doesn't say.

## Declare an image in the widget file

List a widget's images under `images`, each under a key, and name the key in `background`:

<!-- example: file -->
```json
{
  "v": 1,
  "name": "Lumen Coffee",
  "widgets": [
    {
      "id": "menu",
      "name": "Today's specials",
      "description": "What's on the counter today, with prices in NIM.",
      "sizes": ["4x3"],
      "images": {
        "warm": { "url": "./images/specials-warm.webp", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
        "light": { "url": "./images/specials-light.webp", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
        "dark": { "url": "./images/specials-dark.webp", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" }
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

- **Keys** follow the widget id rules ([Widget fields](/mini-apps/widgets/widget-file#widget-fields)). A key that breaks them makes the whole file invalid.
- **`sha256`** is the SHA-256 of the image file, in hex. The example repeats one placeholder hash; use each image's own. Compute it with:

  ```bash
  shasum -a 256 images/specials-warm.webp
  ```

- **`url`** is relative to the widget file's folder, or an absolute URL. The image must be on your Mini App's origin, with the same scheme, host and port, must not redirect, and needs `Access-Control-Allow-Origin` on its answer, like the widget file.
- **Format and size:** a PNG, JPEG or WebP file of at most 1 MB and 1024 × 1024 pixels. Nimiq Pay checks the format from the file's bytes, so SVG and GIF don't work.
- The file can declare at most 8 images per widget.

A state you send can then switch to another declared image by its key, for example `background: { image: 'dark' }`.

## Send an image in a state

A state you send, a refresh answer and their `next` states can carry the image itself instead of a key, for example one made for this user or this order:

<!-- example: state -->
```js
await window.nimiqPay.widgets.update('menu', {
  content: {
    label: 'Today’s specials',
    value: { text: 'Pumpkin spice latte' },
    info: 'With a pastry until 11:00',
    background: {
      image: { url: './images/specials-autumn.webp', sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
    },
    path: './menu',
  },
})
```

- You can send at most 4 different images in a state and its later states. Nimiq Pay tells them apart by their hash, and the images you declared in the file don't count.
- The widget file takes keys only: an image object there makes the file invalid.
- For an image that only one user may see, add `sendToken: true`. See [Show a private image](/mini-apps/widgets/per-user-widgets#show-a-private-image).

## Change an image

- **Nobody approves images.** A new image in your widget file reaches widgets in My Apps when Nimiq Pay re-reads the file ([When Nimiq Pay reads the file](/mini-apps/widgets/widget-file#when-nimiq-pay-reads-the-file)), without your Mini App being opened. An image in a state is downloaded when the state arrives, or once the user has left your Mini App if it is open then.
- **A new image needs a new hash.** Nimiq Pay knows an image by its hash on your site: a new URL with the same hash isn't downloaded again while a widget uses it.
- **Upload the image before the file or state that names it.** A download that fails, for example because the hash doesn't match yet, is tried again only later.
- **The card keeps its old image until the new one is ready.** Nimiq Pay doesn't download images while a Mini App is open, so the images of the states you send arrive once the user has left your Mini App.

## When an image doesn't show

A card whose image can't be shown gets no marker or message. While the image's download fails, the card keeps the image it showed before, or stays plain if it had none. An image that downloaded but that the card then can't draw leaves the card plain. Check these causes:

- the image's bytes don't match its `sha256`;
- it is not a PNG, JPEG or WebP file of at most 1 MB and 1024 × 1024 pixels;
- its answer lacks `Access-Control-Allow-Origin`, or redirects;
- its answer has a status other than `200`, such as a `404` before you upload it, or doesn't arrive in time ([Limits](/mini-apps/widgets/limits#times-and-timeouts));
- for an image with `sendToken`, the widget has no token yet, or its refreshes are paused or waiting for `Retry-After` ([Show a private image](/mini-apps/widgets/per-user-widgets#show-a-private-image));
- your site has used up its image downloads for now ([Limits](/mini-apps/widgets/limits#images));
- the device can't draw the image;
- the key in `background` isn't declared in the widget's `images`. The card is then plain at once.

Check the answer and the hash with:

```bash
curl -I -H 'Origin: https://example.com' https://your-app.com/images/specials-warm.webp
curl -s https://your-app.com/images/specials-warm.webp | shasum -a 256
```

Nimiq Pay tries a failed download again later, waiting longer after each failure. If your server answers with `Retry-After`, Nimiq Pay waits at least that long, counted up to a day, provided the answer also sends `Access-Control-Expose-Headers: Retry-After` so it can read the header. [Limits](/mini-apps/widgets/limits#images) has the numbers.

## How Nimiq Pay stores images

- Nimiq Pay checks each image against its hash and keeps it on the device while a widget uses it. It draws the card from that copy and never loads the image from your site to draw it.
- Image requests carry no cookies and never the user's addresses. They carry the widget's token only for an image marked `sendToken`.
- The Widgets sheet downloads the images its previews show without storing them. A widget the user adds from the sheet keeps the preview's copy.
- When no widget uses an image any more, Nimiq Pay deletes it.
