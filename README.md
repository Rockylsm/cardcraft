# CardCraft
**[Try CardCraft online](https://rockylsm.github.io/cardcraft/)**

Preview

Card Editor

Create personalised greeting cards with custom photos, editable text, festive stickers and live preview.

<img src="docs/images/editor-preview.png" alt="CardCraft editor interface" width="100%" />

Example Card

A Christmas greeting card created with CardCraft.

<img src="docs/images/christmas-card.png" alt="Christmas greeting card created with CardCraft" width="320" />


A free, open-source greeting card maker that runs entirely in your browser. Turn a favourite photo or a finished template into a personal card with handwritten-style messages, signatures and festive stickers.

No account. No image uploads to a server. Just create, personalise and download.

## Features

- **Four card styles:** Classic, Christmas, New Year and Minimal.
- **Custom backgrounds:** use your own JPG, PNG or WebP image (up to 20 MB), or choose a plain paper colour.
- **Flexible layouts:** select a card aspect ratio and adjust photo fit, zoom and position.
- **Personal messages:** add multiple text blocks and optional recipient and sender names, without automatic To or From labels on the card.
- **Readable text:** choose handwritten, serif or sans-serif fonts, ink colours and contrast effects.
- **Festive stickers:** Christmas tree, gift, firecrackers, reindeer, Santa, snowflake, star, snowman, lantern and heart.
- **Direct manipulation:** drag, resize, rotate, bring to front or delete selected elements.
- **High-resolution export:** download a single PNG with a 3,000-pixel long edge.
- **Local drafts:** reuse your layout without creating an account.

## How to use

1. **Choose a style.** Under **Card style**, select an overall style. Changing styles updates the paper colour and text styling without replacing your photo or moving your elements.
2. **Add a background.** Under **Background**, upload a photo or finished template, or choose a paper colour. Uploading a photo automatically sets the card's aspect ratio to match the image (within the supported range). To use a different shape, select **Card shape** after uploading and adjust the photo fit as described below.
3. **Personalise the card.** Enter names under **To & From**. Only the entered text appears on the card. Uncheck **Show on card** to hide either name while keeping its text and position.
4. **Write a message.** Select the existing message on the card and edit the **Message** field. Click **+ Text** to add more text blocks. Choose a typeface, ink colour, size, angle and readability effect. **Auto (outline on photos)** adds a contrasting outline over photos; you can also select an outline, shadow, text background or plain text.
5. **Decorate and arrange.** Click a sticker to add it, then drag it to the desired position. Select any visible element directly on the card or through **Select element** to adjust its size and angle, bring it to the front or delete it. With the canvas focused, use the arrow keys for fine adjustments and hold Shift to move farther.
6. **Download your card.** Click **Download card PNG** to save the finished image. Selection outlines are not included in the exported card.

To make another card with the same layout, simply change the names and message, then download again. **New card** replaces the current draft after confirmation, so download anything you want to keep first.

## Photo sizing and cropping

Uploading a photo automatically changes the card's aspect ratio and exported dimensions. To keep a consistent shape, such as 3:2 (3000 × 2000 pixels), follow these steps **after uploading**:

1. Choose your preferred ratio under **Card shape**.
2. Expand **Background → Adjust image**.
3. Set **Fit** to **Fill (crop)** if you want the photo to cover the entire card.
4. Adjust **Zoom**, **Horizontal position** and **Vertical position** to keep important subjects in view.

| Fit mode | Behaviour |
| --- | --- |
| **Whole image** | Shows the complete photo at the default zoom and position. Paper-coloured margins may appear if the photo and card have different aspect ratios. |
| **Fill (crop)** | Fills the canvas at the default zoom and position without stretching the photo. Some edges may be cropped. |

The Fit setting changes how the photo is displayed inside the card, not the card's aspect ratio. Zooming out or moving the image too far can reveal the paper background, even in Fill mode.

**Fit original image** restores the original image ratio (within the supported range), Whole image mode, 100% zoom and centred position. Uploading a new photo also resets these settings.

The source photo is not overwritten or intentionally recompressed. The exported PNG matches the selected canvas shape and has a 3,000-pixel long edge. Exporting cannot restore detail missing from a low-resolution source image.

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

The editor preview and PNG export share the same Canvas rendering logic, keeping the design consistent between editing and export.

## Project structure

```text
src/
  main.tsx       React editor and interactions
  model.ts       Card model, geometry and draft migration
  render.ts      Canvas rendering and PNG export
  stickers.ts    SVG sticker artwork
  storage.ts     Local draft persistence
  style.css      Interface styling
tests/
  model.test.ts  Model, geometry and asset tests
```
## Contributors

- **Rocky Li** — Software architecture, application development and CI/CD.
- **Yunian** — Frontend development, product design and user experience.

Designed and built together with love, creativity, and a little bit of code.

## License

MIT — see [LICENSE](LICENSE) for details.

The included sticker artwork is covered by the same license. Please ensure you have permission to use any photos or artwork you add to your cards.

Copyright © 2026 Rocky Li.
