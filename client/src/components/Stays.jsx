import { gsap, useScene } from '../lib/motion.js';
import { HOTEL } from '../../../shared/hotel.js';
import { inr } from '../lib/api.js';
import living from '../stills/living.webp';
import bedroom from '../stills/bedroom.webp';
import { Pic } from './Pics.jsx';
const bedsOf = (s) => [...Array(s.doubleBeds).fill('Double bed'), ...Array(s.sofaBeds).fill('Sofa bed')].slice(0, 6);
const Bed = ({ kind }) => <svg viewBox="0 0 60 36" role="img" aria-label={kind}>{kind === 'Sofa bed' ? <path d="M6 34V20a5 5 0 0 1 5-5h3V9a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v6h3a5 5 0 0 1 5 5v14M14 15v9h32v-9M30 4v20M6 29h48" /> : <path d="M4 34V6M56 34V6M4 10h52M4 28h52M4 20h52M10 20v-3a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3M32 20v-3a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3" />}</svg>;
export default function Stays({ onPick }) {
  const ref = useScene((_, el) => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const track = el.querySelector('.track'), dist = () => track.scrollWidth - innerWidth;
      const run = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + dist() * 1.15, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.utils.toArray('.stay', el).forEach((s) => {
        gsap.fromTo(s.querySelector('img'), { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: run, start: 'left right', end: 'right left', scrub: true } });
        gsap.from(s.querySelectorAll('h3, .beds, .about, .price'), { y: 70, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: s, containerAnimation: run, start: 'left 62%', toggleActions: 'play none none reverse' } });
      });
    });
    mm.add('(max-width: 899px)', () => { gsap.utils.toArray('.stay img', el).forEach((i) => gsap.fromTo(i, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: i, start: 'top bottom', end: 'bottom top', scrub: true } })); });
  }, []);
  return (
    <section id="stays" className="stays" ref={ref}><div className="track">
      <div className="lead"><h2>{['One way', 'Two ways', 'Three ways', 'Four ways', 'Five ways'][HOTEL.stays.length - 1] || 'Many ways'} to stay</h2><p>Choose by the beds you need.</p></div>
      {HOTEL.stays.map((s, i) => (
        <article className="stay" key={s.id}>
          <div className="pic"><Pic src={s.photo.src} fallback={i === 2 ? living : bedroom} alt={'Photograph from the ' + s.name} /></div>
          <div className="info"><h3>{s.name}</h3>
            <div className="beds"><div>{bedsOf(s).map((b, k) => <Bed kind={b} key={k} />)}</div><p>{s.bedText}. {s.size && s.size + ', '}{s.size ? 'sleeps' : 'Sleeps'} up to {s.max}.</p></div>
            <p className="about">{s.note}</p>
            <div className="price"><p><b>{inr(s.rate)}</b> a night{!HOTEL.live && <small>Sample rate</small>}</p><button className="btn" onClick={() => onPick(s.id)}>Choose dates</button></div>
          </div>
        </article>))}
    </div></section>
  );
}
