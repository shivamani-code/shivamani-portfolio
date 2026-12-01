import { useEffect, useRef, type RefObject } from 'react';
import { bindInteractiveSurface } from './heroSurface';

const clampProgress = (value: number) => Math.max(0, Math.min(1, value));

export function usePortfolioMotion(main: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = main.current;
    const opening = page?.querySelector<HTMLElement>('.opening');
    const hero = opening?.querySelector<HTMLElement>('.hero');
    if (!page || !hero || !opening) return;

    const root = document.documentElement;
    const nav = document.querySelector<HTMLElement>('.site-nav');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const contact = page.querySelector<HTMLElement>('.contact');
    const unbindHero = bindInteractiveSurface(hero, preference, 'hero');
    const unbindContact = contact && bindInteractiveSurface(contact, preference, 'contact');
    const scenes = [...page.querySelectorAll<HTMLElement>('.about, .journey-stage, .services, .impact, .clients, .work-stage, .project-showcase, .contact')];
    const pageDestination = window.location.hash.slice(1);
    const revealDestination = ['journey', 'services', 'clients', 'work', 'projects'].includes(pageDestination);
    let frame = 0;
    let introTimer = 0;
    let lastProgress = -1;

    function settleIntro() {
      clearTimeout(introTimer);
      delete root.dataset.startup;
    }

    function finishStartup(event: AnimationEvent) {
      if (event.target === nav && event.animationName === 'startup-page-in') settleIntro();
    }

    function revealScenes(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
      for (const entry of entries) {
        if (!entry.isIntersecting || preference.matches) continue;
        const scene = entry.target.closest<HTMLElement>('.work, .journey') ?? entry.target;
        observer.unobserve(entry.target);
        scene.classList.add('scene-arrived');
      }
    }

    const observer = new IntersectionObserver(revealScenes, { rootMargin: '0px 0px -12% 0px', threshold: .16 });
    const workObserver = new IntersectionObserver(revealScenes, { rootMargin: '0px 0px -8% 0px', threshold: .55 });

    function observeScenes() {
      if (preference.matches) return;
      for (const target of scenes) {
        const section = target.closest('section');
        if (pageDestination && section?.id === pageDestination && !revealDestination) continue;
        const entrance = target.classList.contains('work-stage') && window.innerWidth > 680 ? workObserver : observer;
        entrance.observe(target);
      }
    }

    function updateHandoff() {
      frame = 0;
      if (!hero || !opening || preference.matches) return;
      const box = hero.getBoundingClientRect();
      const distance = (nav?.offsetHeight ?? 0) - box.top;
      const scrollProgress = clampProgress((distance - box.height * .06) / (box.height * .85));
      const progress = scrollProgress * scrollProgress * (3 - 2 * scrollProgress);
      if (progress !== lastProgress) {
        lastProgress = progress;
        opening.style.setProperty('--handoff', progress.toFixed(4));
      }
      if (window.scrollY > 35) settleIntro();
    }

    function queueHandoff() {
      if (!frame) frame = requestAnimationFrame(updateHandoff);
    }

    function onPreferenceChange() {
      settleIntro();
      observer.disconnect();
      workObserver.disconnect();
      if (preference.matches) {
        opening?.style.removeProperty('--handoff');
        page?.querySelectorAll('.scene-arrived').forEach(scene => scene.classList.remove('scene-arrived'));
        lastProgress = -1;
      } else {
        observeScenes();
        queueHandoff();
      }
    }

    nav?.addEventListener('animationend', finishStartup);
    if (root.dataset.startup === 'pending') {
      const portrait = hero.querySelector<HTMLImageElement>('.hero-portrait img');
      const titleFont = document.fonts.load('600 1em "Barlow Condensed"');
      void Promise.allSettled([titleFont, portrait?.decode()]).then(assets => {
        if (root.dataset.startup !== 'pending') return;
        if (window.scrollY >= 20 || preference.matches || assets.some(asset => asset.status === 'rejected')) {
          settleIntro();
          return;
        }
        root.dataset.startup = 'active';
        introTimer = window.setTimeout(settleIntro, 3800);
      });
    }

    if (revealDestination && window.scrollY === 0) {
      document.getElementById(pageDestination)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    observeScenes();
    updateHandoff();
    page.addEventListener('pointerdown', settleIntro);
    page.addEventListener('focusin', settleIntro);
    page.addEventListener('click', settleIntro);
    nav?.addEventListener('pointerdown', settleIntro);
    nav?.addEventListener('focusin', settleIntro);
    window.addEventListener('hashchange', settleIntro);
    preference.addEventListener('change', onPreferenceChange);
    window.addEventListener('scroll', queueHandoff, { passive: true });
    window.addEventListener('resize', queueHandoff);
    window.addEventListener('pagehide', settleIntro);

    return () => {
      settleIntro();
      unbindHero?.();
      unbindContact?.();
      cancelAnimationFrame(frame);
      observer.disconnect();
      workObserver.disconnect();
      page.removeEventListener('pointerdown', settleIntro);
      page.removeEventListener('focusin', settleIntro);
      page.removeEventListener('click', settleIntro);
      nav?.removeEventListener('pointerdown', settleIntro);
      nav?.removeEventListener('focusin', settleIntro);
      nav?.removeEventListener('animationend', finishStartup);
      window.removeEventListener('hashchange', settleIntro);
      preference.removeEventListener('change', onPreferenceChange);
      window.removeEventListener('scroll', queueHandoff);
      window.removeEventListener('resize', queueHandoff);
      window.removeEventListener('pagehide', settleIntro);
    };
  }, [main]);
}

