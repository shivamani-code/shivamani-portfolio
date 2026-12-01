import { renderToString } from 'react-dom/server';
import { App } from './App';
import { archivePath, archiveTitle, data, inPreview, portrait, portraitMobile, projectPath, projects, validateContent } from './content';

export { validateContent };

export const routes = [
  { path: '/', title: data.profile.name + ' — ' + data.profile.role.replace(' and ', ' & '), description: data.profile.tagline, image: portrait, index: true },
  ...projects.map(project => ({ path: projectPath(project), title: project.title + ' — ' + data.profile.name, description: project.brief ?? data.profile.tagline, image: project.poster, index: !project.preview })),
  { path: archivePath, title: archiveTitle, description: 'Client reels, selected edits, and project folders from Shivamani’s video editing portfolio.', image: null, index: true },
  { path: '/404.html', title: 'Page unavailable — ' + data.profile.name, description: data.profile.tagline, image: null, index: false },
];

export const settings = { origin: data.siteUrl, inPreview, portrait, portraitMobile };

export function render(path: string) {
  return renderToString(<App path={path} />);
}
