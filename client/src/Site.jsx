import { useEffect, useRef, useState } from 'react';
import { startScroll, goTo, ScrollTrigger } from './lib/motion.js';
import { HOTEL } from '../../shared/hotel.js';
import Logo from './components/Brand.jsx';
import Film from './components/Film.jsx';
import Rooms from './components/Rooms.jsx';
import Stays from './components/Stays.jsx';
import Places from './components/Places.jsx';
import { OWNER_LINK } from './lib/api.js';
import Photos from './components/Photos.jsx';
import Booking from './components/Booking.jsx';
import { Statement, Credits, Find, Ask, Finale } from './components/Story.jsx';
const LINKS = [['#rooms', 'Rooms'], ['#stays', 'Stays'], ['#photos', 'Photos'], ['#nearby', 'Nearby'], ['#find', 'Find us']];
export default function Site() {
  const engine = useRef(null), [ready, setReady] = useState(false), [lost, setLost] = useState(false), [stay, setStay] = useState(HOTEL.stays[0].id), [solid, setSolid] = useState(false), [menu, setMenu] = useState(false);
  useEffect(() => startScroll(), []);
  useEffect(() => { if (ready) document.fonts.ready.then(() => ScrollTrigger.refresh()); }, [ready]);
  useEffect(() => { const f = () => setSolid(document.querySelector('#top').getBoundingClientRect().bottom < innerHeight * 0.97); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  const go = (e, h) => { e.preventDefault(); setMenu(false); goTo(h); };
  return <>
    <nav className={(solid ? 'solid ' : '') + (menu ? 'open' : '')} aria-label="Main">
      <a className="logo" href="#top" onClick={(e) => go(e, '#top')}><Logo /></a>
      <button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
      <div className="links">{LINKS.filter(([h]) => (h !== '#photos' || HOTEL.grounds.length) && (h !== '#nearby' || HOTEL.places.length)).map(([h, l]) => <a key={h} href={h} onClick={(e) => go(e, h)}>{l}</a>)}<a className="btn" href="#book" onClick={(e) => go(e, '#book')}>Book</a></div>
    </nav>
    <main><Film engineRef={engine} onReady={() => setReady(true)} onLost={() => setLost(true)} /><Statement /><Rooms engineRef={engine} ready={ready && !lost} /><Stays onPick={(id) => { setStay(id); goTo('#book'); }} /><Photos /><Places /><Credits /><Find /><Booking stay={stay} setStay={setStay} /><Ask /><Finale /></main>
    <footer><p><Logo />{HOTEL.address}</p><p>Phone and WhatsApp<br />{HOTEL.phone}<br />{HOTEL.email}</p><p><a href={OWNER_LINK}>Owner sign in</a></p></footer>
  </>;
}