export function useJourneyMotion(
  section: RefObject<HTMLElement | null>,
  track: RefObject<HTMLDivElement | null>,
  count: number,
  setActive: (index: number) => void,
) {
  const move = useRef<(index: number) => void>(() => {});
  useEffect(() => {
    const chapter = section.current;
    const strip = track.current;
    if (!chapter || !strip || count < 2) return;

    const largeViewport = matchMedia('(min-width: 681px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const nav = document.querySelector<HTMLElement>('.site-nav');
    let request = 0;
    let overflow = 0;
    let edgeFade = 0;
    let leftFade = -1;
    let rightFade = -1;
    let travel = 0;
    let lastIndex = -1;
    let followScroll = true;
    let resumeFollow = 0;

    function syncEdgeFades() {
      if (!strip) return;
      const offset = strip.scrollLeft;
      const left = Math.min(edgeFade, Math.max(0, offset - 2));
      const right = Math.min(edgeFade, Math.max(0, overflow - offset - 2));
      if (left !== leftFade) {
        leftFade = left;
        strip.style.setProperty('--journey-fade-left', left + 'px');
      }
      if (right !== rightFade) {
        rightFade = right;
        strip.style.setProperty('--journey-fade-right', right + 'px');
      }
    }

    function syncScroll() {
      request = 0;
      if (!chapter || !strip || travel === 0) return;
      const stickyTop = nav?.offsetHeight ?? 0;
      const bounds = chapter.getBoundingClientRect();
      const progress = clampProgress((stickyTop - bounds.top) / travel);
      strip.scrollLeft = progress * overflow;
      syncEdgeFades();
      chapter.style.setProperty('--journey-progress', progress.toFixed(4));
      const index = Math.round(progress * (count - 1));
      if (followScroll && index !== lastIndex) {
        setActive(index);
        lastIndex = index;
      }
    }

    function queueScroll() {
      if (!request) request = requestAnimationFrame(syncScroll);
    }

    function measure() {
      if (!chapter || !strip) return;
      const width = strip.clientWidth;
      overflow = Math.max(0, strip.scrollWidth - width);
      edgeFade = Math.min(148, width * .12);
      syncEdgeFades();
      const pin = largeViewport.matches && overflow > 28;
      travel = pin ? Math.max(560, Math.min(1030, overflow * 1.65)) : 0;
      chapter.classList.toggle('is-pinned', pin);
      chapter.style.setProperty('--journey-travel', travel + 'px');
      if (pin) queueScroll();
      else chapter.style.removeProperty('--journey-progress');
    }

    move.current = index => {
      if (travel && chapter.isConnected) {
        const stickyTop = nav?.offsetHeight ?? 0;
        const pageTop = window.scrollY + chapter.getBoundingClientRect().top - stickyTop;
        followScroll = false;
        lastIndex = index;
        clearTimeout(resumeFollow);
        window.scrollTo({ top: pageTop + index / (count - 1) * travel, behavior: 'smooth' });
        resumeFollow = window.setTimeout(() => {
          followScroll = true;
          queueScroll();
        }, 800);
        return;
      }
      if (strip.scrollWidth <= strip.clientWidth + 1) return;
      const tile = strip.querySelectorAll<HTMLLIElement>('.journey-item')[index];
      if (tile) strip.scrollTo({ left: tile.offsetLeft - (strip.clientWidth - tile.offsetWidth) / 2, behavior: reduced.matches ? 'instant' : 'smooth' });
    };

    const size = new ResizeObserver(measure);
    size.observe(strip);
    measure();
    largeViewport.addEventListener('change', measure);
    strip.addEventListener('scroll', syncEdgeFades, { passive: true });
    window.addEventListener('scroll', queueScroll, { passive: true });
    return () => {
      size.disconnect();
      cancelAnimationFrame(request);
      clearTimeout(resumeFollow);
      largeViewport.removeEventListener('change', measure);
      strip.removeEventListener('scroll', syncEdgeFades);
      window.removeEventListener('scroll', queueScroll);
      move.current = () => {};
    };
  }, [section, track, count, setActive]);

  return (index: number) => move.current(index);
}

export function useMarqueeRows(tracks: RefObject<HTMLDivElement | null>, paused = false) {
  useEffect(() => {
    const viewport = tracks.current;
    if (!viewport) return;

    const rows = [...viewport.querySelectorAll<HTMLElement>('[data-marquee-row]')].flatMap((node, index) => {
      const firstList = node.querySelector<HTMLElement>('[data-marquee-cycle]');
      if (!firstList) return [];
      return [{
        node, firstList, speed: index % 2 ? -38 : 44, period: 0, visible: false, hasEntered: false,
        position: node.scrollLeft, lastOffset: node.scrollLeft, touching: false, resumeAt: 0,
      }];
    });
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia('(hover: hover)');
    const visibleThreshold = .6;
    const openingHold = 1800;
    let previous = 0;
    let frame = 0;

    function measure() {
      for (const row of rows) {
        const width = row.firstList.getBoundingClientRect().width;
        row.period = width > row.node.clientWidth ? width : 0;
        row.node.toggleAttribute('data-looping', row.period > 0);
      }
    }

    function schedule() {
      if (!frame && !paused && rows.some(row => row.visible) && !motion.matches) frame = requestAnimationFrame(animate);
    }

    function animate(now: number) {
      frame = 0;
      const elapsed = previous ? Math.min((now - previous) / 1000, .05) : 0;
      previous = now;
      for (const row of rows) {
        if (!row.visible) continue;
        const offset = row.node.scrollLeft;
        // Native swipes, scrollbar gestures and keyboard focus can move the same track.
        if (offset !== row.lastOffset) {
          row.position = row.lastOffset = offset;
          row.resumeAt = Math.max(row.resumeAt, now + 1300);
        }
        if (!row.period || !elapsed || row.touching || now < row.resumeAt ||
          row.node.contains(document.activeElement) || (hover.matches && row.node.matches(':hover'))) continue;

        row.position = (row.position + row.speed * elapsed + row.period) % row.period;
        row.node.scrollLeft = row.position;
        row.lastOffset = row.node.scrollLeft;
      }
      schedule();
    }

    function updatePlayback() {
      if (!rows.some(row => row.visible) || motion.matches) {
        cancelAnimationFrame(frame);
        frame = previous = 0;
      }
      schedule();
    }

    const resize = new ResizeObserver(measure);
    const touchListeners = rows.map(row => {
      resize.observe(row.node);
      resize.observe(row.firstList);
      const start = (event: PointerEvent) => { if (event.pointerType === 'touch') row.touching = true; };
      const end = (event: PointerEvent) => {
        if (event.pointerType !== 'touch') return;
        row.touching = false;
        row.resumeAt = Math.max(row.resumeAt, performance.now() + 1300);
      };
      row.node.addEventListener('pointerdown', start, { passive: true });
      row.node.addEventListener('pointerup', end, { passive: true });
      row.node.addEventListener('pointercancel', end, { passive: true });
      return () => {
        row.node.removeEventListener('pointerdown', start);
        row.node.removeEventListener('pointerup', end);
        row.node.removeEventListener('pointercancel', end);
      };
    });
    const intersection = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const row = rows.find(track => track.node === entry.target);
        if (!row) continue;
        row.visible = entry.intersectionRatio >= visibleThreshold;
        if (row.visible && !row.hasEntered) {
          row.hasEntered = true;
          row.resumeAt = Math.max(row.resumeAt, performance.now() + openingHold);
        }
      }
      updatePlayback();
    }, { threshold: visibleThreshold });
    const onMotionChange = () => {
      measure();
      updatePlayback();
    };
    measure();
    rows.forEach(row => intersection.observe(row.node));
    motion.addEventListener('change', onMotionChange);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', onMotionChange);
      intersection.disconnect();
      resize.disconnect();
      touchListeners.forEach(remove => remove());
    };
  }, [tracks, paused]);
}
