import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { aspectRatio, externalWatch, type Project } from './content';

export type WatchProject = (project: Project, button: HTMLElement, title?: string) => void;

export function PlayIcon() {
  return <span className="play-icon" aria-hidden="true" />;
}

type WatchActionProps = {
  project: Project;
  onWatch: WatchProject;
  className: string;
  children: ReactNode;
  label?: string;
  style?: CSSProperties;
  canActivate?: () => boolean;
};

export function WatchAction({ project, onWatch, className, children, label, style, canActivate }: WatchActionProps) {
  const source = externalWatch(project);
  const props = { className, style, 'aria-label': label };
  return source
    ? <a {...props} href={source.url} target="_blank" rel="noreferrer" onClick={event => {
        if (canActivate && !canActivate()) event.preventDefault();
      }}>{children}</a>
    : <button {...props} type="button" onClick={event => {
        if (!canActivate || canActivate()) onWatch(project, event.currentTarget);
      }}>{children}</button>;
}

export function WorkGallery({ items, onWatch }: { items: Project[]; onWatch: WatchProject }) {
  const [active, setActive] = useState(0);
  const gallery = useRef<HTMLDivElement>(null);
  const focusSelection = useRef(false);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const lastSwipe = useRef(0);

  useEffect(() => {
    if (!focusSelection.current) return;
    focusSelection.current = false;
    gallery.current?.querySelector<HTMLElement>('.work-slide.is-current .work-poster-action')?.focus({ preventScroll: true });
  }, [active]);

  function select(index: number, focusPoster = false) {
    if (index < 0 || index >= items.length || index === active) return;
    focusSelection.current = focusPoster;
    setActive(index);
  }

  function swipeEnded(event: PointerEvent) {
    if (event.pointerType !== 'touch' || !gesture.current) return;
    const dx = event.clientX - gesture.current.x;
    const dy = event.clientY - gesture.current.y;
    gesture.current = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    lastSwipe.current = Date.now();
    select(active + (dx < 0 ? 1 : -1));
  }

  return <div className="work-gallery" ref={gallery} role="region" aria-label="Project gallery"
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const next = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: items.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    }}
    onPointerDown={event => { if (event.pointerType === 'touch') gesture.current = { x: event.clientX, y: event.clientY }; }}
    onPointerUp={swipeEnded}
    onPointerCancel={() => { gesture.current = null; }}
  >
    <div className="work-stage">
      <svg className="work-orbit" viewBox="0 0 1200 540" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <ellipse cx="600" cy="282" rx="556" ry="210" />
        <ellipse cx="600" cy="282" rx="512" ry="183" />
        <circle cx="66" cy="341" r="4" />
      </svg>
      <ul className="work-slides">
        {items.map((project, index) => {
          const relative = index - active;
          const middle = Math.floor((items.length - 1) / 2);
          const offset = relative > middle ? relative - items.length : relative < -middle ? relative + items.length : relative;
          const selected = relative === 0;
          const landscape = Number(project.ratio.split(':')[0]) >= Number(project.ratio.split(':')[1]);
          const poster = project.poster && <img src={project.poster} alt="" width={landscape ? 640 : 360} height={landscape ? 360 : 640} loading="lazy" decoding="async" />;
          return <li key={project.slug} className={'work-slide' + (selected ? ' is-current' : '') + (landscape ? ' is-landscape' : ' is-portrait')}
            style={{
              '--distance': Math.abs(offset),
              '--side': Math.sign(offset),
              '--ratio': aspectRatio(project),
              '--rest': Math.sign(offset) * Math.min(1.37, Math.abs(offset)),
              '--orbit-index': index,
            } as CSSProperties}>
            <div className="work-tile">
              <div className="work-poster">
                {poster}
                {selected ? <WatchAction
                  project={project}
                  onWatch={onWatch}
                  className="work-poster-action"
                  label={'Watch ' + project.title}
                  canActivate={() => Date.now() - lastSwipe.current >= 400}
                >
                  <span className="poster-play"><PlayIcon /></span>
                </WatchAction> : <button
                  type="button"
                  className="work-poster-action"
                  onClick={() => {
                    if (Date.now() - lastSwipe.current >= 400) select(index, true);
                  }}
                  aria-label={'Select ' + project.title}
                />}
              </div>
            </div>
          </li>;
        })}
      </ul>
    </div>
  </div>;
}
