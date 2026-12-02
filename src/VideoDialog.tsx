import { useEffect, useRef, useState } from 'react';

type PlayerMedia = {
  title: string;
  context: string;
  src?: string | null;
  poster?: string | null;
  ratio?: string;
  captions?: string | null;
  embed?: string;
  source?: { url: string; label: string };
  preview?: boolean;
};
type PlayerProps = { media: PlayerMedia; returnTo: HTMLElement | null; onClose: () => void };

export function VideoDialog({ media, returnTo, onClose }: PlayerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(media.src ? 'loading' : 'ready');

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
        <p className="eyebrow">{media.context}</p>
        <h2 id="player-title">{media.title}</h2>
      </div>
      <button className="round-button" type="button" onClick={onClose} autoFocus aria-label="Close player">×</button>
    </header>
    <div className="player-screen">
      {media.src && <video
        key={attempt}
        ref={video}
        src={media.src}
        poster={media.poster ?? undefined}
        style={{ aspectRatio: media.ratio }}
        controls
        playsInline
        preload="auto"
        aria-label={media.title}
        onCanPlay={() => setPhase('ready')}
        onError={() => setPhase('error')}
      >
        {media.captions && <track kind="captions" src={media.captions} srcLang="en" label="English" />}
      </video>}
      {media.embed && <iframe
        src={media.embed}
        title={media.title}
        className="player-embed"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />}
      {phase === 'loading' && <p className="player-message" role="status">Loading video…</p>}
      {phase === 'error' && <div className="player-message player-error">
        <p role="status">The video couldn’t load.</p>
        <div className="actions"><button className="button" type="button" onClick={() => { setPhase('loading'); setAttempt(value => value + 1); }}>Retry</button></div>
      </div>}
    </div>
    {media.source && <div className="player-footer">
      {media.preview && <span>Muted preview</span>}
      <a className="text-link" href={media.source.url} target="_blank" rel="noreferrer">{media.source.label} <span aria-hidden="true">↗</span></a>
    </div>}
  </dialog>;
}
