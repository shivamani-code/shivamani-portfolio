import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  aboutImages, archiveEntryMedia, aspectRatio, clientProfiles, clientRows, contactLinks, data, durationLabel, externalWatch,
  featuredProjectVideos, galleryProjects, inPreview, isWorkArchive, journey, journeyImages, metrics, portrait, portraitMobile, projectForPath,
  projectPath, services, workArchive, type ArchiveLink, type Project,
} from './content';
import { VideoDialog } from './VideoDialog';
import { PlayIcon, WatchAction, WorkGallery, type WatchProject } from './WorkGallery';
import { ProjectShowcase } from './ProjectShowcase';
import { useJourneyMotion, useMarqueeRows, usePortfolioMotion } from './motion';

const { profile, contact } = data;

function SiteNav({ home = false }: { home?: boolean }) {
  const anchor = (id: string) => (home ? '' : '/') + '#' + id;
  return <header className="site-nav">
    <div className="nav-inner">
      <a className="wordmark" href={home ? '#top' : '/'} aria-label="Shivamani home">{profile.name}</a>
      <nav aria-label="Primary navigation" className="nav-links">
        <a href={anchor('about')}>About</a>
      </nav>
      <a className="nav-contact" href={anchor('contact')}>Contact</a>
    </div>
  </header>;
}

function Footer({ home = false }: { home?: boolean }) {
  return <footer className="site-footer">
    <div className="shell footer-inner">
      <a className="wordmark" href={home ? '#top' : '/'}>{profile.name}</a>
      <span className="footer-rule" aria-hidden="true" />
      <a className="back-top" href="#top">Back to top</a>
    </div>
  </footer>;
}

