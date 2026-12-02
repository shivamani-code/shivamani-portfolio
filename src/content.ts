import source from './content.json';
import archiveSource from './work-archive.json';
import featuredVideoGroups from './featured-videos.json';
import profileSource from './client-profiles.json';
import previewSource from './project-previews.json';

export type ArchiveLink = { label: string; url: string; signIn?: boolean };
type ArchiveEntry = { name: string; context?: string; profiles?: ArchiveLink[]; links: ArchiveLink[] };
type ArchiveGroup = {
  id: string;
  title: string;
  entries: ArchiveEntry[];
};

export type Project = {
  slug: string;
  title: string;
  status: string;
  relationship?: string | null;
  role: string | null;
  deliverables?: string[];
  brief: string | null;
  editingDecision: string | null;
  result?: string | null;
  credits: string[];
  ratio: string;
  durationSeconds: number | null;
  poster: string | null;
  video: string | null;
  captions: string | null;
  alternateWatchUrl: string | null;
  rightsApproved: boolean;
  preview?: boolean;
};

type Portfolio = {
  profile: {
    name: string;
    role: string;
    tagline: string;
    bio: string;
    heroImage: { desktop: string | null; mobile: string | null; alt: string };
    aboutImages?: string[];
    experience: { display: string; approved: boolean };
    showreelSlug: string | null;
    featuredProjectSlug: string | null;
  };
  journey: { slug: string; name: string; role: string | null; dates: string | null; contribution: string | null; image: string | null; approved: boolean }[];
  services: { slug: string; name: string; description: string; image?: string; projectSlugs: string[]; approved: boolean }[];
  metrics: { label: string; display: string; definition: string | null; asOf: string | null; approved: boolean }[];
  clients: { name: string; logo: string | null; url: string | null; approved: boolean }[];
  projects: Project[];
  contact: { email: string | null; subject: string; links: { label: string; url: string; approved: boolean }[] };
  siteUrl?: string;
};

export const data: Portfolio = source;
export const workArchive: ArchiveGroup[] = archiveSource;
export const archivePath = '/work/archive/';
export const archiveTitle = 'Work archive — Shivamani';

export function isWorkArchive(path: string) {
  return path === archivePath || path + '/' === archivePath;
}
export const inPreview = import.meta.env.DEV || import.meta.env.VITE_PORTFOLIO_PREVIEW === '1';
const media = '/media/';

const demoDefinitions = [
  { slug: 'edit-study', title: 'Editing Study', role: 'Video Editing', ratio: '16:9', brief: 'A short playback sample for the featured landscape edit.', editingDecision: 'A slow push toward the monitor guides the eye through the wide frame.' },
  { slug: 'sound-study', title: 'Sound Study', role: 'Motion Graphics', ratio: '9:16', brief: 'A portrait-format playback sample with a single product in frame.', editingDecision: 'Directional light picks out the silhouette during a restrained push-in.' },
  { slug: 'product-study', title: 'Product Study', role: 'Short-Form Editing', ratio: '9:16', brief: 'A short product shot used to verify portrait playback.', editingDecision: 'The central crop leaves room for a cut without losing the silhouette.' },
];

const demos: Project[] = inPreview ? demoDefinitions.map(item => ({
  ...item,
  status: 'draft',
  durationSeconds: 5,
  poster: `${media}${item.slug}.webp`,
  video: `${media}${item.slug}.mp4`,
  captions: null,
  alternateWatchUrl: null,
  credits: [],
  rightsApproved: false,
  preview: true,
})) : [];

const approved = data.projects.filter(project => project.status === 'published' && project.rightsApproved);
export const projects = inPreview && approved.length === 0 ? demos : approved;
export const featured = projects.find(project => project.slug === data.profile.featuredProjectSlug) ?? projects[0];
export const galleryProjects = featured ? [featured, ...projects.filter(item => item !== featured)].slice(0, 4) : [];
export const journey = data.journey.filter(item => item.approved || inPreview);
export const services = data.services.filter(item => item.approved || inPreview);
export const metrics = data.metrics.filter(item => item.approved || inPreview);
const profileDetails: Record<string, { avatar?: string; audience?: string }> = profileSource.profiles;
export const clientProfiles = [...workArchive.flatMap(group => group.entries.flatMap(({ name, profiles }) => {
  if (!profiles?.length) return [];
  const links = profiles.map(({ url, label }) => {
    const { hostname, pathname } = new URL(url);
    const text = hostname === 'www.instagram.com' ? '@' + pathname.split('/')[1] : label;
    return { url, text, audience: profileDetails[url]?.audience };
  });
  const avatar = profiles.map(({ url }) => profileDetails[url]?.avatar).find(Boolean);
  return [{ name, avatar, links }];
})), ...data.clients.filter(item => item.approved || inPreview).map(client => ({
  name: client.name,
  avatar: client.approved ? client.logo : undefined,
  links: client.url && client.approved ? [{ url: client.url, text: 'Website', audience: undefined }] : [],
}))];
const carouselOrder = profileSource.carousel.map(({ lead, tail }) => ({
  lead: lead.flatMap(name => clientProfiles.filter(client => client.name === name)),
  tail: tail.flatMap(name => clientProfiles.filter(client => client.name === name)),
}));
const orderedClients = new Set(carouselOrder.flatMap(({ lead, tail }) => [...lead, ...tail]));
const remainingClients = clientProfiles.filter(client => !orderedClients.has(client));
export const clientRows = carouselOrder.map(({ lead, tail }, index) => [
  ...lead,
  ...remainingClients.filter((_, position) => position % carouselOrder.length === index),
  ...tail,
]).filter(row => row.length > 0);

