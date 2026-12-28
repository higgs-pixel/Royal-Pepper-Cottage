import { gsap, useScene } from '../lib/motion.js';
import { HOTEL } from '../../../shared/hotel.js';
import { Pic } from './Pics.jsx';
// Six places, nearest first. On a computer each photograph wipes over the last as you scroll.
export default function Places() {
  const list = [...HOTEL.places].sort((a, b) => a.km - b.km);
  const ref = useScene((_, el) => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const pics = gsap.utils.toArray('.shot', el), words = gsap.utils.toArray('.say', el), n = pics.length, km = el.querySelector('.km b'), o = { v: list[0].km };
      gsap.set(words.slice(1), { autoAlpha: 0, y: 60 }); gsap.set(pics.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: 1 }, scrollTrigger: { trigger: el.querySelector('.reel'), start: 'top top', end: () => '+=' + n * innerHeight * 0.75, pin: true, scrub: 0.5, invalidateOnRefresh: true } });
      for (let i = 1; i < n; i++) { const t = i * 1.7 - 0.7; tl.to(pics[i], { clipPath: 'inset(0% 0% 0% 0%)' }, t).fromTo(pics[i].querySelector('img') || pics[i], { scale: 1.3 }, { scale: 1 }, t).to(pics[i - 1], { yPercent: -12 }, t).to(words[i - 1], { autoAlpha: 0, y: -60, duration: 0.5 }, t).to(words[i], { autoAlpha: 1, y: 0, duration: 0.55 }, t + 0.45).to(o, { v: list[i].km, onUpdate: () => { km.textContent = o.v % 1 ? o.v.toFixed(1).replace('.0', '') : o.v; } }, t); }
      tl.fromTo('.track-line i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: (n - 1) * 1.7 }, 0).to({}, { duration: 0.6 });
    });
    mm.add('(max-width: 899px)', () => { gsap.utils.toArray('.shot', el).forEach((s) => gsap.fromTo(s, { clipPath: 'inset(14% 8% 14% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: s, start: 'top 95%', end: 'top 45%', scrub: true } })); });
  }, []);
  if (!list.length) return null;
  return (
    <section id="nearby" className="nearby" ref={ref}>
      <div className="intro"><h2>A short drive from the gate</h2><p>Six places worth the petrol, nearest first. Distances are from the cottage.</p></div>
      <div className="reel">
        <div className="km" aria-hidden="true"><b>{list[0].km}</b> km</div><div className="track-line" aria-hidden="true"><i /></div>
        {list.map((p) => <article key={p.name + p.km}><div className="shot"><Pic src={p.photo.src} alt={p.name} width={p.photo.w} height={p.photo.h} /></div><div className="say"><h3>{p.name}</h3><p className="far">{p.km} km away</p><p>{p.text}</p>{p.credit && <p className="credit">Photo: {p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer">{p.credit}</a> : p.credit}</p>}</div></article>)}
      </div>
    </section>
  );
}
