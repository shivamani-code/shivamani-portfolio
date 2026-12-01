import { useEffect, useRef, useState } from 'react';
import { aspectRatio, type Project } from './content';

type PlayerProps = { project: Project; title?: string; returnTo: HTMLElement | null; onClose: () => void };

export function VideoDialog({ project, title, returnTo, onClose }: PlayerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(project.video ? 'loading' : 'error');

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      modal?.close();
      document.body.style.overflow = overflow;
      if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    };
  }, [returnTo]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    void element.play().catch(() => {});
    const slow = window.setTimeout(() => {
      if (element.readyState < 2) setPhase('error');
    }, 14000);
    return () => {
      window.clearTimeout(slow);
      element.pause();
    };
  }, [attempt]);

  return <dialog
    ref={dialog}
    className="player"
    aria-labelledby="player-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}
  >
    <header className="player-header">
      <div>
        <p className="eyebrow">{project.preview ? 'Sample video' : 'Selected Work'}</p>
        <h2 id="player-title">{title ?? project.title}</h2>
      </div>
      <button className="round-button" type="button" onClick={onClose} autoFocus aria-label="Close player">×</button>
    </header>
    <div className="player-screen">
      {project.video && <video
        key={attempt}
        ref={video}
        src={project.video}
        poster={project.poster ?? undefined}
        style={{ aspectRatio: aspectRatio(project) }}
        controls
        playsInline
        preload="auto"
        aria-label={title ?? project.title}
        onCanPlay={() => setPhase('ready')}
        onError={() => setPhase('error')}
      >
        {project.captions && <track kind="captions" src={project.captions} srcLang="en" label="English" />}
      </video>}
      {phase === 'loading' && <p className="player-message" role="status">Loading video…</p>}
      {phase === 'error' && <div className="player-message player-error">
        <p role="status">{project.video ? 'The video couldn’t load.' : 'This video is available at the original source.'}</p>
        <div className="actions">
          {project.video && <button className="button" type="button" onClick={() => { setPhase('loading'); setAttempt(value => value + 1); }}>Retry</button>}
          {project.alternateWatchUrl && <a className="button" href={project.alternateWatchUrl}>Watch at source</a>}
        </div>
      </div>}
    </div>
  </dialog>;
}