export type ShowcaseVideo = {
  id: string;
  client?: string;
  title: string;
  url: string;
  platform: string;
  preview?: string;
  poster?: string;
  avatar?: string;
  signIn?: boolean;
  folder?: boolean;
};

const previewDirectory = media + 'project-previews/';
type ShowcaseLayout = keyof typeof featuredVideoGroups;
export type FeaturedShowcaseVideo = ShowcaseVideo & { layout: ShowcaseLayout };
const playable = new Set<string>(previewSource.playable);
const folderVideos: Record<string, { id: string; title?: string }[]> = previewSource.folders;
const clientAvatars = new Map(clientProfiles.map(client => [client.name, client.avatar ?? undefined]));

function linkedMedia(url: string) {
  const { hostname, pathname, searchParams } = new URL(url);
  if (hostname === 'drive.google.com') {
    const clip = /^\/file\/d\/([\w-]+)/.exec(pathname);
    const folder = /^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/.exec(pathname);
    const id = clip?.[1] ?? folder?.[1];
    if (id) return { id, platform: 'Google Drive', folder: !!folder };
  } else if (hostname === 'www.instagram.com' || hostname === 'instagram.com') {
    const id = /^\/(?:reel|p)\/([\w-]+)/.exec(pathname)?.[1];
    if (id) return { id, platform: 'Instagram', folder: false };
  } else if (hostname === 'youtu.be' || hostname === 'www.youtube.com' || hostname === 'youtube.com') {
    const id = hostname === 'youtu.be' ? pathname.split('/')[1] : searchParams.get('v') ?? /^\/shorts\/([\w-]+)/.exec(pathname)?.[1];
    if (id) return { id, platform: 'YouTube', folder: false };
  }
}

function previewFor(id: string) {
  return playable.has(id) ? {
    preview: previewDirectory + id + '.mp4',
    poster: previewDirectory + id + '.webp',
  } : {};
}

const showcase = new Map<string, ShowcaseVideo>();
for (const project of [...galleryProjects, ...approved]) {
  if (project.preview) continue;
  const url = project.alternateWatchUrl ?? project.video;
  if (!url) continue;
  const source = project.alternateWatchUrl && linkedMedia(project.alternateWatchUrl);
  const id = source ? source.id : project.slug;
  showcase.set(id, {
    id, title: project.title, url, platform: source ? source.platform : 'Video',
    preview: project.video ?? undefined, poster: project.poster ?? undefined, ...previewFor(id),
  });
}

for (const group of workArchive) {
  for (const entry of group.entries) {
    const avatar = clientAvatars.get(entry.name);
    let memberNumber = 0;
    for (const link of entry.links) {
      const source = linkedMedia(link.url);
      if (!source) continue;
      const members = source.folder ? folderVideos[source.id] : undefined;
      if (members?.length) {
        members.forEach(({ id, title }) => {
          memberNumber++;
          if (showcase.has(id)) return;
          showcase.set(id, {
            id, title: title ?? `Project video ${memberNumber}`, client: entry.name, avatar,
            url: `https://drive.google.com/file/d/${id}/view`, platform: 'Google Drive', ...previewFor(id),
          });
        });
      } else {
        const featuredVideo = showcase.get(source.id);
        if (featuredVideo) {
          featuredVideo.client ??= entry.name;
          featuredVideo.avatar ??= avatar;
        } else {
          showcase.set(source.id, {
            ...source, client: entry.name, avatar, title: link.label, url: link.url, signIn: link.signIn, ...previewFor(source.id),
          });
        }
      }
    }
  }
}

export const projectVideos = [...showcase.values()].filter(video => !video.folder);
const featuredGroups = Object.entries(featuredVideoGroups) as [ShowcaseLayout, string[]][];
export const featuredProjectVideos: FeaturedShowcaseVideo[] = featuredGroups.flatMap(([layout, ids]) => ids.flatMap(id => {
  const video = showcase.get(id);
  return video && !video.folder ? [{ ...video, layout }] : [];
}));

