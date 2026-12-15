# Design Racking website

Landing page and rack planner for Design Racking. Plain HTML, CSS and JavaScript. No build step.

## Files

```
index.html          Landing page
planner.html        Rack planner (Plan your racks)
css/style.css       Landing page styles and animation
js/main.js          Landing page behaviour: rack tabs, load carousel, email links
images/             Photos used on the landing page
  hero-pallet-rack.jpg
  light-duty-shelving.jpg
  medium-duty-shelving.jpg
  pallet-rack.jpg
  dense-pallet-storage.jpg
  mezzanine.jpg
  cantilever-rack.jpg
```

## Upload to GitHub

1. Create a new repository on GitHub.
2. Upload every file and folder in this folder, keeping the same structure (index.html at the top level).
3. Go to Settings > Pages. Under "Build and deployment", pick "Deploy from a branch", choose the `main` branch and the `/ (root)` folder, then Save.
4. After a minute, GitHub shows the site address, for example `https://your-name.github.io/your-repo/`.

## Before you go live

1. Email address. Replace `hello@example.com` in two places:
   - `js/main.js`, first lines: `const EMAIL = 'hello@example.com';`
   - `planner.html`, search for `const CONTACT_EMAIL = 'hello@example.com';`
2. Photos. To use your own photos, replace a file in `images/` with one of the same name. Keep landscape photos at least 1600 px wide for the top of the page.
3. Planner address. The landing page links to `planner.html`. If the planner moves, change `const PLANNER = 'planner.html';` in `js/main.js`.

## Notes

- The planner loads its 3D view from cdnjs.cloudflare.com and fonts from Google Fonts, so visitors need an internet connection.
- "Send by email" in the planner saves a layout image (3D view and floor plan) to the visitor's device and opens their email app with the quote details. The visitor attaches the image.
- The planner remembers a visitor's layout in their own browser.
- Section fade-in on scroll works in Chrome, Edge and recent Safari. Other browsers show the sections without the fade.
