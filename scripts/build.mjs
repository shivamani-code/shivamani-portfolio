import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const preview = process.argv.includes('--preview');
if (preview) process.env.VITE_PORTFOLIO_PREVIEW = '1';
else delete process.env.VITE_PORTFOLIO_PREVIEW;

const output = resolve(preview ? 'dist-preview' : 'dist');
const renderDir = resolve('.render');
const sourcePath = resolve('src/content.json');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const published = {
  ...source,
  profile: {
    ...source.profile,
    experience: source.profile.experience.approved ? source.profile.experience : { approved: false, display: '' },
  },
  journey: source.journey.filter(item => item.approved),
  services: source.services.filter(item => item.approved),
  metrics: source.metrics.filter(item => item.approved),
  clients: source.clients.filter(item => item.approved),
  projects: source.projects.filter(item => item.status === 'published' && item.rightsApproved),
  contact: { ...source.contact, links: source.contact.links.filter(item => item.approved) },
};
const contentFilter = {
  name: 'published-portfolio-content',
  enforce: 'pre',
  load(id) {
    if (resolve(id) === sourcePath) return JSON.stringify(published);
  },
};
const plugins = preview ? [] : [contentFilter];

await build({
  plugins,
  build: {
    ssr: 'src/prerender.tsx',
    outDir: renderDir,
    copyPublicDir: false,
    emptyOutDir: true,
  },
});

const { render, routes, settings, validateContent } = await import(pathToFileURL(join(renderDir, 'prerender.js')).href);
validateContent(path => existsSync(join('public', path.slice(1))), source);
await build({ plugins, build: { outDir: output, emptyOutDir: true } });

const previewOnly = [
  'edit-study.mp4', 'edit-study.webp', 'edit-suite.webp', 'hero-concept-mobile.webp', 'hero-concept.webp',
  'keyboard.webp', 'product-study.mp4', 'product-study.webp', 'sound-study.mp4', 'sound-study.webp', 'window.webp',
];
if (!preview) {
  await Promise.all(previewOnly.map(file => rm(join(output, 'media', file), { force: true })));
}

const template = await readFile(join(output, 'index.html'), 'utf8');
const escape = value => String(value).replace(/[&<>"']/g, character => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
));
const meta = (attribute, name, value) => '<meta ' + attribute + '="' + name + '" content="' + escape(value) + '" />';

for (const page of routes) {
  const canonical = !preview && page.index && settings.origin ? new URL(page.path, settings.origin).href : undefined;
  const image = canonical && page.image ? new URL(page.image, settings.origin).href : undefined;
  const tags = [
    meta('name', 'description', page.description),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:type', page.path.startsWith('/work/') ? 'article' : 'website'),
  ];

  if (preview || !page.index) tags.push(meta('name', 'robots', 'noindex, nofollow'));
  if (canonical) tags.push('<link rel="canonical" href="' + escape(canonical) + '" />', meta('property', 'og:url', canonical));
  if (image) tags.push(meta('property', 'og:image', image));

  const html = template
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + escape(page.title) + '</title>')
    .replace('<!-- page-meta -->', () => tags.join('\n    '))
    .replace('<div id="root"></div>', () => '<div id="root" data-route="' + page.path + '">' + render(page.path) + '</div>');
  const local = page.path.endsWith('/') ? join(output, page.path.slice(1), 'index.html') : join(output, page.path.slice(1));
  await mkdir(dirname(local), { recursive: true });
  await writeFile(local, html);
}

console.log('Prerendered ' + routes.length + ' routes into ' + (preview ? 'dist-preview' : 'dist') + '.');
