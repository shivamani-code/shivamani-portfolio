import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { aspectRatio, durationLabel, externalWatch, projectPath, type Project } from './content';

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
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const lastSwipe = useRef(0);
  const picked = items[active];
  const pickedSource = externalWatch(picked);

  function select(index: number) {
    if (index >= 0 && index < items.length) setActive(index);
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

  return <div className="work-gallery" role="region" aria-label="Project gallery"
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const next = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: items.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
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
                    if (Date.now() - lastSwipe.current >= 400) select(index);
                  }}
                  aria-label={'Select ' + project.title}
                />}
              </div>
            </div>
          </li>;
        })}
      </ul>
    </div>
    <div className="work-caption">
      <div aria-live="polite" aria-atomic="true" className="work-current">
        {items.map((project, index) => <div className="work-current-text" key={project.slug} data-current={index === active || undefined} aria-hidden={index !== active}>
          <p className="eyebrow">{project.relationship ?? (index === 0 ? 'Featured edit' : project.role)}{project.preview ? ' · Sample' : ''}</p>
          <h3>{project.title}</h3>
          <p className="work-format">{externalWatch(project) ? project.role : project.ratio}{project.durationSeconds !== null && '  /  ' + durationLabel(project.durationSeconds)}</p>
        </div>)}
      </div>
      <div className="actions work-current-actions">
        <WatchAction className="button button-fill" project={picked} onWatch={onWatch}><PlayIcon /> {pickedSource?.label ?? 'Watch'}</WatchAction>
        <a className="button" href={projectPath(picked)}>Details</a>
      </div>
      {items.length > 1 && <div className="gallery-controls" role="group" aria-label="Gallery controls">
        <button className="round-button previous" type="button" aria-label="Previous project" aria-disabled={active === 0} onClick={() => select(active - 1)} />
        <span aria-hidden="true">{String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
        <button className="round-button next" type="button" aria-label="Next project" aria-disabled={active === items.length - 1} onClick={() => select(active + 1)} />
      </div>}
    </div>
  </div>;
}