function SectionHeading({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return <h2 id={id} className={'section-heading ' + className}>{children}</h2>;
}

function PhotoPrint({ src, className = '', eager = false }: { src: string; className?: string; eager?: boolean }) {
  return <span className={'print ' + className} aria-hidden="true">
    <img src={src} alt="" width="504" height="504" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  </span>;
}

function RippleDefinitions({ scene, layers }: { scene: 'hero' | 'contact'; layers: string[] }) {
  return <svg className="ripple-definitions" width="0" height="0" aria-hidden="true">
    <defs>
      {layers.map(name => <filter key={name} id={`${scene}-ripple-${name}`} colorInterpolationFilters="sRGB">
        <feFlood floodColor="#808080" result="neutral" />
        <feImage width="0" height="0" result="crest" />
        <feComposite in="crest" in2="neutral" operator="over" result="displacement" />
        <feDisplacementMap in="SourceGraphic" in2="displacement" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>)}
    </defs>
  </svg>;
}

function Hero() {
  const [primaryRole, ...secondaryRole] = profile.role.split(' and ');
  return <section className="hero paper" aria-labelledby="hero-title">
    <RippleDefinitions scene="hero" layers={['title', 'greeting', 'role']} />
    <div className="hero-atmosphere" aria-hidden="true">
      <span className="hero-leak" />
      <canvas className="hero-water-surface" />
    </div>
    <div className="hero-content shell">
      <p className="hero-greeting">Hi, I’m</p>
      <div className="hero-title-layout">
        <div className="hero-lettering">
          <h1 id="hero-title">{profile.name}</h1>
          <span aria-hidden="true" className="hero-title-outline">{profile.name}</span>
          <span aria-hidden="true" className="hero-title-shine">{profile.name}</span>
          <span aria-hidden="true" className="hero-trace-point" />
        </div>
      </div>
      <svg className="hero-orbit" viewBox="0 0 920 515" fill="none" aria-hidden="true">
        <path className="hero-orbit-base" d="M76 425C-12 379 133 242 318 143 504 44 719 2 825 52 936 105 761 258 559 361 357 464 151 499 76 425Z" />
        <path className="hero-orbit-light" pathLength="1" d="M76 425C-12 379 133 242 318 143 504 44 719 2 825 52 936 105 761 258 559 361 357 464 151 499 76 425Z" />
        <circle cx="825" cy="52" r="4" />
      </svg>
      {portrait && <>
        <div className="hero-portrait-window">
          <picture className="hero-portrait">
            {portraitMobile && <source media="(max-width: 680px)" srcSet={portraitMobile} />}
            <img src={portrait} alt={profile.heroImage.desktop ? profile.heroImage.alt : ''} width="780" height="1100" fetchPriority="high" decoding="async" />
          </picture>
        </div>
        <div className="hero-title-layout hero-foreground-type" aria-hidden="true">
          <div className="hero-lettering"><span className="hero-front-outline">{profile.name}</span></div>
        </div>
      </>}
      <div className="hero-bottom">
        <p className="hero-role">{primaryRole}{secondaryRole.length > 0 && <> &amp;<br />{secondaryRole.join(' and ')}</>}</p>
      </div>
    </div>
    <span className="hero-reflection" aria-hidden="true" />
  </section>;
}

function About() {
  return <section className="ink about" id="about" aria-labelledby="about-title">
    <div className="about-seam" aria-hidden="true" />
    <div className="shell about-grid scene-reveal">
      <SectionHeading id="about-title">About me</SectionHeading>
      <div className="about-copy">
        <p className="about-lede">{profile.bio}</p>
        {(profile.experience.approved || inPreview) && !profile.bio.includes(profile.experience.display) && <p className="experience">
          <span>{profile.experience.display}</span>
          <small>Editing experience{!profile.experience.approved && <br />}{!profile.experience.approved && 'Pending confirmation'}</small>
        </p>}
      </div>
      {aboutImages.length > 0 && <div className="about-prints">
        {aboutImages[0] && <PhotoPrint src={aboutImages[0]} className="about-main-print" eager />}
        {aboutImages[1] && <PhotoPrint src={aboutImages[1]} className="about-back-print" eager />}
      </div>}
    </div>
  </section>;
}

function Journey() {
  const [active, setActive] = useState(0);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const moveTrack = useJourneyMotion(section, track, journey.length, setActive);

  function choose(index: number, focus = false) {
    if (index < 0 || index >= journey.length) return;
    setActive(index);
    if (focus) track.current?.querySelectorAll<HTMLButtonElement>('.milestone')[index]?.focus({ preventScroll: true });
    moveTrack(index);
  }

  const selected = journey[active];
  return <section className="ink journey" id="journey" aria-labelledby="journey-title" ref={section}>
    <div className="journey-stage">
      <div className="shell journey-grid scene-reveal">
        <div className="journey-heading">
          <SectionHeading id="journey-title">My journey</SectionHeading>
        </div>
        <div className="journey-carousel">
          <span className="journey-ghost" aria-hidden="true" key={selected.slug}>{selected.name}</span>
          <div className="journey-track" ref={track}>
            <ol className="journey-list">
              <li className="journey-wire" aria-hidden="true">
                <svg className="journey-line" viewBox="0 0 950 184" preserveAspectRatio="none" fill="none">
                  <path pathLength="1" d="M0 151C90 151 104 80 174 80S256 144 325 144 411 68 477 68 563 133 631 133 726 70 791 70 861 115 950 115" />
                </svg>
              </li>
              {journey.map((item, index) => {
                const photo = item.image ?? journeyImages[index];
                return <li className="journey-item" key={item.slug}>
                  <button type="button" className="milestone" aria-pressed={active === index} onClick={() => choose(index)}
                    onKeyDown={event => {
                      const next = event.key === 'ArrowLeft' ? index - 1 : event.key === 'ArrowRight' ? index + 1 : -1;
                      if (next < 0 || next >= journey.length) return;
                      event.preventDefault();
                      choose(next, true);
                    }}>
                    {photo && <PhotoPrint src={photo} />}
                    <span className="milestone-dot" aria-hidden="true" />
                    <span className="milestone-name">{item.name}</span>
                    {item.dates && <span className="milestone-dates">{item.dates}</span>}
                  </button>
                </li>;
              })}
            </ol>
          </div>
        </div>
        <div className="journey-caption">
          <div className="journey-details" aria-live="polite">
            <p className="journey-current">{selected.name}</p>
            {(selected.role || selected.contribution) ? <p>{[selected.role, selected.contribution].filter(Boolean).join(' · ')}</p> : inPreview && <p>Role and dates pending</p>}
          </div>
        </div>
        <div className="journey-progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  </section>;
}

const serviceMarks: Record<string, ReactNode> = {
  'video-editing': <><rect x="3" y="5" width="26" height="22" rx="1" /><path d="M3 10h26M3 22h26M9 5v5m7-5v5m7-5v5M9 22v5m7-5v5m7-5v5" /></>,
  'web-developer': <><rect x="3" y="5" width="26" height="22" rx="2" /><path d="M3 10h26m-18 5-3 3 3 3m10-6 3 3-3 3m-3-7-4 8" /></>,
  'graphics-designer': <path d="m2 11 14-8 14 8-14 8zM3 16l13 8 13-8M3 21l13 8 13-8" />,
  freelancer: <><rect x="3" y="11" width="26" height="16" rx="2" /><path d="M11 11V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3M3 18h26m-13-2v4" /></>,
};

function Services() {
  const [selection, setSelection] = useState('');
  const [preview, setPreview] = useState<{ slug: string; input: 'pointer' | 'keyboard' } | null>(null);
  const deck = useRef<HTMLUListElement>(null);
  const displayed = services.find(service => service.slug === (preview?.slug ?? selection));
  const linked = displayed && galleryProjects.find(project => displayed.projectSlugs.includes(project.slug));
  const showWork = displayed?.slug === 'video-editing' && galleryProjects.length > 0;

  return <section className="paper services" id="services" aria-labelledby="services-title">
    <div className="shell services-grid scene-reveal"
      onPointerLeave={() => setPreview(current => current?.input === 'pointer' ? null : current)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPreview(current => current?.input === 'keyboard' ? null : current);
        }
      }}>
      <SectionHeading id="services-title">Skills &amp; services</SectionHeading>
      <ul className="service-list" ref={deck}>
        {services.map((service, index) => {
          const isSelected = service.slug === selection;
          const isPreviewed = preview?.slug === service.slug;
          const art = galleryProjects.find(project => service.projectSlugs.includes(project.slug))?.poster
            ?? (inPreview ? ['/media/edit-suite.webp', '/media/keyboard.webp', '/media/product-study.webp', '/media/window.webp'][index] : undefined);
          return <li key={service.slug} className={isSelected ? 'is-selected' : ''} style={{ '--fan': index - (services.length - 1) / 2 } as CSSProperties}>
            <button type="button" className="service-card" aria-pressed={isSelected} aria-controls="service-description" data-preview={isPreviewed || undefined}
              onPointerEnter={event => {
                if (event.pointerType === 'mouse') setPreview({ slug: service.slug, input: 'pointer' });
              }}
              onFocus={event => {
                if (event.currentTarget.matches(':focus-visible')) setPreview({ slug: service.slug, input: 'keyboard' });
              }}
              onKeyDown={event => {
                const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: services.length - 1 }[event.key];
                if (next === undefined || next < 0 || next >= services.length) return;
                event.preventDefault();
                deck.current?.querySelectorAll<HTMLButtonElement>('.service-card')[next]?.focus({ preventScroll: true });
              }}
              onClick={() => {
                setSelection(service.slug);
                setPreview(null);
              }}>
              {art && <img src={art} alt="" loading="lazy" decoding="async" />}
              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{serviceMarks[service.slug] ?? serviceMarks['video-editing']}</svg>
              <span>{service.name}</span>
            </button>
          </li>;
        })}
      </ul>
      <div id="service-description" className="service-description" aria-live={preview?.input === 'pointer' ? 'off' : 'polite'}>
        {displayed && <div className="service-detail" key={displayed.slug}>
          <h3>{displayed.name}</h3>
          <p>{displayed.description}</p>
          <a className="service-detail-link" href={linked ? projectPath(linked) : '#contact'}>
            {linked ? 'See example' : showWork ? 'See video work' : 'Discuss this service'} <span aria-hidden="true">→</span>
          </a>
        </div>}
      </div>
    </div>
  </section>;
}

