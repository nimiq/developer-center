---
title: Create a Diagram
description: How to plan, draw, review and export a diagram for a Developer Center page, using the diagram kit and an AI tool.
navigation: false
layout: docs
---

# Create a Diagram

Developer Center diagrams are drawn as SVG from the pieces of a diagram kit, with the help of an AI tool, and published as PNG images. The five diagrams in the Bridge module were made this way. Use them as models, for example the ones in [lock and mint](/bridge/how-it-works/lock-and-mint) and [burn and release](/bridge/how-it-works/burn-and-release).

## Before you start

- **Get the link to the diagram kit** from the Developer Center handover page. The kit is a set of SVG files with nodes, paths, flow arrows, caps, labels, tables and backgrounds. It is not in this repository.
- **Install the [Mulish font](https://fonts.google.com/specimen/Mulish)** on your computer. Without it, the export uses another font and gives no warning.
- **Install Google Chrome**, which exports the SVG as PNG.

## 1. Decide if the page needs a diagram

Add a diagram when it shows something the text cannot show as clearly, such as how several parts connect or in which order things happen. Leave it out if it only repeats the text or another diagram.

## 2. Write a brief

Write the brief before you draw, and check it against the page and its sources. The brief says:

- the page and the place where the diagram goes
- the one thing the diagram has to show
- the parts, the arrows between them and their exact labels
- what to leave out
- the alt text, in one short line

For example, this is a brief for the diagram in [lock and mint](/bridge/how-it-works/lock-and-mint):

```md
Page: Lock and mint, before step 1
Shows: the user waits for a macro block header that the relayer submits anyway
Parts: three lanes (Nimiq, Relayer, EVM network) and four numbered steps
Labels: Lock NIM, Wait for the next macro block, header covering the lock, Mint NIM
Leave out: timing, function arguments, contract names
Alt text: Lock and mint in four steps, with the header feed running throughout
```

Use the same terms as the page. Prefer the role of a part ("bridge contract") to its name in the code, so that a rename does not make the diagram outdated.

## 3. Draw it with an AI tool

Add the link to the kit to the conversation. If the tool cannot open the link, attach the SVG files. Then paste the brief with these instructions:

```md
Draw this diagram as one SVG file for the Nimiq Developer Center.

- Use only pieces from the attached kit. Do not invent shapes, colors or icons.
- Use the Mulish font.
- Put it on a white background with rounded corners.
- Keep it minimal: short titles, few labels, no subtitles inside boxes and no title in the image.
- Add a small legend only if a shape or a line style carries a meaning.
- Use exactly the labels from the brief.

Brief:
```

Give a piece the same meaning everywhere in a diagram. The Bridge diagrams use them like this:

| Piece | Meaning |
| --- | --- |
| Color block | A transaction |
| Blue outlined node | A contract |
| Dashed node or line | A wait, or work that happens off-chain |
| Background panel | A network, with its name as the headline |
| Label on an arrow | What moves between two parts |

## 4. Review it

Work on one diagram at a time, and finish it before you start the next. Check that:

- it shows the one thing from the brief, and someone who has not read the page can see it
- every label and arrow matches the page
- every piece comes from the kit
- nothing is left that the page already explains

If the diagram looks busy, remove parts before you change the layout.

## 5. Export it as PNG

Save the SVG as `diagram.svg`. Export it at double size, so that it stays sharp on high-resolution screens. On macOS, run this in the folder with the file, and replace `1000,480` with the width and height of your SVG:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless \
  --screenshot=diagram.png \
  --window-size=1000,480 \
  --force-device-scale-factor=2 \
  --default-background-color=00000000 \
  --hide-scrollbars \
  diagram.svg
```

Open `diagram.png` and check that the text is in Mulish and that nothing is cut off.

## 6. Add it to the page

1. Name the file after its module and subject, for example `bridge-lock-and-mint.png`, and move it to `public/assets/images/<module>/`.
2. Add it to the page with its alt text:

```md
![Lock and mint in four steps, with the header feed running throughout](/assets/images/bridge/bridge-lock-and-mint.png)
```

3. Run `pnpm dev` and check the page in light and dark mode, and on a narrow screen.
4. Store the SVG file with the kit, not in this repository, so that the next person can edit the diagram.