export function archiveEntryMedia(entry: ArchiveEntry) {
  const videos = projectVideos.filter(video => video.client === entry.name);
  const videoIds = new Set(videos.map(video => video.id));
  const sourceLinks = entry.links.filter(link => {
    const media = linkedMedia(link.url);
    return !media || media.folder || !videoIds.has(media.id);
  });
  return {
    sources: [...(entry.profiles ?? []), ...sourceLinks],
    videos: videos.map(({ title, url, signIn }) => ({ label: title, url, signIn })),
  };
}
export const contactLinks = data.contact.links.filter(link => link.approved);
export const portrait = data.profile.heroImage.desktop ?? (inPreview ? `${media}hero-concept.webp` : null);
export const portraitMobile = data.profile.heroImage.mobile ?? (inPreview && !data.profile.heroImage.desktop ? `${media}hero-concept-mobile.webp` : null);
export const aboutImages = data.profile.aboutImages ?? (inPreview ? [`${media}window.webp`, `${media}edit-suite.webp`] : []);
export const journeyImages = inPreview ? ['edit-suite', 'keyboard', 'window', 'edit-suite'].map(name => `${media}${name}.webp`) : [];

export function projectPath(project: Project) {
  return `/work/${project.slug}/`;
}

export function projectForPath(path: string) {
  const route = /^\/work\/([a-z0-9-]+)\/?$/.exec(path);
  return route ? projects.find(project => project.slug === route[1]) : undefined;
}

export function durationLabel(seconds: number | null) {
  if (seconds === null) return '';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export function aspectRatio(project: Project) {
  return project.ratio.replace(':', ' / ');
}

export function externalWatch(project: Project) {
  if (project.video || !project.alternateWatchUrl) return null;
  const host = new URL(project.alternateWatchUrl).hostname;
  const platform = host === 'drive.google.com' ? 'Google Drive' : host === 'www.instagram.com' ? 'Instagram' : 'source';
  return { url: project.alternateWatchUrl, label: platform === 'source' ? 'Watch at source' : 'Watch on ' + platform };
}

export function validateContent(assetExists: (path: string) => boolean, raw: Portfolio) {
  const slugFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const isHttps = (value: string) => {
    try { return new URL(value).protocol === 'https:'; } catch { return false; }
  };
  const asset = (value: string | null | undefined) => {
    if (value && (!/^\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(value) || value.split('/').includes('..') || !assetExists(value))) {
      throw new Error(`Invalid or missing local asset ${value}`);
    }
  };

  const slugs = new Set<string>();
  for (const project of [...raw.projects, ...(inPreview ? demos : [])]) {
    if (!slugFormat.test(project.slug) || project.slug === 'archive' || slugs.has(project.slug)) throw new Error(`Invalid or duplicate project slug ${project.slug}`);
    slugs.add(project.slug);
    if (!/^[1-9]\d*:[1-9]\d*$/.test(project.ratio)) throw new Error(`Invalid project ratio for ${project.slug}`);
    if (project.alternateWatchUrl && !isHttps(project.alternateWatchUrl)) throw new Error(`Invalid watch URL for ${project.slug}`);
    if (project.status === 'published' || project.preview) {
      if (!project.preview && (!project.rightsApproved || !project.title.trim() || !project.role || !project.brief || (project.video && !project.editingDecision) || !project.credits.length)) {
        throw new Error(`Publication details missing for ${project.slug}`);
      }
      if (!project.poster || (!project.video && !project.alternateWatchUrl)) throw new Error(`Playback assets missing for ${project.slug}`);
      asset(project.poster);
      asset(project.video);
      asset(project.captions);
    }
  }

  for (const slug of [data.profile.featuredProjectSlug, data.profile.showreelSlug]) {
    if (slug && !approved.some(project => project.slug === slug)) throw new Error(`Profile references an unpublished project ${slug}`);
  }

  for (const value of [portrait, portraitMobile, ...aboutImages, ...journey.map(item => item.image), ...journeyImages]) asset(value);
  for (const service of services) asset(service.image);
  for (const profile of Object.values(profileDetails)) asset(profile.avatar);
  for (const id of playable) {
    const { preview, poster } = previewFor(id);
    asset(preview);
    asset(poster);
  }
  const featuredIds = new Set<string>();
  for (const id of Object.values(featuredVideoGroups).flat()) {
    const video = showcase.get(id);
    if (!video || video.folder || featuredIds.has(id)) throw new Error(`Invalid or duplicate featured video ${id}`);
    featuredIds.add(id);
  }
  for (const client of data.clients.filter(item => item.approved)) {
    asset(client.logo);
    if (client.url && !isHttps(client.url)) throw new Error(`Invalid client URL for ${client.name}`);
  }
  for (const group of workArchive) {
    for (const entry of group.entries) {
      const links = [...(entry.profiles ?? []), ...entry.links];
      if (links.some(link => !isHttps(link.url))) throw new Error(`Invalid archive URL for ${entry.name}`);
    }
  }
  if (data.contact.email && !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(data.contact.email)) throw new Error('Invalid contact email');
  if (contactLinks.some(link => !isHttps(link.url))) throw new Error('Contact links must use HTTPS');
  if (data.siteUrl && !isHttps(data.siteUrl)) throw new Error('Site URL must use HTTPS');
}
