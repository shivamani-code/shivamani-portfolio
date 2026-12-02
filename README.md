# Shivamani Portfolio

This project follows the Master Plan, concept board, notebook sketches, and four reel references from the shared “Share videos” chat. It uses React, TypeScript, and Vite with static HTML for the home, project, and 404 pages.

## Run locally

- Install packages with `npm install`.
- Open the interactive preview with `npm run dev`.
- Use `npm run build:preview` and `npm run preview` to review the prerendered preview.
- Run `npm run build` to create the production site in `dist/`. Configure the host to serve directory index files and return `404.html` for missing pages.

## Update portfolio content

Edit `src/content.json` using `CONTENT.md` as the brief. Put approved media in `public/media/` and enter root-relative paths. Use a unique file name for each approved asset. Add the public site URL to `siteUrl` to generate canonical links and social image metadata.

To complete the portfolio, supply an approved cutout portrait, the About and Journey photos, and a showreel with up to four approved project entries. Each project needs its poster, approved playable source, original aspect ratio, role, brief, editing decision, and credits. Confirm the Journey details, experience and impact figures, service descriptions, client display permissions, and public contact details.

Both builds include the configured portrait illustration and section imagery. The preview also includes draft content and silent sample videos. Production uses the approval flags in `src/content.json`. Set a project's status to `published` and its `rightsApproved` flag once publication rights and credits are confirmed.

## Illustrative imagery

The built-in image generator created the portrait and stills in `public/media/`.

- Portrait prompt direction. A fictional South Asian film editor in right-facing profile, rendered as a transparent grayscale waist-up cutout with a black denim jacket and silver rim light.
- Stills prompt direction. Six unbranded cinematic frames arranged as a contact sheet, including a post-production monitor, an editor in silhouette, a keyboard, a chart-lit editing suite, headphones, and a brushed metal bottle.
