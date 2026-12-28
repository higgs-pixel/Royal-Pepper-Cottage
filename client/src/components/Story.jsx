import { gsap, useScene, goTo } from '../lib/motion.js';
import { HOTEL } from '../../../shared/hotel.js';
import outside from '../stills/outside.webp';
export function Statement() {
  const ref = useScene((_, el) => { gsap.fromTo(el.querySelectorAll('span'), { opacity: 0.13 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 55%', scrub: true } }); }, []);
  return <section className="state"><p ref={ref}>{HOTEL.statement.split(' ').map((w, i) => <span key={i}>{w} </span>)}</p></section>;
}
export function Credits() {
  const ref = useScene((_, el) => { gsap.from(el.querySelectorAll('.stats b'), { yPercent: 60, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 70%' } }); gsap.utils.toArray('dl>div', el).forEach((d) => { gsap.from(d.children[0], { xPercent: -28, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: d, start: 'top 98%', end: 'top 72%', scrub: true } }); gsap.from(d.children[1], { xPercent: 28, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: d, start: 'top 98%', end: 'top 72%', scrub: true } }); }); }, []);
  return <section className="credits" ref={ref}>{HOTEL.stats.length > 0 && <ul className="stats">{HOTEL.stats.map((x, i) => <li key={i}><b>{x.value}</b>{x.label}</li>)}</ul>}<h2>Everyone gets</h2><dl>{HOTEL.facilities.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl></section>;
}
export function Find() {
  const ref = useScene((_, el) => { gsap.fromTo(el.querySelector('img'), { yPercent: -12, scale: 1.18 }, { yPercent: 8, scale: 1.04, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); }, []);
  return <section id="find" className="find" ref={ref}><img src={outside} alt="" /><div><h2>Count the bends. Stop at twenty.</h2><p>{HOTEL.address}. It’s about 1 km from Yercaud centre and about 32 km from Salem Junction.</p><a className="btn" href={HOTEL.maps} target="_blank" rel="noopener noreferrer">Open in Google Maps</a></div></section>;
}
export const Ask = () => <section className="ask"><h2>Before you drive up</h2><div>{HOTEL.questions.map(({ q, a }) => <details key={q} name="ask"><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
export function Finale() {
  const ref = useScene((_, el) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 45%', end: 'bottom bottom', scrub: 0.5 } });
    tl.fromTo('.drape.l', { xPercent: -88 }, { xPercent: 0, ease: 'power1.inOut' }, 0).fromTo('.drape.r', { xPercent: 88 }, { xPercent: 0, ease: 'power1.inOut' }, 0).fromTo('.c', { scale: 0.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'none' }, 0.25);
  }, []);
  return <section className="finale" ref={ref}><img src={outside} alt="" /><div className="drape l" aria-hidden="true" /><div className="drape r" aria-hidden="true" /><div className="c"><h2>Good night</h2><p>We’ll leave a light on at bend twenty.</p><button className="btn" onClick={() => goTo('#book')}>Choose your dates</button></div></section>;
}
