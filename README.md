# Design Racking website

The Design Racking website: a landing page for heavy duty storage racks and an online rack planner. Plain HTML, CSS and JavaScript. No build step, no server code.

## Pages

### index.html: landing page

1. Hero: full-width pallet racking photo with the "Storage racks" headline.
2. Racks that fit your work: two photos with short notes on room size and load.
3. Our racks: three tabs (Shelving, Pallet racking, Mezzanine and cantilever) with six rack types.
4. Load per level: a carousel from 200 kg to 1,000 kg, with the finish and shelf panel for each load.
5. Every rack, your way: sizes, finishes and shelf panels from the supplier sheets.
6. Common questions: four FAQs.
7. Footer: about us, page links, and a "Get a quote" photo panel.

### planner.html: rack planner

1. Room and goods: room size, ceiling height, room shape, doors, columns, and what the customer stores.
2. Racks: bays, levels, height, load per level, shelf panel, bay width and depth.
3. Arrange: drag racks on the floor plan, see them in 3D, auto arrange.
4. Checks: a red alert under the top menu for real layout problems, and notes for things to confirm on site.
5. Quote: a summary, a layout image (3D view and floor plan), and "Send by email".

## Files

```
index.html                 Landing page
planner.html               Rack planner
style.css                  Styles for both pages
script.js                  Script for both pages
images/
  hero-pallet-rack.jpg     Hero photo
  light-duty-shelving.jpg
  medium-duty-shelving.jpg
  pallet-rack.jpg
  dense-pallet-storage.jpg
  mezzanine.jpg
  cantilever-rack.jpg
README.md                  This file
```

## How the code is organised

- The HTML has no inline styles. Every element uses a class from `style.css`.
- `style.css` and `script.js` each have three parts, marked with a banner:
  - Part A, shared by both pages: colours and fonts, buttons, header bar, burger menu.
  - Part B, landing page only. These rules start with `:where(.home)`.
  - Part C, rack planner only. These rules start with `:where(.app-page)`.
- Each page's body has its class (`home` or `app-page`), so each part applies only to its own page.
- Colours, fonts and sizes are set once, at the top of `style.css`.
- Each part of a page has its own block, with its tablet (up to 1024 px) and phone (up to 600 px) rules right below it.
- Both pages load `style.css` and `script.js` with `?v=` at the end. After you change either file, raise that number in `index.html` and `planner.html`, so browsers load the new file.

## Preview on your computer

Open `index.html` in a browser. For the planner's 3D view and layout image, run a small local server from this folder:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Publish on GitHub Pages

1. Create a new repository on GitHub.
2. Upload every file and folder in this folder. Keep `index.html` at the top level.
3. Open Settings > Pages. Under "Build and deployment", pick "Deploy from a branch", choose `main` and `/ (root)`, then Save.
4. After a minute, GitHub shows the site address, for example `https://your-name.github.io/your-repo/`.

## Change before going live

| What | Where |
| --- | --- |
| Quote email address (now sales@designracking.com) | `index.html`, the "Email:" links in the footer and the menu |
| Quote email address in the planner | `script.js`, at the top: `const CONTACT_EMAIL = 'sales@designracking.com';` |
| Planner page address | `script.js`, at the top: `const PLANNER = 'planner.html';` |
| Photos | Replace a file in `images/` with a new one of the same name |
| Brand blue | `style.css`, at the top: `--blue: #1554A0;` (the planner's `--action` in Part C uses the same blue) |
| Page text | Edit the words in `index.html` |

Use landscape photos at least 1600 px wide for the hero and the footer panel.

## How the quote works

1. The customer plans a layout in `planner.html` and opens "Get a quote".
2. The form shows the layout summary, the layout image, rack only or rack and installation, contact and site details, and disposal options.
3. "Send by email" saves `design-racking-layout.png` to the customer's device and opens their email app with every detail filled in.
4. The customer attaches the image and photos of the room, then sends.

Email links cannot attach files by themselves. Sending the image automatically needs an email service behind the website.

## Product rules in the planner

- Up to 500 kg per level: blue or white finish.
- 800 kg per level and up: blue frames and orange beams.
- No custom colours.
- A rack taller than the ceiling is a note to check on site, not an error.

To do: the planner's sizes and loads still differ from the supplier sheets. The sheets list medium duty shelving at 200, 300 or 500 kg per level, and heavy duty pallet rack at 1,000 to 3,000 kg per level.

## Built with

- Fonts: Inter, Lexend Exa and Lexend Zetta from Google Fonts.
- 3D view: three.js r128 and OrbitControls, loaded from cdnjs and jsDelivr.
- No other libraries.

## Notes

- Visitors need an internet connection for the fonts and the 3D view.
- The planner remembers each visitor's layout in their own browser (key `rackwork-plan-v1`).
- Sections fade in on scroll in Chrome, Edge and recent Safari. Other browsers show them without the fade.
- Visitors with "reduce motion" switched on get a plain fade instead of movement.
