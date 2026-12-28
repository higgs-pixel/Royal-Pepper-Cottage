import { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useScene } from '../lib/motion.js';
import { HOTEL } from '../../../shared/hotel.js';
import { Pic, Lightbox } from './Pics.jsx';
export default function Photos() {
  const [gone, setGone] = useState([]), box = useRef(null);
  const list = HOTEL.grounds.map((g) => ({ ...g.photo, caption: g.caption })).filter((p) => !gone.includes(p.src)), rows = list.length > 3 ? [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2)] : [list];
  const ref = useScene((_, el) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 70%', end: 'top 8%', scrub: 0.5 } });
    tl.fromTo('.drape.l', { xPercent: 0 }, { xPercent: -97, ease: 'power1.inOut' }, 0).fromTo('.drape.r', { xPercent: 0 }, { xPercent: 97, ease: 'power1.inOut' }, 0).fromTo('.wall', { scale: 0.88, opacity: 0.35 }, { scale: 1, opacity: 1, ease: 'none' }, 0);
    gsap.utils.toArray('.row', el).forEach((r, i) => { const d = () => Math.max(0, r.scrollWidth - innerWidth) + 60; gsap.fromTo(r, { x: () => (i % 2 ? -d() : 0) }, { x: () => (i % 2 ? 0 : -d()), ease: 'none', scrollTrigger: { trigger: el, start: 'top 70%', end: 'bottom 20%', scrub: 0.8, invalidateOnRefresh: true } }); });
    ScrollTrigger.refresh();
  }, [list.length]);
  if (!HOTEL.grounds.length) return null;
  return (
    <section id="photos" className="photos" ref={ref}>
      <div className="intro"><h2>Outside, for real</h2><p>{list.length ? 'The cottage, the garden and the campfire lawn.' : 'The hotel’s photographs need an internet connection.'}</p></div>
      <div className="wall">{rows.map((r, i) => <div className="row" key={i}>{r.map((p) => <button className="frame" key={p.src} style={{ aspectRatio: `${p.w}/${p.h}` }} onClick={() => box.current.open(list.indexOf(p))} aria-label={`Open photo${p.caption ? ': ' + p.caption : ''}`}><Pic src={p.src} alt={p.caption} onGone={() => setGone((g) => [...g, p.src])} /></button>)}</div>)}</div>
      <div className="drape l" aria-hidden="true" /><div className="drape r" aria-hidden="true" />
      <Lightbox list={list} ref={box} />
    </section>
  );
}
