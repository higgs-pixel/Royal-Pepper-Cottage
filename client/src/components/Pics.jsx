import { useImperativeHandle, useRef, useState } from 'react';
import { holdScroll } from '../lib/motion.js';
// A photograph that falls back to something else, or disappears, if it can't load
export function Pic({ src, fallback, onGone, ...rest }) {
  const [bad, setBad] = useState(false);
  if (bad && !fallback) return null;
  return <img src={bad ? fallback : src} referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => { if (!bad) { setBad(true); onGone?.(); } }} {...rest} />;
}
export function Lightbox({ list, ref }) {
  const dlg = useRef(null), [at, setAt] = useState(0), n = list.length, p = list[at], step = (k) => setAt((a) => (a + k + n) % n);
  useImperativeHandle(ref, () => ({ open(i) { setAt(i); dlg.current.showModal(); holdScroll(true); } }));
  return <dialog ref={dlg} className="light" onClose={() => holdScroll(false)} onClick={(e) => e.target === dlg.current && dlg.current.close()} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>{p && <><img key={p.src} src={p.src} alt={p.caption} referrerPolicy="no-referrer" /><div><p>{p.caption}</p>{n > 1 && <><button onClick={() => step(-1)}>Previous</button><button onClick={() => step(1)}>Next</button></>}<button onClick={() => dlg.current.close()}>Close</button></div></>}</dialog>;
}
