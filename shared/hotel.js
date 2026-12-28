// The starting content of the website. After the owner saves changes on the owner page, the saved version is used instead.
const UP = 'https://royalblackpeppercottage.com/wp-content/uploads/2024/', WM = 'https://upload.wikimedia.org/wikipedia/commons/';
const up = (f, w, h) => ({ src: UP + f, w, h }), wiki = (dir, f, w = 960, h = 720) => ({ src: `${WM}thumb/${dir}/${f}/960px-${f}`, w, h });
export const HOTEL = {
  live: false, // true removes the concept notes and lets guests send enquiries on WhatsApp
  name: 'Royal Black Pepper Cottage', phone: '+91 99940 80165', whatsapp: '919994080165', email: 'royalblackpeppercottageyercaud@gmail.com',
  address: 'Opposite HP petrol bunk, Salem Road, 20th hairpin bend, Yercaud, Tamil Nadu 636602',
  maps: 'https://www.google.com/maps/search/?api=1&query=Royal%20Black%20Pepper%20Cottage%20Yercaud&query_place_id=ChIJ7za97uz3qzsRYyxdfaAGqnA',
  extraBedChild: 500, // rupees a night, from a booking listing
  statement: 'Hills at the window in the morning. A fire on the lawn at night. In between, Yercaud Lake is a kilometre away.',
  captions: [
    { title: 'Leave the plains behind', text: 'Join the ghat road for its last five hairpin bends.' },
    { title: 'The lights are on', text: 'Two white blocks, one gate, and the garden in between.' },
    { title: 'Tea first, then the view', text: 'The suite and the villa have their own living room and kitchen.' },
    { title: 'Sleep where it’s quiet', text: 'Every room has a private bathroom, a TV and a kettle.' },
    { title: 'Stay out by the fire', text: 'The lawn has a campfire spot, a swing and strings of lights.' },
  ],
  // rate is rupees a night and units is how many the hotel has. Both are SAMPLE values until the owner sets them.
  stays: [
    { id: 'double', name: 'Standard Double Room', rate: 1800, max: 2, units: 2, size: '40 m²', doubleBeds: 1, sofaBeds: 0, bedText: 'One large double bed', note: 'For a couple or a solo trip, with a fireplace, private bathroom, TV, kettle and WiFi.', photo: up('10/royal-15-scaled.jpeg', 1600, 728) },
    { id: 'family', name: 'Two Bedroom Suite', rate: 4500, max: 6, units: 1, size: '93 m²', doubleBeds: 2, sofaBeds: 1, bedText: '2 large double beds and a sofa bed', note: 'A living room, a private kitchen, and a balcony facing the garden and the mountains.', photo: up('09/a-2.jpg', 1600, 720) },
    { id: 'group', name: 'Deluxe Villa', rate: 6000, max: 8, units: 1, size: '140 m²', doubleBeds: 3, sofaBeds: 1, bedText: '3 double beds and a sofa bed', note: 'Three bedrooms and three bathrooms, a living room, an equipped kitchen with a dining table, and a private balcony.', photo: up('10/3.jpg', 1024, 578) },
  ],
  rooms: [
    { photo: up('10/3.jpg', 1024, 578), caption: 'Living room' }, { photo: up('10/6.jpg', 1024, 461), caption: 'Bedroom in the suite' }, { photo: up('10/royal-9-scaled.jpeg', 1600, 900), caption: 'Bedroom opening to the trees' }, { photo: up('10/royal-11-scaled.jpeg', 1600, 781), caption: 'Second living room' },
    { photo: up('10/royal-16-scaled.jpeg', 1600, 728), caption: 'Standard double room' }, { photo: up('10/4.jpg', 1024, 466), caption: 'Kitchen' }, { photo: up('10/5.jpg', 1024, 768), caption: 'Dining table' }, { photo: up('10/royal-8-scaled.jpeg', 1600, 900), caption: 'Bathroom' },
  ],
  grounds: [
    { photo: up('10/1-1.jpg', 1024, 578), caption: 'The cottage at dusk' }, { photo: up('10/royal-7-scaled.jpeg', 1600, 900), caption: 'The garden and swing' }, { photo: up('10/royal-5-scaled.jpeg', 1600, 900), caption: 'The rooftop sign at night' }, { photo: up('10/royal-6.jpeg', 1340, 1600), caption: 'Steps up to the garden' },
    { photo: up('10/royal-14-scaled.jpeg', 1600, 728), caption: 'A veranda on the lawn' }, { photo: up('10/royal-1-scaled.jpeg', 1165, 2560), caption: 'Campfire night, from above' }, { photo: up('10/2-1.jpg', 1024, 473), caption: 'From the road' },
  ],
  // Places and distances are from the hotel's website. The photographs are free to use with this credit.
  places: [
    { name: 'Yercaud Lake', km: 1, text: 'Take a boat out between the hills, and stay for the sunset on the water.', photo: wiki('a/a5', 'Yercaud_Lake_MZ7_3552.JPG', 960, 636), credit: 'Manokaran M, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:Yercaud_Lake_MZ7_3552.JPG' },
    { name: 'Botanical Garden', km: 3, text: 'Terraces of rare plants under tall trees. A quiet hour for anyone who likes growing things.', photo: wiki('7/75', 'National_orchidarium-BSI-3-yercaud-salem-India.JPG'), credit: 'Yercaud-elango, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:National_orchidarium-BSI-3-yercaud-salem-India.JPG' },
    { name: 'Lady’s Seat', km: 4, text: 'A cliff-edge viewpoint over the plains. On a clear night you can pick out the lights of Salem.', photo: wiki('8/87', 'Lady%27s_seat-5-yercaud-salem-India.jpg'), credit: 'Yercaud-elango, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:Lady%27s_seat-5-yercaud-salem-India.jpg' },
    { name: 'Pagoda Point', km: 5, text: 'Named for its pyramid-like piles of stone. Walk out to the edge for the valley view.', photo: wiki('4/41', 'Pagoda_point-3-yercaud-salem-India.JPG'), credit: 'Yercaud-elango, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:Pagoda_point-3-yercaud-salem-India.JPG' },
    { name: 'Kiliyur Falls', km: 6, text: 'A short trek down through the trees to water sliding over a wall of rock.', photo: { src: WM + '4/4d/Kiliyur_waterfalls_near_Yercaud.jpg', w: 648, h: 972 }, credit: 'Antkriz, CC BY 2.0', link: 'https://commons.wikimedia.org/wiki/File:Kiliyur_waterfalls_near_Yercaud.jpg' },
    { name: 'Shevaroy Temple', km: 7, text: 'The temple of Lord Shevaroyan and Goddess Kaveri, at the highest point in Yercaud. The photograph shows the road up.', photo: { src: WM + '2/2b/Road_to_Shri_Chakra_Maha_Meru_Temple_and_he_Shevaroy_or_Servarayan_Temple%2C_situated_at_the_highest_point_in_Yercaud_%285%2C326_ft%29.jpg', w: 720, h: 960 }, credit: 'ShveataMishra, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:Road_to_Shri_Chakra_Maha_Meru_Temple_and_he_Shevaroy_or_Servarayan_Temple,_situated_at_the_highest_point_in_Yercaud_(5,326_ft).jpg' },
  ],
  stats: [{ value: '10+', label: 'years of looking after guests' }, { value: '140+', label: 'five-star reviews' }, { value: '80%', label: 'of visitors come back' }],
  facilities: [
    { label: 'Parking', value: 'Free and private, on site' }, { label: 'Food', value: 'Indian meals from breakfast to dinner' }, { label: 'On the menu', value: 'Vegetarian and halal dishes' }, { label: 'Garden', value: 'Lawn, swing, campfire and barbecue' }, { label: 'In the rooms', value: 'WiFi, TV, kettle, private bathroom' }, { label: 'In the suite and villa', value: 'A private kitchen' }, { label: 'For little ones', value: 'Baby safety gates' }, { label: 'Help, day and night', value: 'Car rental and dinner reservations' }, { label: 'We speak', value: 'Tamil, English, Hindi and Kannada' }, { label: 'Check in', value: 'From 12 noon' }, { label: 'Check out', value: 'By 11 in the morning' }, { label: 'Google rating', value: '4.7 out of 5 from 405 reviews, December 2026' },
  ],
  questions: [
    { q: 'Can we bring children?', a: 'Yes, children of any age are welcome. An extra bed for a child aged 10 or under is ₹500 a night, if one is available. There are no cots.' }, { q: 'How do I pay?', a: 'In cash at the cottage.' }, { q: 'Can I bring my pet?', a: 'Ask in your enquiry, and the cottage will confirm before you travel.' }, { q: 'What if we arrive late?', a: 'Check-in is from 12 noon, and the hotel lists 7 in the evening as the usual end for some rooms. If you’ll be later, call ahead.' },
  ],
};
export const DEFAULT_PASSWORD = 'owner123'; // change it on the owner page before the website goes public
export const nightsBetween = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5);
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
export function quote(stay, arrive, leave, children = 0, extraBeds = false, extraRate = HOTEL.extraBedChild) {
  const nights = nightsBetween(arrive, leave), room = nights * stay.rate, extra = extraBeds ? children * nights * extraRate : 0;
  return { nights, room, extra, total: room + extra };
}
// Nights on which every unit of a stay is taken
export function fullNights(bookings, stay) {
  const count = {};
  for (const b of bookings) if (b.stay === stay.id && b.status === 'confirmed') for (let d = b.arrive; d < b.leave; d = addDays(d, 1)) count[d] = (count[d] || 0) + 1;
  return Object.keys(count).filter((d) => count[d] >= stay.units).sort();
}
