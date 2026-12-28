import { useEffect, useRef, useState } from 'react';
import { gsap, calm, useScene } from '../lib/motion.js';
import { tier, Q } from '../lib/quality.js';
import { HOTEL } from '../../../shared/hotel.js';
import { Pic, Lightbox } from './Pics.jsx';
import living from '../stills/living.webp';
const ROOMS = [['living', 'Living room', 2.6], ['bedroom', 'Bedroom', 1.9], ['garden', 'Garden', 1.1]], TIMES = [['Morning', 0.2], ['Evening', 1], ['Night', 1.9]];
export default function Rooms({ engineRef, ready }) {
  const cv = useRef(null), box = useRef(null), [gone, setGone] = useState([]), s = useRef({ room: 'living', yaw: 0, pitch: 0, open: 1, openT: 1, time: 0.2, timeT: 0.2, vy: 0, dirty: true, drag: null });
  const [room, setRoom] = useState('living'), [time, setTime] = useState('Morning'), [open, setOpen] = useState(true), [used, setUsed] = useState(false);
  const pics = HOTEL.rooms.map((r) => ({ ...r.photo, caption: r.caption })).filter((p) => !gone.includes(p.src));
  const has3d = ready && !!engineRef.current;
  const root = useScene((_, el) => { gsap.fromTo(el.querySelector('.view'), { clipPath: 'inset(0% 24% 0% 24%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el.querySelector('.view'), start: 'top 95%', end: 'top 25%', scrub: true } });
    gsap.matchMedia().add('(min-width: 900px)', () => { gsap.utils.toArray('.real button', el).forEach((b, i) => gsap.from(b, { y: 90 + (i % 3) * 50, ease: 'none', scrollTrigger: { trigger: b.parentElement, start: 'top bottom', end: 'top 35%', scrub: 0.6 } })); }); }, []);
  const turn = (a, b) => { const v = s.current, l = ROOMS.find((r) => r[0] === v.room)[2]; v.yaw = Math.min(l, Math.max(-l, v.yaw + a)); v.pitch = Math.min(0.42, Math.max(-0.42, v.pitch + b)); v.dirty = true; };
  useEffect(() => {
    if (!has3d) return;
    const eng = engineRef.current, c = cv.current, g = c.getContext('2d'); let last = 0, first = true;
    const paint = (t) => {
      const v = s.current, w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, Q.dpr); if (!w) return;
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      eng.size(w, h); eng.look(v.room, v.yaw, v.pitch, v.open, v.time, t); g.drawImage(eng.canvas, 0, 0, c.width, c.height); v.dirty = false;
    };
    const tick = (t) => {
      const r = c.getBoundingClientRect(); if (eng.filmOn || document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      const v = s.current; v.open += (v.openT - v.open) * (calm ? 1 : 0.06); v.time += (v.timeT - v.time) * (calm ? 1 : 0.045);
      if (!v.drag && Math.abs(v.vy) > 0.0004) { turn(v.vy, 0); v.vy *= 0.93; }
      const busy = v.dirty || first || Math.abs(v.openT - v.open) > 0.002 || Math.abs(v.timeT - v.time) > 0.004;
      if (!busy && (calm || tier === 'low' || t - last < 1 / 15)) return; last = t; first = false; paint(t);
    };
    const re = () => { s.current.dirty = true; };
    gsap.ticker.add(tick); addEventListener('resize', re);
    return () => { gsap.ticker.remove(tick); removeEventListener('resize', re); };
  }, [has3d]);
  const down = (e) => { s.current.drag = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); setUsed(true); };
  const move = (e) => { const d = s.current.drag; if (!d) return; const x = (e.clientX - d[0]) * 0.0042; turn(x, e.pointerType === 'touch' ? 0 : (e.clientY - d[1]) * 0.003); s.current.vy = x; s.current.drag = [e.clientX, e.clientY]; };
  const up = () => { s.current.drag = null; };
  const key = (e) => { const m = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (m) { e.preventDefault(); turn(...m); } };
  return (
    <section id="rooms" className="rooms" ref={root}>
      <div className="intro"><h2>Step into the rooms</h2><p>A 3D model made from the hotel’s own photographs. Turn it, change the hour, draw the curtains.</p></div>
      <div className="view">
        {has3d ? <canvas ref={cv} style={{ background: `url(${living}) center/cover` }} tabIndex={0} role="img" aria-label={`${ROOMS.find((r) => r[0] === room)[1]} in 3D. Use the arrow keys to look around.`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} /> : <img src={living} alt="3D model of the living room" />}
        {has3d && !used && <span className="hint">Drag to look around</span>}
      </div>
      {has3d && <div className="tools">
        <div role="group" aria-label="Room">{ROOMS.map(([k, l]) => <button key={k} aria-pressed={room === k} onClick={() => { Object.assign(s.current, { room: k, yaw: 0, pitch: 0, vy: 0, dirty: true }); setRoom(k); }}>{l}</button>)}</div>
        <div role="group" aria-label="Time of day">{TIMES.map(([l, v]) => <button key={l} aria-pressed={time === l} onClick={() => { s.current.timeT = v; s.current.dirty = true; setTime(l); }}>{l}</button>)}</div>
        {room !== 'garden' && <button className="btn" onClick={() => { s.current.openT = open ? 0 : 1; setOpen(!open); }}>{open ? 'Close the curtains' : 'Open the curtains'}</button>}
      </div>}
      {pics.length > 0 && <><h3 className="realh">And in photographs</h3><div className="real">{pics.map((p, i) => <button key={p.src} onClick={() => box.current.open(i)} aria-label={'Open photo: ' + p.caption}><Pic src={p.src} width={p.w} height={p.h} alt={p.caption} onGone={() => setGone((g) => [...g, p.src])} /><span>{p.caption}</span></button>)}</div></>}
      <Lightbox list={pics} ref={box} />
    </section>
  );
}
