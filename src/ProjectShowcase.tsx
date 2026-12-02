import { useEffect, useRef, useState, type RefObject } from 'react';
import type { FeaturedShowcaseVideo } from './content';
import { VideoDialog } from './VideoDialog';
import { PlayIcon } from './WorkGallery';

function useAutoplayPreviews(gallery: RefObject<HTMLDivElement | null>, suspended: boolean) {
  useEffect(() => {
    if (suspended || !gallery.current) return;
    const videos = [...gallery.current.querySelectorAll<HTMLVideoElement>('video[data-preview-src]')];
    const visible = new Set<HTMLVideoElement>();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const threshold = .6;

    function stop(video: HTMLVideoElement) {
      delete video.dataset.playing;
      if (!video.hasAttribute('src')) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
    }

    function sync(video: HTMLVideoElement) {
      if (document.hidden || motion.matches || !visible.has(video)) {
        stop(video);
        return;
      }
      if (video.hasAttribute('src') || !video.dataset.previewSrc) return;
      video.muted = true;
      video.src = video.dataset.previewSrc;
      void video.play().then(() => {
        if (!video.paused) video.dataset.playing = 'true';
      }).catch(() => {});
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.intersectionRatio >= threshold) visible.add(video);
        else visible.delete(video);
        sync(video);
      }
    }, { threshold });
    const syncPlayback = () => visible.forEach(sync);
    videos.forEach(video => observer.observe(video));
    motion.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      videos.forEach(stop);
    };
  }, [gallery, suspended]);
}

function drivePlayer(video: FeaturedShowcaseVideo) {
  if (video.platform !== 'Google Drive' || video.signIn) return undefined;
  return 'https://drive.google.com/file/d/' + video.id + '/preview';
}

type OpenVideo = (video: FeaturedShowcaseVideo, trigger: HTMLButtonElement) => void;

function ShowcaseCard({ video, onOpen }: { video: FeaturedShowcaseVideo; onOpen: OpenVideo }) {
  const playable = video.preview || drivePlayer(video);
  const label = [video.client, video.title].filter(Boolean).join(' · ');
  const card = <>
    <span className="showcase-frame">
      {video.poster ? <img className="showcase-still" src={video.poster} alt="" loading="lazy" decoding="async" /> :
        video.avatar && <img className="showcase-avatar" src={video.avatar} alt="" loading="lazy" decoding="async" />}
      {video.preview && <video className="showcase-video" data-preview-src={video.preview}
        muted playsInline loop preload="none" aria-hidden="true" />}
      {playable ? <span className="showcase-play" aria-hidden="true"><PlayIcon /></span> :
        <span className="showcase-source-tag">Open on {video.platform} <span aria-hidden="true">↗</span></span>}
    </span>
    <span className="showcase-copy">
      <span className="showcase-name">{video.client ?? video.title}</span>
      {video.client && <span className="showcase-title">{video.title}</span>}
    </span>
  </>;

  return <li className={'showcase-item showcase-item--' + video.layout}>
    {playable
      ? <button type="button" className="showcase-card" aria-label={'Play ' + label}
        onClick={event => onOpen(video, event.currentTarget)}>{card}</button>
      : <a className="showcase-card" href={video.url} target="_blank" rel="noreferrer"
        aria-label={'Open ' + label + ' on ' + video.platform}>{card}</a>}
  </li>;
}

export function ProjectShowcase({ items }: { items: FeaturedShowcaseVideo[] }) {
  const gallery = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ video: FeaturedShowcaseVideo; trigger: HTMLButtonElement } | null>(null);
  const spotlight = items.filter(video => video.layout === 'lead' || video.layout === 'paired');
  const rows = [
    { layout: 'portrait', title: 'Vertical edits' },
    { layout: 'landscape', title: 'Widescreen edits' },
  ];
  const open: OpenVideo = (video, trigger) => setSelection({ video, trigger });
  useAutoplayPreviews(gallery, selection !== null);

  return <section className="ink project-showcase" id="projects" aria-labelledby="project-showcase-title">
    <div className="shell showcase-inner scene-reveal" ref={gallery}>
      <h2 id="project-showcase-title" className="section-heading">Project breakdowns</h2>
      {spotlight.length > 0 && <ul className="showcase-spotlight" aria-label="Featured edits">
        {spotlight.map(video => <ShowcaseCard video={video} onOpen={open} key={video.id} />)}
      </ul>}
      {rows.map(({ layout, title }) => {
        const videos = items.filter(video => video.layout === layout);
        if (!videos.length) return null;
        const heading = 'showcase-' + layout + '-title';
        return <div className="showcase-group" key={layout}>
          <h3 id={heading}>{title}</h3>
          <ul className={'showcase-rail showcase-rail--' + layout} aria-labelledby={heading}>
            {videos.map(video => <ShowcaseCard video={video} onOpen={open} key={video.id} />)}
          </ul>
        </div>;
      })}
    </div>
    {selection && <VideoDialog
      media={{
        title: selection.video.title,
        context: selection.video.client ?? 'Project breakdowns',
        src: selection.video.preview,
        poster: selection.video.poster,
        embed: selection.video.preview ? undefined : drivePlayer(selection.video),
        source: { url: selection.video.url, label: 'Watch full video on ' + selection.video.platform },
        preview: Boolean(selection.video.preview),
      }}
      returnTo={selection.trigger}
      onClose={() => setSelection(null)}
    />}
  </section>;
}