function Impact() {
  return <section className="paper impact" aria-labelledby="impact-title">
    <div className="shell impact-grid scene-reveal">
      <SectionHeading id="impact-title">Impact</SectionHeading>
      <dl className="metric-list">
        {metrics.map((item, index) => <div className={'metric' + (item.label === 'International Clients' ? ' metric-wide' : '')} key={item.label} style={{ '--index': index } as CSSProperties}>
          <dt>{item.label}</dt><dd><span>{item.display}</span></dd>
        </div>)}
      </dl>
    </div>
  </section>;
}

function Clients() {
  const tracks = useRef<HTMLDivElement>(null);
  useMarqueeRows(tracks);

  return <section className="ink clients" id="clients" aria-labelledby="clients-title">
    <div className="shell clients-grid scene-reveal">
      <SectionHeading id="clients-title">Client collaborations</SectionHeading>
      <div className="client-rows" ref={tracks}>
        {clientRows.map((row, index) => <div className="client-row" data-marquee-row key={index} role="region" aria-label={`Client profiles, row ${index + 1}`} tabIndex={0}>
          <div className="client-track">
            {[false, true].map(copy => <ul key={String(copy)} data-marquee-cycle className={copy ? 'client-list client-list-copy' : 'client-list'} aria-hidden={copy || undefined}>
              {row.map(({ name, avatar, links }) => <li className="client-item" key={links[0]?.url ?? name}>
                <article className="client-card">
                  <div className="client-identity">
                    <div className="client-avatar" aria-hidden="true">
                      {avatar ? <img src={avatar} alt="" width="72" height="72" loading="lazy" decoding="async" /> :
                        name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}
                    </div>
                    <h3>{name}</h3>
                  </div>
                  {links.length > 0 && <div className="client-links">
                    {links.map((link, i) => <a key={link.url} href={link.url} target="_blank" rel="noreferrer"
                      className={i === 0 ? 'client-link client-link-primary' : 'client-link'} tabIndex={copy ? -1 : undefined}
                      aria-label={[name, link.text, link.audience].filter(Boolean).join(', ')}>
                      <span>{link.text}</span>
                      {link.audience && <strong>{link.audience}</strong>}
                      <span className="client-link-arrow" aria-hidden="true">↗</span>
                    </a>)}
                  </div>}
                </article>
              </li>)}
            </ul>)}
          </div>
        </div>)}
      </div>
    </div>
  </section>;
}

