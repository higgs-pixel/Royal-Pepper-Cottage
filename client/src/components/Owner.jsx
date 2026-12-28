import { useEffect, useRef, useState } from 'react';
import { api, inr, showDate, PREVIEW_FILE, LOCAL_ONLY } from '../lib/api.js';
import { SCHEMA, blank } from '../../../shared/content.js';
const TABS = [['enquiries', 'Enquiries'], ['prices', 'Rooms and prices', ['stays', 'extraBedChild']], ['photos', 'Photos', ['rooms', 'grounds']], ['nearby', 'Nearby places', ['places']], ['words', 'Words on the page', ['statement', 'captions', 'stats', 'facilities', 'questions']], ['contact', 'Contact details', ['name', 'phone', 'whatsapp', 'email', 'address', 'maps']], ['settings', 'Settings', ['live']]];
const HELP = { rooms: 'Shown in the Rooms section, under the 3D model. The first two are the largest.', grounds: 'Shown behind the velvet curtains in the Photos section.', places: 'Sorted by distance on the website.', captions: 'These appear one after another as the film plays.', live: 'Turn this on once the prices are right. It removes the “redesign concept” notes, and guests can send their enquiry to your WhatsApp.' };
const swap = (l, i, k) => { const n = [...l]; [n[i], n[i + k]] = [n[i + k], n[i]]; return n; };

