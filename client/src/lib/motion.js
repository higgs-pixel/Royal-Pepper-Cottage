import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { tier } from './quality.js';
import { useLayoutEffect, useRef } from 'react';
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) document.documentElement.classList.add('calm');
export const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
let lenis;
export function startScroll() {
  // the browser's own scrolling is the smoothest on weak devices
  if (calm || tier === 'low' || tier === 'flat') return () => {};
  lenis = new Lenis({ lerp: 0.1, anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
}
export const holdScroll = (on) => { document.documentElement.classList.toggle('held', on); lenis?.[on ? 'stop' : 'start'](); };
export function goTo(sel) {
  const el = document.querySelector(sel); if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY - (sel === '#top' ? 0 : 88);
  // long jumps cut straight there, so nobody waits through the whole film
  lenis && Math.abs(y - scrollY) < innerHeight * 4 ? lenis.scrollTo(y, { duration: 1.3 }) : lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
}
// Run GSAP set-up scoped to a section; skipped when the visitor prefers less motion
export function useScene(setup, deps = []) {
  const ref = useRef(null);
  useLayoutEffect(() => { if (calm) return; const c = gsap.context((self) => setup(self, ref.current), ref); return () => c.revert(); }, deps);
  return ref;
}