function Contact() {
  const { email, subject } = contact;
  const [copyFailed, setCopyFailed] = useState(false);
  const gmailQuery = email && new URLSearchParams({ view: 'cm', fs: '1', to: email, su: subject });

  async function copyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  }

  return <section className="ink contact" id="contact" aria-labelledby="contact-title">
    <RippleDefinitions scene="contact" layers={['title']} />
    <div className="contact-atmosphere" aria-hidden="true">
      <canvas className="contact-water-surface" />
      <span className="contact-reflection" />
    </div>
    <div className="shell contact-grid scene-reveal">
      <p className="eyebrow">Contact</p>
      <div className="contact-title-wrap">
        <h2 id="contact-title">Let’s work together</h2>
        <svg className="contact-trace" viewBox="0 0 800 43" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path pathLength="1" d="M2 34C171 44 485 2 798 9" />
        </svg>
      </div>
      <div className="contact-actions">
        {gmailQuery && <>
          <a className="button button-fill" href={'https://mail.google.com/mail/?' + gmailQuery} target="_blank" rel="noreferrer">
            <span className="mail-icon" aria-hidden="true" /> Open Gmail
          </a>
          <button className="button" type="button" onClick={copyEmail}>{copyFailed ? 'Retry copy' : 'Copy email'}</button>
        </>}
        {inPreview && !email && <p className="preview-label">Email pending confirmation</p>}
        {contactLinks.map(link => <a href={link.url} key={link.url} className="text-link">{link.label}</a>)}
      </div>
    </div>
  </section>;
}

function Home({ onWatch }: { onWatch: WatchProject }) {
  const main = useRef<HTMLElement>(null);
  usePortfolioMotion(main);
  return <>
    <SiteNav home />
    <main className="portfolio-home" id="main" tabIndex={-1} ref={main}>
      <div className="opening">
        <Hero />
        <About />
      </div>
      {journey.length > 0 && <Journey />}
      {services.length > 0 && <Services />}
      {metrics.length > 0 && <Impact />}
      {clientProfiles.length > 0 && <Clients />}
      {featuredProjectVideos.length > 0 && <ProjectShowcase items={featuredProjectVideos} />}
      <Contact />
    </main>
    <Footer home />
  </>;
}

function ProjectPage({ project, onWatch }: { project: Project; onWatch: WatchProject }) {
  const width = Number(project.ratio.split(':')[0]);
  const height = Number(project.ratio.split(':')[1]);
  const next = galleryProjects[galleryProjects.indexOf(project) + 1] ?? galleryProjects.find(item => item !== project);
  const source = externalWatch(project);
  return <>
    <SiteNav />
    <main id="main" tabIndex={-1}>
      <section className="ink project">
        <div className="shell">
          <a className="text-link" href="/">Back to home</a>
          <div className="project-grid">
            <div>
              <p className="eyebrow">{project.preview ? 'Sample case study' : project.relationship ?? 'Selected Work'}</p>
              <h1>{project.title}</h1>
              <p className="work-format">{project.role}{!source && '  /  ' + project.ratio}{project.durationSeconds !== null && '  /  ' + durationLabel(project.durationSeconds)}</p>
              <WatchAction className="button button-fill" project={project} onWatch={onWatch}><PlayIcon /> {source?.label ?? (project.preview ? 'Watch sample' : 'Watch project')}</WatchAction>
            </div>
            <WatchAction className={'work-poster project-poster' + (width < height ? ' is-vertical' : '')} project={project} onWatch={onWatch} style={{ aspectRatio: aspectRatio(project) }} label={'Watch ' + project.title}>
              {project.poster && <img src={project.poster} alt="" width={width * 40} height={height * 40} fetchPriority="high" />}
              <span className="poster-play"><PlayIcon /></span>
            </WatchAction>
          </div>
        </div>
      </section>
      <section className="paper case-notes" aria-labelledby="case-title">
        <div className="shell case-grid">
          <SectionHeading id="case-title">About <em>the cut.</em></SectionHeading>
          <dl>
            {project.brief && <div><dt>Brief</dt><dd>{project.brief}</dd></div>}
            {project.role && <div><dt>Role</dt><dd>{project.role}</dd></div>}
            {project.editingDecision && <div><dt>Editing decision</dt><dd>{project.editingDecision}</dd></div>}
            {project.deliverables && project.deliverables.length > 0 && <div><dt>Deliverables</dt><dd>{project.deliverables.join(' · ')}</dd></div>}
            {project.result && <div><dt>Result</dt><dd>{project.result}</dd></div>}
            {project.credits.length > 0 && <div><dt>Credits</dt><dd>{project.credits.join(' · ')}</dd></div>}
          {project.preview && <div><dt>Credits</dt><dd>Illustrative media created for the website preview.</dd></div>}
          </dl>
          {next && <a className="text-link" href={projectPath(next)}>Next project · {next.title}</a>}
        </div>
      </section>
    </main>
    <Footer />
  </>;
}

