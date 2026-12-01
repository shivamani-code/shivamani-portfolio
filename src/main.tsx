import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { archiveTitle, isWorkArchive, projectForPath } from './content';
import './style.css';
import './scenes.css';

const path = window.location.pathname;
const root = document.getElementById('root')!;
const app = <App path={path} />;
if (root.hasChildNodes() && root.dataset.route === path) hydrateRoot(root, app);
else createRoot(root).render(app);

const project = projectForPath(path);
if (isWorkArchive(path)) document.title = archiveTitle;
else if (project) document.title = project.title + ' — Shivamani';
else if (path !== '/') document.title = 'Page unavailable — Shivamani';
