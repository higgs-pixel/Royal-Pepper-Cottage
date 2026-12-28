# Royal Black Pepper Cottage website

React, Vite, Express, Three.js and GSAP. Needs Node 20.19 or newer.

## Run it
    npm install
    npm run dev          # open http://localhost:5173

## Owner page
Open http://localhost:5173/owner and sign in with the starting password, `owner123`.

- Enquiries: confirm or decline. Confirmed nights are crossed out on the booking calendar.
- Rooms and prices: prices, beds, sizes, descriptions and photos. Add, reorder or delete rooms.
- Photos, Nearby places, Words on the page, Contact details: everything else visitors read or see.
- Settings: switch from concept to live, and change the password.

Press Save and the website shows the change on the next visit. The 3D rooms, car and road are code, so they are not edited there.

**Change the password in Settings before you put the site online.** Anyone who reads this file knows `owner123`. You can also set a different starting password with `ADMIN_PASSWORD` in `.env`. Once the password has been changed on the owner page, that one is used instead.

The starting content is in `shared/hotel.js`. After the first save, the website uses `data/cottage.json`.

## Going live, after the hotel agrees
1. On `/owner`, change the password in Settings, then replace the sample prices and room counts.
2. The hotel's photographs load from its current website. Get written permission, then upload the originals on `/owner`. If the old website closes, the links stop working.
3. The nearby-place photographs load from Wikimedia Commons under Creative Commons licences. Keep the credits, or replace the photos with the hotel's own.
4. Turn on the live switch in Settings. This removes the concept note and turns on WhatsApp enquiries.
5. Delete the `noindex` line in `client/index.html`.
6. Run `npm run build` and `npm start`.

Bookings, content and photos are kept in the `data` folder, so use a host with permanent disk storage and back that folder up. Use HTTPS.

## Commands
- `npm test` checks the booking and photo server.
- `npm run preview:file` packs the website into one HTML file in `client/dist-single`.

## Where things are
- `client/src/three` holds the 3D: `ascent.js` (road and cottage), `car.js` (the car), `interior.js` (rooms), `engine.js` (film look).
- `client/src/components` holds the page sections.
- `server` holds the API.
