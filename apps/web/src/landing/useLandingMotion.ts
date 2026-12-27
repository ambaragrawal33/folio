import { useEffect, useRef, useState } from 'react';

export function useLandingMotion() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const motion = !paused && !reduced;
    const html = document.documentElement;
    const previousScroll = html.style.scrollBehavior;
    html.style.scrollBehavior = motion ? 'smooth' : 'auto';
    let frame = 0;
    const update = () => {
      frame = 0;
      if (document.hidden || !motion) return;
      const preview = element.querySelector<HTMLElement>('[data-product-stage]');
      if (preview) {
        const rect = preview.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (innerHeight - rect.top) / innerHeight));
        element.style.setProperty('--product-tilt', `${(1 - progress) * 7}deg`);
        element.style.setProperty('--product-rise', `${(1 - progress) * 32}px`);
      }
      element.style.setProperty('--orbit-shift', `${Math.min(window.scrollY, 1000) * 0.12}px`);
    };
    const schedule = () => {
      if (!frame && !document.hidden && motion) frame = requestAnimationFrame(update);
    };
    const visibility = () => {
      element.dataset['hidden'] = String(document.hidden);
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    };
    const reveals = element.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer =
      motion && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries)
                if (entry.isIntersecting) {
                  entry.target.classList.add('is-visible');
                  observer?.unobserve(entry.target);
                }
            },
            { threshold: 0.12 },
          )
        : null;
    if (observer) {
      reveals.forEach((node) => observer.observe(node));
      element.classList.add('motion-ready');
    } else reveals.forEach((node) => node.classList.add('is-visible'));
    if (motion) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      document.addEventListener('visibilitychange', visibility);
      visibility();
      schedule();
    } else {
      element.style.setProperty('--product-tilt', '0deg');
      element.style.setProperty('--product-rise', '0px');
      element.style.setProperty('--orbit-shift', '0px');
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', visibility);
      element.classList.remove('motion-ready');
      html.style.scrollBehavior = previousScroll;
    };
  }, [paused, reduced]);
  return { root, paused, reduced, toggle: () => setPaused((p) => !p) };
}
