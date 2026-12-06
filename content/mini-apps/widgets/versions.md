---
title: Support Older and Newer Nimiq Pay Versions
description: Keep widgets working on older and newer Nimiq Pay versions
icon: i-tabler:versions
navigation:
  title: Versions
  order: 8
---

# Support Older and Newer Nimiq Pay Versions

A phone may still run an older Nimiq Pay after a newer one ships, and that older Nimiq Pay keeps reading your widget file and your states. This guide shows how to keep your widgets working on both.

## Check that widgets exist

Versions of Nimiq Pay without widgets have no `window.nimiqPay.widgets`. Check for it before you offer **Add to My Apps**:

```js
const widgets = window.nimiqPay?.widgets
if (widgets) {
  // Show your Add to My Apps button
}
```

Having the object doesn't mean your widgets can be added. Widgets may be off (`WIDGETS_DISABLED`), and Nimiq may have blocked your site's widgets (`WIDGETS_BLOCKED`), so handle a rejected `add` as the [Quickstart](/mini-apps/widgets/quickstart#add-an-add-to-my-apps-button) does.

## Know which format Nimiq Pay reads

Every widget file follows a format, named by its `"v"`. Today there is one format, `1`.

- **Requests say which format they read.** Nimiq Pay asks for the widget file and every refresh URL with `nimiqPayWidgets=1` in the query, replacing any value your URL had. It is a query parameter, not a header, so it doesn't make the browser send a preflight. Treat a request without it as format `1`.
- **States you send carry no request,** so read `window.nimiqPay.widgets.version` instead. It is the format this Nimiq Pay reads, the number `1` today.

## Add features without breaking older versions

A later Nimiq Pay may add values to format 1, such as a new shape, tone, chart kind or field. Your file stays `"v": 1`, and an older Nimiq Pay shows what it knows:

- it drops a shape it doesn't know, so its default shape is the first shape it knows;
- it shows a tone it doesn't know as `neutral`;
- it draws no chart or background for a kind it doesn't know;
- it ignores fields and permissions it doesn't know.

An older Nimiq Pay still refuses some values: a value, countdown or trigger of a kind it doesn't know, a transaction `status` it doesn't know, or a known field of the wrong type. [Content and States](/mini-apps/widgets/content-and-states#values-a-later-nimiq-pay-may-add) lists what is dropped and what is refused.

**Keep at least one shape every version knows** in each widget. An older Nimiq Pay leaves out a widget with no shape it knows: it can't be added there, and a copy already in My Apps stays as that Nimiq Pay last read it.

## Ship a change that older versions would misread

Format 1 is the only format today. If a later Nimiq Pay brings a format 2 with a change that format-1 versions would misread, serve it only to the versions that read it:

- **Widget files and refresh answers:** read `nimiqPayWidgets` from the query. Answer with the new format only when it is that version or higher, and in the version the request names otherwise. A static host serves the same file to every request, so this needs a server.
- **States you send:** check `window.nimiqPay.widgets.version` before you send a state in the new format.

```js
// On your server: the format the requesting Nimiq Pay reads
const format = Number(new URL(request.url).searchParams.get('nimiqPayWidgets') ?? '1')
```

A Nimiq Pay that reads format 1 refuses a widget file whose `"v"` is anything else.

To check which format a phone reads, show `window.nimiqPay.widgets.version` on your page, and look at the `nimiqPayWidgets` value in your server's request log.
