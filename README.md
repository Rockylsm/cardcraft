# CardCraft

**[Try CardCraft online](https://rockylsm.github.io/cardcraft/)**

Create personalised greeting cards with custom photos, editable text, festive stickers and live preview.

## Preview

<img src="docs/images/editor-preview.png" alt="CardCraft v0.7 editor with the Style panel and New Year card on the canvas" width="100%" />

[View the v0.6 editor screenshot](docs/images/editor-preview.png).

### Example card

<img src="docs/images/christmas-card.png" alt="Christmas greeting card created with CardCraft" width="320" />

A free, open-source greeting card maker that runs entirely in your browser. Turn a favourite photo or a finished template into a personal card with handwritten-style messages, signatures and festive stickers.

No account. No image uploads to a server. Just create, personalise and download.

## Features

- **Direct photo editing:** drag the background photo, zoom around the pointer with the mouse wheel or scale it with a corner handle.
- **Photo recovery:** reset framing, replace the photo or remove it independently of the rest of the card.
- **Personal messages:** add text blocks and optional recipient and sender names. Choose a typeface, ink colour and contrast effect.
- **Styles and stickers:** choose from botanical Classic, evergreen Christmas, gold Art Deco New Year and geometric Minimal. Customise the paper colour and add festive stickers.
- **High-resolution PNG:** download the card with a 3,000-pixel long edge.
- **Local drafts and edit history:** pick up where you left off in the same browser and undo or redo changes within the current session.

## How to use

1. Open **Photo** and choose **Add photo** to use a JPG, PNG or WebP up to 20 MB. Adding a photo to a card without one sets the canvas to the image ratio within the supported range. Choose a preset under **Size** to change the shape, or select **Match photo ratio** to return to the photo's shape.
2. Click the photo or the **Photo** tool to select it. Drag the photo to move it, scroll over the canvas to zoom towards the pointer, or drag any of the four corners to scale it proportionally. On a touchscreen, use the photo and its corner handles directly.
3. Use **Text** to edit the message or add more text blocks. Enter names in **To** and **From** to print the names themselves. Use **Show on card** to hide either name while keeping its text and position.
4. Open **Style** to preview and apply a card design. With no photo on the card, turn off **Show artwork** to use plain paper. A photo takes over the background when added. Open **Stickers** to decorate the card. Clicking text or a sticker opens its settings. If elements overlap, the topmost element receives the drag. Use the layer selector to reach covered elements. With the canvas focused, use the arrow keys for fine adjustments and hold Shift to move farther.
5. Use **Undo** and **Redo** in the top bar, or press **Ctrl/⌘+Z** and **Ctrl/⌘+Shift+Z**. A continuous drag or wheel gesture is one edit. Use **New card** to start over and **Undo** to recover the previous card during the same session.
6. Select **Download** to save the card as a PNG. The image uses the canvas pixels, while the editing outlines and handles are displayed separately.

## Photo sizing and cropping

| Fit mode | Behaviour |
| --- | --- |
| **Whole image** | Fits the entire photo inside the canvas at its default position and scale. Paper-coloured margins may appear. |
| **Fill** | Covers the canvas while preserving the photo's proportions. Dragging and zooming stop at the boundaries that keep the canvas covered. |

- **Reset photo** centres the photo at its default scale in Whole image mode. Your canvas size, text and stickers stay in place.
- **Replace photo** swaps in a new image and starts it at the default framing. The card keeps its aspect ratio, text and stickers.
- **Remove photo** reveals the paper background and any enabled artwork. Undo restores the removed image and its previous framing.

The source photo is kept at its original quality. The PNG uses the chosen card shape with a 3,000-pixel long edge.

## Privacy

Images and card content are processed locally in the browser. CardCraft does not send your photos or messages to a server and requires no account or API key.

The current draft is saved using browser storage (IndexedDB with a localStorage fallback), when available. Drafts are specific to the browser and website origin; they do not sync between devices. Clearing browser data may remove your draft. System fonts may also look different on different devices.

## Getting started (for developers)

**Requirements:** Node.js 22.13 or later in the Node.js 22 release line, and npm.

Clone the repository and run the following commands from the project root:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173/`).

To run the tests, build the production application and preview the build:

```sh
npm test
npm run build
npm run preview
```

The production build is written to `dist/`. CardCraft is a static web application and does not require a backend.

## Tech stack

- React 19 and TypeScript
- Vite
- HTML5 Canvas and SVG
- CSS
- IndexedDB and localStorage
- Node.js built-in test runner

Download exports the same canvas used for the editor preview. Selection outlines and resize handles are rendered separately.

## Project structure

```text
src/
  main.tsx         Editor state, draft and export
  card-canvas.tsx  Canvas interactions and selection outlines
  inspector.tsx    Tool properties
  history.ts       Grouped undo and redo
  model.ts         Card model, geometry and draft migration
  photo.ts         Photo pan and zoom geometry
  render.ts        Canvas rendering
  artwork.ts       Built-in card artwork
  stickers.ts      SVG sticker artwork
  storage.ts       Local draft persistence
  style.css        Interface styling
tests/
  model.test.ts    Model, geometry and asset tests
  editor.test.ts   Photo interaction and undo tests
```

## Contributors

- **Rocky Li** — Software architecture, application development and CI/CD.
- **Yunian** — Frontend development, product design and user experience.

Designed and built together with love, creativity, and a little bit of code.

## License

MIT — see [LICENSE](LICENSE) for details.

The included sticker artwork is covered by the same license. Please ensure you have permission to use any photos or artwork you add to your cards.

Copyright © 2026 Rocky Li.
