# Nerissa Dhanpat — Esthetics & Permanent Makeup

A static marketing site for Nerissa Dhanpat, built for GitHub Pages. It has no build step, no framework, and no server dependencies.

## What is included

- Editorial hero with original local imagery, rotating seal, and scrolling service strip.
- About section highlighting 10+ years of experience and Nerissa's work as an educator.
- Twelve-service menu with category filters and an "Add to my visit" list that persists in the browser.
- Interactive permanent makeup showcase for brows, lips, and liner.
- "Glow Guide" three-question quiz that recommends a starting service.
- Visit steps, educator section, FAQ accordion, and consultation request builder.
- Mobile slide-in menu and layouts tested from 360px phones up to 1440px desktops.
- Reduced-motion support, keyboard-friendly tabs and accordions, and visible focus styles.

## View locally

From this folder:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Add Nerissa's booking details

Open `site.config.js` and fill in the real values:

```js
window.NERISSA_SITE = {
  email: "hello@nerissadhanpat.com",
  phone: "+1 561 555 0123",
  instagram: "nerissadhanpat",
  location: "West Palm Beach, Florida",
  bookingUrl: "https://..."
};
```

Leave anything you do not have as `""`.

- When email, phone, Instagram, or a booking URL are set, direct contact buttons appear under "Let's talk".
- When `email` is set, the request builder also shows an **Open email app** button with the full request pre-filled.
- With all values empty, the request builder still produces a ready-to-copy or share message. It never claims to send anything on its own and never stores the visitor's message.

## Editing content

- **Services:** update the cards in `index.html`. Each card has `data-service`, `data-category` (`skin`, `brows`, or `pmu`), and a matching `data-add` on its button. If you rename a service, also update the same name in the PMU buttons and in `GUIDE_QUESTIONS` / `getGuideResult` in `script.js`.
- **Prices, durations, policies:** none are listed yet. Add them only after Nerissa confirms them. The current copy mentions consultations, patch tests, and touch-ups as standard practice; adjust that wording if her policies differ.
- **Colors and type:** edit the custom properties at the top of `styles.css`. The site uses Fraunces and Manrope from Google Fonts.
- **Photos:** replace the files in `assets/images/` (keep the same filenames), or change the `src` paths in `index.html`.
- **Booking message format:** edit `buildRequestMessage()` in `script.js`.

## Photos

The current photos are temporary editorial stock from Unsplash (Unsplash License). They do not show Nerissa or her clients and should be replaced with her own portrait, studio, and treatment photos before launch.

| File | Unsplash image source |
| --- | --- |
| `assets/images/hero-facial.jpg` | `https://images.unsplash.com/photo-1570172619644-dfd03ed5d881` |
| `assets/images/brow-detail.jpg` | `https://images.unsplash.com/photo-1519415387722-a1c3bbef716c` |
| `assets/images/about-main.jpg` | `https://images.unsplash.com/photo-1608571423902-eed4a5ad8108` |
| `assets/images/about-detail.jpg` | `https://images.unsplash.com/photo-1515377905703-c4788e51af15` |
| `assets/images/process-facial.jpg` | `https://images.unsplash.com/photo-1616394584738-fc6e612e71b9` |

## Publish on GitHub Pages

1. Put these files at the root of a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then save.
5. The site appears at `https://<username>.github.io/<repository>/` after a minute or two.

`.nojekyll` is included so GitHub Pages serves the files exactly as they are.

If you later connect a custom domain, add a `CNAME` file, configure DNS at the registrar, and update the canonical URL and Open Graph URLs in `index.html`.

## Files

```text
index.html          Page content and structure
styles.css          Full visual system and responsive layouts
script.js           Filters, visit tray, tabs, Glow Guide, FAQ, request builder
site.config.js      Booking contact settings
favicon.svg         Browser tab icon
assets/images/      Local editorial photos
.nojekyll           Tells GitHub Pages not to run Jekyll
```
