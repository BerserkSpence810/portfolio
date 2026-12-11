# Portfolio

Source for my portfolio site. It's plain HTML, CSS and JavaScript with no build step and no dependencies.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | All page content |
| `styles.css` | Styles |
| `app.js` | Small enhancements: the packet figure, heading animation, nav highlighting, background grid |
| `_headers` | Security headers for Cloudflare Pages (CSP, nosniff, Referrer-Policy, Permissions-Policy, framing) |
| `404.html` | Not-found page |
| `fonts/` | Self-hosted fonts (SIL Open Font License, licence files included) |
| `assets/` | Screenshots |

## Security notes

- Every resource is served from this site. The Content-Security-Policy blocks scripts, styles, images and fonts from anywhere else, and blocks inline scripts and styles.
- `app.js` never writes HTML strings, so Trusted Types are enforced (`require-trusted-types-for 'script'`).
- No cookies, storage, forms, analytics or network requests.

## Running locally

Open `index.html` in a browser, or serve the folder with `python -m http.server`. The `_headers` file only takes effect on Cloudflare Pages.