function Photo({ value, onChange, token, label, err, onFail }) {
  const [busy, setBusy] = useState(false);
  const pick = async (e) => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; setBusy(true); try { onChange((await api.images(token, f.slice(0, 1)))[0]); } catch (x) { onFail(x); } setBusy(false); };
  return <div className={'photo' + (err ? ' bad' : '')}>{value?.src ? <img key={value.src} src={value.src} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden' }} referrerPolicy="no-referrer" loading="lazy" /> : <span className="none">No photo yet</span>}<label className="quiet">{busy ? 'Adding' : value?.src ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" onChange={pick} aria-label={label} /></label>{err && <small>{err}</small>}</div>;
}
function Field({ d, value, onChange, at, ctx }) {
  const err = ctx.errors[at], id = 'f-' + at.replace(/\./g, '-');
  if (d.type === 'img') return <Photo value={value} onChange={onChange} token={ctx.token} label={d.label} err={err} onFail={ctx.onFail} />;
  if (d.type === 'bool') return <label className="switch"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /><i /><b>{d.label}</b></label>;
  const p = { id, value: value ?? '', onChange: (e) => onChange(e.target.value), 'aria-invalid': !!err, 'aria-describedby': err ? id + '-e' : undefined };
  return <label className={'field' + (d.long ? ' wide' : '') + (d.type === 'num' ? ' short' : '')}><span>{d.label}{d.optional && <em> (optional)</em>}</span>{d.long ? <textarea rows={2} {...p} /> : <input {...p} inputMode={d.type === 'num' ? 'decimal' : d.type === 'url' ? 'url' : undefined} />}{err && <small id={id + '-e'}>{err}</small>}</label>;
}
function List({ d, k, value, onChange, ctx }) {
  const [sure, setSure] = useState(-1), [busy, setBusy] = useState(false), fixed = d.min === d.max;
  const set = (i, f, v) => onChange(value.map((x, j) => (j === i ? { ...x, [f]: v } : x))), drop = (i) => { if (sure === i) { onChange(value.filter((_, j) => j !== i)); setSure(-1); } else setSure(i); };
  const many = async (e) => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; setBusy(true); try { const got = await api.images(ctx.token, f.slice(0, 12)); onChange([...value, ...got.map((photo) => ({ photo, caption: '' }))].slice(0, d.max)); } catch (x) { ctx.onFail(x); } setBusy(false); };
  return <section className="list"><h2>{d.label}</h2>{HELP[k] && <p className="help">{HELP[k]}</p>}{ctx.errors[k] && <p className="err">{ctx.errors[k]}</p>}
    <div className={d.gallery ? 'cards gallery' : 'cards'}>{value.map((x, i) => <div className={'card' + (d.fields.photo && !d.gallery ? ' withpic' : '')} key={x.id || i}>{Object.entries(d.fields).map(([f, fd]) => <Field key={f} d={fd} value={x[f]} onChange={(v) => set(i, f, v)} at={`${k}.${i}.${f}`} ctx={ctx} />)}
      {!fixed && <div className="acts"><button className="quiet" disabled={!i} onClick={() => onChange(swap(value, i, -1))} aria-label={`Move ${d.one} ${i + 1} earlier`}>↑</button><button className="quiet" disabled={i === value.length - 1} onClick={() => onChange(swap(value, i, 1))} aria-label={`Move ${d.one} ${i + 1} later`}>↓</button><button className="quiet" disabled={value.length <= d.min} onClick={() => drop(i)} onBlur={() => setSure(-1)}>{sure === i ? 'Tap again to delete' : 'Delete'}</button></div>}</div>)}</div>
    {!fixed && value.length < d.max && (d.gallery ? <label className="quiet add">{busy ? 'Adding photos' : 'Add photos'}<input type="file" accept="image/*" multiple onChange={many} /></label> : <button className="quiet add" onClick={() => onChange([...value, blank(d)])}>Add a {d.one}</button>)}</section>;
}
function Enquiries({ token, onFail }) {
  const [rows, setRows] = useState(null), [sure, setSure] = useState(''), load = () => api.bookings(token).then(setRows).catch(onFail), act = (p) => p.then(load).catch(onFail);
  useEffect(() => { load(); }, []);
  if (!rows) return <p>Loading enquiries</p>;
  return <section><h2>Enquiries</h2>{!rows.length && <p>No enquiries yet. New ones appear here when a guest fills in the booking form.</p>}
    {rows.map((b) => <article key={b.id} className={b.status}><div><b>{b.name}</b> <span className="tag">{{ new: 'New', confirmed: 'Confirmed', declined: 'Declined' }[b.status]}</span><p>{b.stayName || 'Room'}, {showDate(b.arrive)} to {showDate(b.leave)}, {b.nights} night{b.nights > 1 ? 's' : ''}</p><p>{b.adults} adult{b.adults > 1 ? 's' : ''}{b.children ? `, ${b.children} child${b.children > 1 ? 'ren' : ''}` : ''}{b.extraBeds ? ' with extra bed' : ''}. Estimate {inr(b.total)}. {b.ref}</p><p><a href={'tel:' + b.phone.replace(/[^\d+]/g, '')}>{b.phone}</a>{b.note && `. “${b.note}”`}</p></div>
      <div className="acts">{b.status !== 'confirmed' && <button className="btn" onClick={() => act(api.setBooking(token, b.id, 'confirmed'))}>Confirm</button>}{b.status !== 'declined' && <button className="quiet" onClick={() => act(api.setBooking(token, b.id, 'declined'))}>Decline</button>}<button className="quiet" onBlur={() => setSure('')} onClick={() => (sure === b.id ? act(api.dropBooking(token, b.id)) : setSure(b.id))}>{sure === b.id ? 'Tap again to delete' : 'Delete'}</button></div></article>)}</section>;
}
function Password({ token, onDone }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [say, setSay] = useState(['', false]);
  const go = async (e) => { e.preventDefault(); try { await api.password(token, a, b); setA(''); setB(''); setSay(['Password changed.', true]); onDone(); } catch (x) { setSay([x.message, false]); } };
  return <section><h2>Change password</h2><form className="card" onSubmit={go}><label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={a} onChange={(e) => setA(e.target.value)} /></label><label className="field"><span>New password, 8 characters or more</span><input type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} /></label><p className={say[1] ? 'good' : 'err'} role="status">{say[0]}</p><button className="btn">Change password</button></form></section>;
}
export default function Owner() {
  const [token, setToken] = useState(() => sessionStorage.getItem('rbp') || ''), [weak, setWeak] = useState(() => sessionStorage.getItem('rbp-weak') === '1'), [pw, setPw] = useState(''), [say, setSay] = useState(['', 'err']), [tab, setTab] = useState('enquiries');
  const [data, setData] = useState(null), [errors, setErrors] = useState({}), [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), top = useRef(null);
  useEffect(() => { document.title = 'Owner page'; if (token) api.content().then(setData).catch((e) => setSay([e.message, 'err'])); }, [token]);
  useEffect(() => { const f = (e) => { if (dirty) e.preventDefault(); }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [dirty]);
  const out = () => { sessionStorage.removeItem('rbp'); setToken(''); setData(null); }, onFail = (e) => { setSay([e.message, 'err']); if (e.status === 401) out(); };
  const login = async (e) => { e.preventDefault(); try { const r = await api.login(pw); sessionStorage.setItem('rbp', r.token); sessionStorage.setItem('rbp-weak', r.weak ? '1' : ''); setWeak(r.weak); setPw(''); setSay(['', 'err']); setToken(r.token); } catch (x) { setSay([x.message, 'err']); } };
  const change = (k, v) => { setData((d) => ({ ...d, [k]: v })); setDirty(true); setSay(['', 'err']); };
  const save = async () => {
    setBusy(true);
    try { setData(await api.save(token, data)); setErrors({}); setDirty(false); setSay(['Saved. The website now shows your changes.', 'good']); }
    catch (x) { if (x.errors) { setErrors(x.errors); const k = Object.keys(x.errors)[0], t = TABS.find((y) => y[2]?.includes(k.split('.')[0])); if (t) { setTab(t[0]); setTimeout(() => document.getElementById('f-' + k.replace(/\./g, '-'))?.focus(), 60); } } onFail(x); }
    setBusy(false);
  };
  if (!token) return <main className="owner login"><form onSubmit={login}><h1>Owner page</h1><label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></label><p className="err" role="alert">{say[0]}</p><button className="btn big">Sign in</button><a href={PREVIEW_FILE ? '#' : '/'}>Back to the website</a></form></main>;
  const cur = TABS.find((t) => t[0] === tab), ctx = { token, errors, onFail }, bad = (t) => Object.keys(errors).some((k) => t[2]?.includes(k.split('.')[0]));
  return <div className="owner" ref={top}><aside><h1>Owner page</h1><nav aria-label="Owner sections">{TABS.map((t) => <button key={t[0]} aria-current={tab === t[0] ? 'page' : undefined} onClick={() => { setTab(t[0]); scrollTo(0, 0); }}>{t[1]}{bad(t) && <i aria-label="needs fixing" />}</button>)}</nav><a href={PREVIEW_FILE ? '#' : '/'}>See the website</a><button className="link" onClick={out}>Sign out</button></aside>
    <main>{weak && <p className="warn">You’re using the starting password, which other people may know. <button className="link" onClick={() => setTab('settings')}>Change it</button></p>}{LOCAL_ONLY && <p className="help">Preview: changes are kept in this browser only.</p>}
      {tab === 'enquiries' && <Enquiries token={token} onFail={onFail} />}
      {data ? cur[2]?.map((k) => { const d = SCHEMA[k]; return d.type === 'list' ? <List key={k} d={d} k={k} value={data[k]} onChange={(v) => change(k, v)} ctx={ctx} /> : <div className="solo" key={k}><Field d={d} value={data[k]} onChange={(v) => change(k, v)} at={k} ctx={ctx} />{HELP[k] && <p className="help">{HELP[k]}</p>}</div>; }) : tab !== 'enquiries' && <p>Loading</p>}
      {tab === 'settings' && <Password token={token} onDone={() => { setWeak(false); sessionStorage.setItem('rbp-weak', ''); }} />}
    </main>
    <div className={'savebar' + (dirty || say[0] ? ' show' : '')}><p className={dirty && !say[0] ? '' : say[1]} role="status">{say[0] || 'You have changes that aren’t saved.'}</p>{dirty && <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving' : 'Save changes'}</button>}</div></div>;
}
