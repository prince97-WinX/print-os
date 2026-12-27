# PRINT IMAGE customer storefront

- Route: `storefront.html`; the existing staff portal remains `index.html`.
- Confirmed customer-facing phone: **096-895-7767**, supplied by the owner in this task.
- Logo: existing owner-provided `assets/print-image-logo.jpg`.
- Poster: copied without edits from the owner's `Prince/โปสเตอร์โฆษณางานพิมพ์สีสันสดใส.png` into `assets/storefront/print-image-poster.png`. Presented as the shop's promotional design, not a photograph of an installed job.
- Sticker compositions and hero papers are original HTML/CSS mockups, explicitly labelled as illustrative samples.
- No customer names, account data, receipts, private job files, reviews, delivery guarantees, price promises, or unconfirmed addresses are published.
- No LINE/Facebook/map destination was supplied. Phone is the live contact action. No placeholder links are presented as working channels.
- The brief form copies text locally, with a manual-copy fallback. It does not create an order or transmit input. Existing `chokdee-upload.html` is a local draft flow, so the storefront does not advertise it as a functioning customer upload service.
- Existing accounting, notebook and knowledge controllers and storage remain unchanged.

Validated using `tests/storefront.browser.cjs` with isolated Edge, blocked external requests and a clipboard stub. Screenshots are written to the workspace `outputs/storefront` folder.
