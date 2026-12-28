import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, calm, phone, goTo, holdScroll } from '../lib/motion.js';
import { tier, Q, forced } from '../lib/quality.js';
import { setSound, mix } from '../lib/sound.js';
import { HOTEL } from '../../../shared/hotel.js';
import Logo, { Title } from './Brand.jsx';
import outside from '../stills/outside.webp';
import living from '../stills/living.webp';
import bedroom from '../stills/bedroom.webp';
import garden from '../stills/garden.webp';

// Captions, placed along the shot. in/out are positions from 0 (bottom of the hill) to 1 (the balcony at night).
const PLACE = [
  { at: [0.1, 0.13, 0.19, 0.215] }, { at: [0.33, 0.35, 0.385, 0.4] },
  { at: [0.6, 0.64, 0.71, 0.73], still: living, alt: '3D model of the living room with its orange patterned wall and rust sofas' },
  { at: [0.82, 0.855, 0.9, 0.92], still: bedroom, alt: '3D model of the teal bedroom with a dark wood bed' },
  { at: [0.95, 0.975, 2, 3], still: garden, alt: '3D model of the garden at night with a campfire' },
];
const Words = ({ children }) => children.split(' ').map((w, i) => <span className="w" key={i}><span>{w}</span></span>);
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const still = calm || tier === 'flat';
export default function Film({ engineRef, onReady, onLost }) {
  const CAPTIONS = PLACE.map((p, i) => ({ ...p, ...(i || p.still ? {} : { still: outside, alt: '3D model of the cottage lit up at night' }), ...HOTEL.captions[i] }));
  const root = useRef(null), canvas = useRef(null), load = useRef(null);
  const [state, setState] = useState(still ? 'flat' : 'loading'), [sound, sound_] = useState(false);

  useEffect(() => {
    if (still) { onReady(); return; }
    let dead = false, tick, tl, watch, sizes;
    const cv = canvas.current;
    // give up on the film and show the still pictures: too slow to load, too slow to draw, or the graphics chip let go
    const giveUp = () => {
      if (dead) return;
      dead = true; clearTimeout(watch); sizes?.disconnect(); tick && gsap.ticker.remove(tick); tl?.revert(); setSound(false);
      const e = engineRef.current; engineRef.current = null; e?.dispose();
      kept.current = { y: scrollY, h: root.current.offsetHeight };
      holdScroll(false); setState('flat'); onLost(); onReady();
    };
    const lost = (e) => { e.preventDefault(); giveUp(); };
    cv.addEventListener('webglcontextlost', lost);
    holdScroll(true); scrollTo(0, 0);
    const began = performance.now(), LIMIT = 15000;
    watch = setTimeout(giveUp, LIMIT);
    const step = (k) => { if (!forced && performance.now() - began > LIMIT) giveUp(); if (dead) throw new Error('film abandoned'); gsap.to(load.current, { scaleX: k, duration: 0.6, ease: 'power2.out' }); };
    (async () => {
      try {
        const { createEngine } = await import('../three/engine.js');
        await document.fonts.load('700 84px "Cinzel Decorative"').catch(() => {}); // the rooftop sign is painted once
        const eng = await createEngine(cv, { onStep: step });
        if (dead) { eng.dispose(); return; }
        engineRef.current = eng;
        const el = root.current; tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
        tl.set({}, {}, 1);
        tl.to('.title-card', { autoAlpha: 0, scale: 1.12, ...(tier === 'high' && { filter: 'blur(10px)' }), duration: 0.045 }, 0.015);
        CAPTIONS.forEach((c, i) => {
          const q = `.cap-${i}`, [a, b, o, z] = c.at;
          tl.fromTo(`${q} .w>span`, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: (b - a) * 0.7, stagger: ((b - a) * 0.3) / 4, ease: 'power3.out' }, a);
          tl.fromTo(`${q} p`, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: (b - a) * 0.6 }, a + (b - a) * 0.4);
          if (z <= 1) tl.to(q, { autoAlpha: 0, y: -50, duration: z - o }, o);
        });
        tl.to('.bar', { scaleY: 0, duration: 0.02 }, 0.98);
        let P = 0, mx = 0, my = 0, tx = 0, ty = 0, last = 0, frames = 0, spent = 0;
        let w = cv.clientWidth, h = cv.clientHeight;
        sizes = new ResizeObserver(() => { w = cv.clientWidth; h = cv.clientHeight; last = 0; }); sizes.observe(cv);
        const move = (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = 1 - (e.clientY / innerHeight) * 2; };
        if (!phone) addEventListener('pointermove', move, { passive: true });
        const t0 = performance.now();
        tick = (time, dt) => {
          const r = el.getBoundingClientRect(); eng.filmOn = r.bottom > 0;
          if (!eng.filmOn || document.hidden) return;
          const goal = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
          P += (goal - P) * (1 - Math.exp(-dt / 170)); if (Math.abs(goal - P) < 0.0001) P = goal;
          mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
          // judge speed over about a second and a half, then draw less if frames are late
          if (dt < 1000) { spent += dt; frames++; }
          if (spent > 1500) { if (spent / frames > 28) eng.slower(); spent = frames = 0; }
          if (time - last < 1 / (P === goal ? Math.min(30, Q.fps * 0.66) : Q.fps) - 0.004) return; last = time;
          tl.progress(P); eng.size(w, h);
          eng.film(P, (performance.now() - t0) / 1000, mx, my);
mix(0.5 * (1 - smooth(0.41, 0.47, P)) + 0.16 * smooth(0.93, 0.98, P), Math.max(1 - smooth(0.38, 0.44, P), smooth(0.92, 0.98, P)), 0.5 * smooth(0.93, 0.98, P));
        };
        eng.size(w, h);
        // try real frames behind the loader (both scenes, so nothing is uploaded mid-scroll)
        let ms = eng.bench();
        if (ms > 80) while (eng.slower()); // far too slow: go straight to the lightest picture, without timing each step
        else while (ms > 30 && eng.slower()) ms = eng.bench();
        if (ms > 80) ms = eng.bench();
        if (ms > 110 && !forced) { giveUp(); return; }
        eng.film(0, 0, 0, 0);
        step(1); await new Promise((r) => setTimeout(r, 650)); if (dead) return;
        clearTimeout(watch); setState('ready'); holdScroll(false); onReady(); gsap.ticker.add(tick);
        gsap.fromTo('.title-card .ch', { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.5, stagger: 0.035, ease: 'expo.out', delay: 0.5 });
        gsap.fromTo('.title-card .sub', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1.2, delay: 1.7 });
        gsap.fromTo('.bar', { scaleY: 5 }, { scaleY: 1, duration: 2.2, ease: 'expo.inOut' });
      } catch (e) { if (!dead) { console.error(e); giveUp(); } }
    })();
    return () => { dead = true; clearTimeout(watch); sizes?.disconnect(); cv.removeEventListener('webglcontextlost', lost); tick && gsap.ticker.remove(tick); holdScroll(false); };
  }, []);
  useEffect(() => setSound(sound), [sound]);
  // if the film is dropped part way, the page gets shorter: keep the visitor where they were
  const kept = useRef(null);
  useLayoutEffect(() => {
    const k = kept.current; if (state !== 'flat' || !k) return;
    scrollTo(0, k.y > k.h - innerHeight ? k.y - (k.h - root.current.offsetHeight) : 0); ScrollTrigger.refresh();
  }, [state]);

  const flat = state === 'flat';
  return (
    <section id="top" ref={root} className={'film' + (flat ? ' flat' : '')} aria-label="A drive up to the cottage and a walk through it">
      <div className="pin">
        {!flat && <canvas ref={canvas} aria-hidden="true" />}
        <div className="title-card">
          <Title />
          <p className="sub">Bend twenty, Yercaud{!flat && '. Scroll to drive up.'}</p>
        </div>
        {CAPTIONS.map((c, i) => <div key={i} className={`cap cap-${i}`}>{flat && c.still && <img src={c.still} alt={c.alt} loading="lazy" decoding="async" />}<h2><Words>{c.title}</Words></h2><p>{c.text}</p></div>)}
        {!flat && <>
          <button className="sound" aria-pressed={sound} onClick={() => sound_(!sound)}><i className={sound ? 'on' : ''}><u /><u /><u /></i>{sound ? 'Sound on' : 'Sound off'}</button>
          <button className="skip" onClick={() => goTo('#rooms')}>Skip the film</button>
          <div className="bar t" /><div className="bar b" />
          <div className={'loader ' + state} role="status"><p><Logo /><i><b ref={load} /></i></p></div>
        </>}
      </div>
    </section>
  );
}