function ArchiveLinks({ client, links }: { client: string; links: ArchiveLink[] }) {
  return <ul className="archive-sources">
    {links.map(link => <li key={link.url}>
      <a className="text-link" href={link.url} target="_blank" rel="noreferrer" aria-label={client + ' · ' + link.label + (link.signIn ? ' · Google sign-in required' : '')}>
        {link.label} <span aria-hidden="true">↗</span>
      </a>
      {link.signIn && <small>Google sign-in required</small>}
    </li>)}
  </ul>;
}

function WorkArchivePage() {
  return <>
    <SiteNav />
    <main className="paper work-archive" id="main" tabIndex={-1}>
      <div className="shell">
        <a className="text-link" href="/">Back to home</a>
        <h1>Work archive</h1>
        <p className="archive-intro">Client reels, long-form edits, and project folders from independent work, agency collaborations, and referrals.</p>
        <nav className="archive-nav" aria-label="Archive sections">
          {workArchive.map(group => <a key={group.id} href={'#' + group.id}>{group.title}</a>)}
        </nav>
        {workArchive.map(group => <section className="archive-group" key={group.id} id={group.id} aria-labelledby={group.id + '-title'}>
          <h2 id={group.id + '-title'}>{group.title}</h2>
          <ul className="archive-entries">
            {group.entries.map(entry => {
              const { sources, videos } = archiveEntryMedia(entry);
              return <li key={entry.name}>
                <h3>{entry.name}</h3>
                {entry.context && <p>{entry.context}</p>}
                <ArchiveLinks client={entry.name} links={videos.length <= 1 ? [...sources, ...videos] : sources} />
                {videos.length > 1 && <details className="archive-clips">
                  <summary>{videos.length} videos</summary>
                  <ArchiveLinks client={entry.name} links={videos} />
                </details>}
              </li>;
            })}
          </ul>
        </section>)}
      </div>
    </main>
    <Footer />
  </>;
}

function NotFound() {
  return <><SiteNav /><main className="paper not-found" id="main" tabIndex={-1}><div className="shell"><p className="eyebrow">404</p><h1>Page unavailable.</h1><a className="button" href="/">Back to portfolio</a></div></main><Footer /></>;
}

export function App({ path }: { path: string }) {
  const [watch, setWatch] = useState<{ project: Project; button: HTMLElement; title?: string } | null>(null);
  const project = projectForPath(path);
  const play: WatchProject = (item, button, title) => setWatch({ project: item, button, title });

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    {path === '/' ? <Home onWatch={play} /> : isWorkArchive(path) ? <WorkArchivePage /> : project ? <ProjectPage project={project} onWatch={play} /> : <NotFound />}
    {watch && <VideoDialog
      media={{
        title: watch.title ?? watch.project.title,
        context: watch.project.preview ? 'Sample video' : 'Selected Work',
        src: watch.project.video,
        poster: watch.project.poster,
        ratio: aspectRatio(watch.project),
        captions: watch.project.captions,
        source: watch.project.alternateWatchUrl ? { url: watch.project.alternateWatchUrl, label: 'Watch at source' } : undefined,
      }}
      returnTo={watch.button}
      onClose={() => setWatch(null)}
    />}
  </>;
}
