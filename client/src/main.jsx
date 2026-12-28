import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import Site from './Site.jsx';
import { api } from './lib/api.js';
import { HOTEL } from '../../shared/hotel.js';
const Owner = lazy(() => import('./components/Owner.jsx'));
const owner = location.pathname.replace(/\/$/, '') === '/owner' || location.hash === '#owner';
addEventListener('hashchange', () => { if ((location.hash === '#owner') !== owner) location.reload(); });
// use the owner's saved content; if the server is slow or away, carry on with the built-in content
const wait = new Promise((r) => setTimeout(r, 2500));
await Promise.race([api.content().then((c) => Object.assign(HOTEL, c)).catch(() => {}), wait]);
createRoot(document.getElementById('root')).render(owner ? <Suspense fallback={null}><Owner /></Suspense> : <Site />);
