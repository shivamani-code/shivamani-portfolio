import { useEffect, useRef, useState, type RefObject } from 'react';
import type { ShowcaseVideo } from './content';
import { useMarqueeRows } from './motion';
import { PlayIcon } from './WorkGallery';

function useAutoplayPreviews(tracks: RefObject<HTMLDivElement | null>, paused: boolean) {
  useEffect(() => {
    if (paused || !tracks.current) return;
    const videos = [...tracks.current.querySelectorAll<HTMLVideoElement>('video[data-preview-src]')];
    const visible = new Set<HTMLVideoElement>();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const threshold = .65;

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
      document.removeEventListener('visibilitychange', syncPlayback);
      motion.removeEventListener('change', syncPlayback);
      videos.forEach(stop);
    };
  }, [tracks, paused]);
}

export function ProjectShowcase({ items }: { items: ShowcaseVideo[] }) {
  const tracks = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const rows = [items.filter((_, index) => index % 2 === 0), items.filter((_, index) => index % 2 === 1)].filter(row => row.length);
  useMarqueeRows(tracks, paused);
  useAutoplayPreviews(tracks, paused);

  return <section className="ink project-showcase" id="projects" aria-labelledby="project-showcase-title">
    <div className="shell showcase-inner scene-reveal">
      <h2 id="project-showcase-title" className="section-heading">Project breakdowns</h2>
      <div className="showcase-tracks" id="project-showcase-tracks" ref={tracks}>
        {rows.map((row, index) => <div className="showcase-row" data-marquee-row key={index}
          role="region" aria-label={`Project videos, row ${index + 1}`} tabIndex={0}
          onKeyDown={event => {
            if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const strip = event.currentTarget;
            const step = strip.clientWidth * .86;
            const destination = { ArrowLeft: strip.scrollLeft - step, ArrowRight: strip.scrollLeft + step, Home: 0, End: strip.scrollWidth }[event.key];
            if (destination === undefined) return;
            event.preventDefault();
            strip.scrollTo({ left: destination, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          }}>
          <div className="showcase-track">
            {[false, true].map(copy => <ul className={copy ? 'showcase-list showcase-list-copy' : 'showcase-list'} data-marquee-cycle
              key={String(copy)} aria-hidden={copy || undefined}>
              {row.map(video => <li className="showcase-item" key={video.id}>
                <a className="showcase-card" href={video.url} target="_blank" rel="noreferrer" tabIndex={copy ? -1 : undefined}
                  aria-label={`Open ${video.client ? video.client + ', ' : ''}${video.title} on ${video.platform}`}>
                  <div className="showcase-frame">
                    {video.poster ? <img className="showcase-still" src={video.poster} alt="" loading="lazy" decoding="async" /> :
                      video.avatar && <img className="showcase-avatar" src={video.avatar} alt="" loading="lazy" decoding="async" />}
                    {video.preview && <video className="showcase-video" data-preview-src={video.preview}
                      muted playsInline loop preload="none" aria-hidden="true" />}
                    {video.signIn ? <span className="showcase-source-tag">Access required</span> :
                      video.folder ? <span className="showcase-source-tag">Open folder</span> :
                        <span className="showcase-play" aria-hidden="true"><PlayIcon /></span>}
                  </div>
                  <div className="showcase-copy">
                    {video.client && <span className="showcase-client">
                      {video.avatar && <img src={video.avatar} alt="" width="17" height="17" loading="lazy" />}
                      {video.client}
                    </span>}
                    <h3>{video.title}</h3>
                    <span className="showcase-platform">{video.platform}</span>
                    <span className="showcase-source-arrow" aria-hidden="true">↗</span>
                  </div>
                </a>
              </li>)}
            </ul>)}
          </div>
        </div>)}
      </div>
      {items.length > 1 && <div className="showcase-controls">
        <button type="button" className="showcase-motion-button" aria-controls="project-showcase-tracks"
          onClick={() => setPaused(value => !value)}>{paused ? 'Resume motion' : 'Pause motion'}</button>
      </div>}
    </div>
  </section>;
}
