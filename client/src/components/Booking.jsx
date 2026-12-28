import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap, calm } from '../lib/motion.js';
import { HOTEL, quote, addDays } from '../../../shared/hotel.js';
import { api, inr, showDate, message } from '../lib/api.js';
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const Count = ({ label, value, set, min, max }) => <div className="field"><span>{label}</span><div className="count"><button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => set(value - 1)}>−</button><b aria-live="polite">{value}</b><button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => set(value + 1)}>+</button></div></div>;
export default function Booking({ stay, setStay }) {
  const now = new Date(), today = iso(now), [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [arrive, setA] = useState(''), [leave, setL] = useState(''), [adults, setAd] = useState(2), [children, setCh] = useState(0), [extraBeds, setX] = useState(false);
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState(''), [full, setFull] = useState({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null), stamp = useRef(null);
  const s = HOTEL.stays.find((x) => x.id === stay), taken = useMemo(() => new Set(full[stay] || []), [full, stay]);
  useEffect(() => { api.availability().then(setFull).catch(() => {}); }, []);
  useEffect(() => { const a = Math.min(adults, s.max); setAd(a); setCh((c) => Math.min(c, s.max - a)); setA(''); setL(''); setDone(null); }, [stay]);
  useEffect(() => { if (done && !calm) gsap.fromTo(stamp.current, { scale: 3.2, autoAlpha: 0, rotate: 16 }, { scale: 1, autoAlpha: 1, rotate: -9, duration: 0.45, ease: 'power4.in' }); }, [done]);
  const q = arrive && leave ? quote(s, arrive, leave, children, extraBeds) : null;
  const clear = (a, b) => { for (let d = a; d < b; d = addDays(d, 1)) if (taken.has(d)) return false; return true; };
  const pick = (d) => { setErr(''); setDone(null); if (!arrive || leave || d <= arrive) { if (taken.has(d)) return; setA(d); setL(''); } else if (clear(arrive, d)) setL(d); else { setErr('Some nights in between are taken. Pick a shorter stay.'); } };
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), pad = (month.getDay() + 6) % 7, go = (k) => setMonth(new Date(month.getFullYear(), month.getMonth() + k, 1));
  const send = async (e) => {
    e.preventDefault();
    const bad = !q ? ['Choose your arrival and departure days.', '.days button:not(:disabled)'] : !name.trim() ? ['Enter your name.', '#g-name'] : phone.replace(/\D/g, '').length < 10 ? ['Enter a phone number with at least 10 digits.', '#g-phone'] : null;
    if (bad) { setErr(bad[0]); document.querySelector(bad[1])?.focus(); return; }
    setErr(''); setBusy(true);
    const b = { stay, arrive, leave, adults, children, extraBeds: extraBeds && children > 0, name: name.trim(), phone: phone.trim(), note: note.trim() };
    try { const r = await api.enquire(b); setDone({ ref: r.ref, text: message(b, q, r.ref) }); } catch (x) { setErr(x.message); if (x.status === 409) api.availability().then(setFull).catch(() => {}); }
    setBusy(false);
  };
  return (
    <section id="book" className="book"><div className="intro"><h2>Book your stay</h2><p>Send an enquiry. The cottage confirms the room and the final rate. You pay nothing now.</p></div>
      <form onSubmit={send} noValidate>
        <div className="left">
          <fieldset className="pickstay"><legend>Stay</legend>{HOTEL.stays.map((x) => <label key={x.id} className={x.id === stay ? 'on' : ''}><input type="radio" name="stay" checked={x.id === stay} onChange={() => setStay(x.id)} /><b>{x.name}</b><span>Up to {x.max}</span></label>)}</fieldset>
          <div className="cal"><header><button type="button" onClick={() => go(-1)} disabled={iso(month) <= today} aria-label="Previous month">‹</button><b aria-live="polite">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b><button type="button" onClick={() => go(1)} aria-label="Next month">›</button></header>
            <div className="wk" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
            <div className="days">{Array.from({ length: pad }, (_, i) => <span key={'p' + i} />)}{Array.from({ length: days }, (_, i) => { const d = iso(new Date(month.getFullYear(), month.getMonth(), i + 1)), on = d === arrive || d === leave, t = taken.has(d) && !(arrive && !leave && d > arrive); return <button type="button" key={d} disabled={d < today || t} aria-pressed={on} aria-label={showDate(d, { weekday: 'long', day: 'numeric', month: 'long' }) + (t ? ', taken' : '')} className={(on ? 'on' : arrive && leave && d > arrive && d < leave ? 'mid' : '') + (t ? ' taken' : '')} onClick={() => pick(d)}>{i + 1}</button>; })}</div>
            <p aria-live="polite">{q ? `${showDate(arrive)} to ${showDate(leave)}` : arrive ? 'Now pick the day you leave.' : 'Pick the day you arrive.'}</p></div>
        </div>
        <div className="right">
          <div className="two"><Count label="Adults" value={adults} set={setAd} min={1} max={s.max - children} /><Count label="Children" value={children} set={(v) => { setCh(v); if (!v) setX(false); }} min={0} max={s.max - adults} /></div>
          {children > 0 && <label className="check"><input type="checkbox" checked={extraBeds} onChange={(e) => setX(e.target.checked)} />Extra bed for each child aged 10 or under, {inr(HOTEL.extraBedChild)} a night</label>}
          <div className="two"><label className="field"><span>Your name</span><input id="g-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="field"><span>Phone</span><input id="g-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label></div>
          <label className="field"><span>Anything we should know? (optional)</span><textarea rows="2" maxLength="500" value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <div className="ticket"><div className="stub"><b>{q ? q.nights : '–'}</b>{q?.nights === 1 ? 'night' : 'nights'}</div><div className="main"><h3>{s.name}</h3><dl><div><dt>Arrive</dt><dd>{arrive ? showDate(arrive) : 'Choose a day'}</dd></div><div><dt>Leave</dt><dd>{leave ? showDate(leave) : 'Choose a day'}</dd></div><div><dt>Guests</dt><dd>{adults + children}</dd></div></dl><p className="tot"><span>Estimated total{q?.extra ? `, with ${inr(q.extra)} for extra beds` : ''}</span><b>{q ? inr(q.total) : '–'}</b></p></div>{done && <span className="stamp" ref={stamp}>Ready</span>}</div>
          <p className="err" role="alert">{err}</p>
          {!done ? <button className="btn big" disabled={busy}>{busy ? 'Preparing your enquiry' : 'Prepare my enquiry'}</button> : <div className="done" role="status"><p><b>Your reference is {done.ref}.</b> {HOTEL.live ? 'Send it on WhatsApp so the cottage can reply.' : 'This is a preview, so nothing was sent to the cottage. This is the message they would get:'}</p>{HOTEL.live ? <a className="btn big" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${HOTEL.whatsapp}?text=${encodeURIComponent(done.text)}`}>Send on WhatsApp</a> : <pre>{done.text}</pre>}</div>}
          <p className="tiny">Your name and number are used only to answer this enquiry.</p>
        </div>
      </form></section>
  );
}
