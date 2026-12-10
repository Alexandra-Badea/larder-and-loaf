// Larder & Loaf: the café's facts, menu and prices. The owner area (/admin/) changes prices, hours and
// what's sold out on the server (worker/larder.js); these are the starting values, and what the site
// shows if the server can't be reached.
//
// Until launch, the phone number is a placeholder from Ofcom's drama range (0117 496 0000 to 0999),
// so it can't ring anyone by mistake. Swap in the café's real number before going live.

export const CAFE = {
  name: 'Larder & Loaf',
  full: 'Larder & Loaf Bakery & Coffee',
  street: 'Gloucester Road',
  area: 'Bishopston',
  town: 'Bristol BS7',
  phone: '0117 496 0418',
  tel: '+441174960418',
  instagram: 'larderandloaf',
  // Gloucester Road in Bishopston (add the door number before launch)
  lat: 51.4745,
  lng: -2.5905,
  maps: 'https://www.google.com/maps/search/?api=1&query=Gloucester+Road+Bishopston+Bristol',
  timezone: 'Europe/London',
  // Minutes after midnight, by day (0 is Sunday). null: closed.
  hours: {
    0: [540, 900],
    1: null,
    2: [450, 960],
    3: [450, 960],
    4: [450, 960],
    5: [450, 960],
    6: [480, 960],
  },
  // Days the café is closed outside its usual week (month-day, every year)
  closed: { '12-25': 'Christmas Day', '12-26': 'Boxing Day', '01-01': "New Year's Day" },
}

// What's served when, in minutes after midnight (days as in CAFE.hours)
export const SERVICE = {
  breakfast: { days: [2, 3, 4, 5], from: 450, to: 690, label: 'Tuesday to Friday, 7:30 to 11:30' },
  lunch: { days: [2, 3, 4, 5], from: 690, to: 900, label: 'Tuesday to Friday, 11:30 to 3' },
  brunch: { days: [6, 0], from: 540, to: 870, label: 'Saturday and Sunday, 9 to 2:30' },
  bakes: { label: 'Every day we’re open, until they’re gone' },
  drinks: { label: 'All day' },
}

// The loaf of the day, baked on top of the everyday ones
export const BAKE_OF_THE_DAY = {
  2: { name: 'Seeded rye', note: 'Dense, dark and full of sunflower and flax seeds.' },
  3: { name: 'Potato and rosemary', note: 'Soft crumb, crisp crust, roast potato baked in.' },
  4: { name: 'Spelt and honey', note: 'A little sweet, with honey from the Mendips.' },
  5: { name: 'Olive and thyme focaccia', note: 'Baked in trays at 10. Good with soup.' },
  6: { name: 'Fruit and walnut', note: 'Figs, raisins and walnuts. Toast it.' },
  0: { name: 'Brioche', note: 'For French toast at home. Usually gone by 11.' },
}

// The 14 allergens UK law asks food businesses to tell customers about
export const ALLERGENS = {
  gluten: 'Gluten', milk: 'Milk', egg: 'Egg', nuts: 'Tree nuts', peanuts: 'Peanuts', sesame: 'Sesame',
  soya: 'Soya', mustard: 'Mustard', celery: 'Celery', sulphites: 'Sulphites', fish: 'Fish',
  crustaceans: 'Crustaceans', molluscs: 'Molluscs', lupin: 'Lupin',
}
export const TAGS = { v: 'Vegetarian', vg: 'Vegan', gf: 'Gluten free', df: 'Dairy free' }

// section, id, name, description, price in pence, tags, allergens; order: true if it can be ordered ahead
export const MENU = [
  // ---- Breakfast
  ['breakfast', 'toast', 'Sourdough toast', 'Two thick slices, Somerset butter and our jam or marmalade.', 450, ['v'], ['gluten', 'milk'], true],
  ['breakfast', 'porridge', 'Porridge', 'Oats cooked slowly in oat milk, poached rhubarb and toasted seeds.', 650, ['vg', 'df'], ['gluten', 'sulphites'], true],
  ['breakfast', 'granola', 'Granola bowl', 'Our maple granola, thick yoghurt and fruit compote.', 680, ['v'], ['gluten', 'milk', 'nuts'], true],
  ['breakfast', 'bacon-roll', 'Bacon roll', 'Dry-cured bacon from a farm in Somerset, in a brioche bun, with brown sauce or ketchup.', 680, [], ['gluten', 'milk', 'egg', 'sulphites'], true],
  ['breakfast', 'egg-muffin', 'Egg and cheese muffin', 'Fried egg, mature Cheddar and chilli jam in our English muffin.', 650, ['v'], ['gluten', 'milk', 'egg'], true],
  // ---- Lunch
  ['lunch', 'soup', 'Soup of the day', 'Always vegan, with a thick slice of sourdough and butter.', 750, ['vg'], ['gluten', 'celery'], true],
  ['lunch', 'ham-toastie', 'Ham and cheese toastie', 'Ham hock, Somerset Cheddar and English mustard on sourdough.', 950, [], ['gluten', 'milk', 'mustard'], true],
  ['lunch', 'mushroom-toastie', 'Mushroom toastie', 'Roast mushrooms, leeks and Gruyère on sourdough.', 950, ['v'], ['gluten', 'milk'], true],
  ['lunch', 'quiche', 'Quiche and salad', 'A thick slice of today’s quiche with a green salad and pickles.', 1000, ['v'], ['gluten', 'milk', 'egg', 'mustard'], true],
  ['lunch', 'grain-bowl', 'Grain bowl', 'Spelt, roast squash, beetroot, chickpeas, herbs and tahini dressing.', 1050, ['vg', 'df'], ['gluten', 'sesame'], true],
  // ---- Weekend brunch
  ['brunch', 'eggs-yoghurt', 'Eggs on yoghurt', 'Two poached eggs on garlic yoghurt with chilli butter and sourdough.', 1250, ['v'], ['gluten', 'milk', 'egg'], false],
  ['brunch', 'shakshuka', 'Shakshuka', 'Eggs baked in spiced tomatoes and peppers, feta, herbs, toast to dip.', 1300, ['v'], ['gluten', 'milk', 'egg'], false],
  ['brunch', 'french-toast', 'Brioche French toast', 'Our brioche, caramelised banana, crème fraîche and maple syrup.', 1150, ['v'], ['gluten', 'milk', 'egg'], false],
  ['brunch', 'full-larder', 'The full Larder', 'Bacon, sausage, eggs how you like, roast tomato, mushrooms, beans and toast.', 1550, [], ['gluten', 'milk', 'egg', 'sulphites', 'celery'], false],
  ['brunch', 'mushrooms', 'Mushrooms on toast', 'Garlic mushrooms, spinach, crispy shallots and herb oil on sourdough.', 1100, ['vg', 'df'], ['gluten'], false],
  // ---- Bakes
  ['bakes', 'country-loaf', 'Country sourdough', 'Our everyday loaf: 48 hours from flour to oven. 800 g.', 520, ['vg', 'df'], ['gluten'], true],
  ['bakes', 'croissant', 'Butter croissant', 'Laminated over three days with Normandy butter.', 340, ['v'], ['gluten', 'milk', 'egg'], true],
  ['bakes', 'pain-choc', 'Pain au chocolat', 'Two bars of dark chocolate in croissant dough.', 380, ['v'], ['gluten', 'milk', 'egg', 'soya'], true],
  ['bakes', 'almond', 'Almond croissant', 'Twice-baked with frangipane and flaked almonds.', 440, ['v'], ['gluten', 'milk', 'egg', 'nuts'], true],
  ['bakes', 'cardamom', 'Cardamom bun', 'Knotted and baked with cardamom sugar. Our best seller.', 390, ['v'], ['gluten', 'milk', 'egg'], true],
  ['bakes', 'danish', 'Seasonal danish', 'Custard and whatever fruit is good this week.', 420, ['v'], ['gluten', 'milk', 'egg'], true],
  ['bakes', 'sausage-roll', 'Sausage roll', 'Pork, sage and onion in rough puff pastry.', 450, [], ['gluten', 'milk', 'egg', 'sulphites'], true],
  ['bakes', 'cookie', 'Brown butter cookie', 'Dark chocolate and sea salt. Soft in the middle.', 280, ['v'], ['gluten', 'milk', 'egg', 'soya'], true],
  ['bakes', 'choc-cake', 'Flourless chocolate cake', 'Dense, rich and made without flour.', 450, ['v', 'gf'], ['milk', 'egg'], true],
  ['bakes', 'banana-bread', 'Banana bread', 'With walnuts and demerara crust. Vegan.', 380, ['vg', 'df'], ['gluten', 'nuts'], true],
  // ---- Drinks
  ['drinks', 'espresso', 'Espresso', 'Our house blend, roasted a mile away. Chocolate and hazelnut.', 260, ['vg', 'gf', 'df'], [], true],
  ['drinks', 'americano', 'Americano', '', 310, ['vg', 'gf', 'df'], [], true],
  ['drinks', 'flat-white', 'Flat white', '', 350, ['v', 'gf'], ['milk'], true],
  ['drinks', 'latte', 'Latte', '', 370, ['v', 'gf'], ['milk'], true],
  ['drinks', 'cappuccino', 'Cappuccino', '', 360, ['v', 'gf'], ['milk'], true],
  ['drinks', 'cortado', 'Cortado', '', 330, ['v', 'gf'], ['milk'], true],
  ['drinks', 'filter', 'Filter coffee', 'A single-origin coffee that changes every few weeks. Ask what’s on.', 340, ['vg', 'gf', 'df'], [], true],
  ['drinks', 'mocha', 'Mocha', 'Espresso, milk and 70% chocolate.', 400, ['v', 'gf'], ['milk', 'soya'], true],
  ['drinks', 'hot-choc', 'Hot chocolate', '70% chocolate melted into milk.', 380, ['v', 'gf'], ['milk', 'soya'], true],
  ['drinks', 'chai', 'Chai latte', 'Spiced black tea brewed here, not from a syrup.', 380, ['v', 'gf'], ['milk'], true],
  ['drinks', 'tea', 'Pot of tea', 'Breakfast, Earl Grey, green, mint or chamomile.', 300, ['vg', 'gf', 'df'], [], true],
  ['drinks', 'iced-latte', 'Iced latte', '', 390, ['v', 'gf'], ['milk'], true],
  ['drinks', 'orange', 'Fresh orange juice', 'Squeezed when you order.', 350, ['vg', 'gf', 'df'], [], true],
].map(([section, id, name, desc, price, tags, allergens, order]) => ({ section, id, name, desc, price, tags, allergens, order }))

export const SECTIONS = [
  { id: 'breakfast', name: 'Breakfast' },
  { id: 'lunch', name: 'Lunch' },
  { id: 'brunch', name: 'Weekend brunch' },
  { id: 'bakes', name: 'Bakes' },
  { id: 'drinks', name: 'Drinks' },
]
// Milk for coffee: oat costs nothing extra, so nobody pays more for not drinking dairy
export const MILKS = ['Whole milk', 'Semi-skimmed', 'Oat', 'No milk']

// Order ahead: pickup in slots of 15 minutes, from 15 minutes after ordering, up to 6 days ahead
export const ORDER = { slot: 15, leadMins: 15, days: 6, maxItems: 20 }

// Tables: two sittings an hour; a table is kept for 90 minutes. Walk-ins get the rest of the room.
export const TABLES = {
  sizes: [2, 2, 2, 2, 4, 4, 4, 6],
  minutes: 90,
  every: 30,
  // the biggest table seats 6; bigger groups ask about private hire
  maxParty: 6,
  days: 30,
  // the last booking starts this long before closing
  lastBefore: 90,
}

// Workshops in the bakery after closing (price in pence, seats per class)
export const WORKSHOPS = [
  { id: 'sourdough', name: 'Sourdough at home', mins: 180, price: 8500, seats: 8, day: 4, start: 1110,
    about: 'Make a loaf from start to finish, learn to feed a starter and shape and score dough. You take home your loaf, a jar of our starter and the recipe.',
    includes: ['All ingredients and an apron', 'A jar of our 9-year-old starter', 'Your own loaf, baked in our oven', 'Soup, bread and a drink while it proves'] },
  { id: 'pastry', name: 'Croissants and pastries', mins: 210, price: 9500, seats: 6, day: 6, start: 1020,
    about: 'Laminate butter into dough, then roll, cut and shape croissants, pains au chocolat and a danish. You leave with a box of 9 to bake at home.',
    includes: ['All ingredients and an apron', 'Dough to take home, ready to bake', 'A printed recipe and timings', 'Coffee and a cardamom bun to start'] },
  { id: 'kids', name: 'Kids’ bun baking (age 7 to 12)', mins: 90, price: 3500, seats: 10, day: 0, start: 960,
    about: 'Mix, knead and knot cinnamon and cardamom buns. A grown-up stays for free and gets a coffee.',
    includes: ['Everything needed, and a small apron to keep', 'Six buns to take home', 'Hot chocolate'] },
]

// Celebration cakes and sharing boxes, ordered at least 48 hours ahead for pickup
export const CATERING = { leadHours: 48 }
export const CAKES = [
  { id: 'choc-cake-big', name: 'Flourless chocolate cake', sizes: [['6 inch, serves 8', 3200], ['8 inch, serves 14', 4600]], about: 'Our counter cake, whole. Gluten free.', tags: ['v', 'gf'] },
  { id: 'victoria', name: 'Victoria sponge', sizes: [['6 inch, serves 8', 3000], ['8 inch, serves 14', 4200]], about: 'Vanilla sponge, raspberry jam and vanilla buttercream.', tags: ['v'] },
  { id: 'carrot', name: 'Carrot and walnut cake', sizes: [['6 inch, serves 8', 3200], ['8 inch, serves 14', 4600]], about: 'With brown butter cream cheese frosting.', tags: ['v'] },
  { id: 'lemon', name: 'Lemon and olive oil cake', sizes: [['8 inch, serves 12', 3600]], about: 'Dairy free and vegan, with a sharp lemon glaze.', tags: ['vg', 'df'] },
]
export const BOXES = [
  { id: 'morning-box', name: 'Morning pastry box', serves: '10 to 12', price: 4200, about: 'Croissants, pains au chocolat, cardamom buns and seasonal danishes.' },
  { id: 'lunch-box', name: 'Sandwich platter', serves: '10', price: 7500, about: 'Twenty halves on our sourdough and focaccia, with a vegan choice in every five.' },
  { id: 'cookie-box', name: 'Cookie and cake box', serves: '12', price: 3600, about: 'Brown butter cookies, slices of banana bread and flourless chocolate cake.' },
]
// Up to 40 characters on top of a cake, written in chocolate
export const CAKE_MESSAGE_MAX = 40

// Gift cards (pounds)
export const GIFT = { amounts: [10, 20, 30, 50], min: 5, max: 150, months: 24 }

// Our people and suppliers, for /story/
export const PEOPLE = [
  { name: 'Hana', role: 'Bakes the bread', about: 'Trained in a bakery in Copenhagen and came home with a starter in her hand luggage.' },
  { name: 'Tom', role: 'Runs the counter and the coffee', about: 'Ten years behind espresso machines in Bristol. Knows most regulars’ order before they ask.' },
]
export const SUPPLIERS = [
  ['Flour', 'Stoneground wheat, rye and spelt from a mill in the Cotswolds'],
  ['Coffee', 'Roasted for us in small batches, a mile up the road'],
  ['Milk and butter', 'From a dairy in Somerset, delivered three times a week'],
  ['Eggs and bacon', 'Free-range, from farms in Somerset'],
  ['Vegetables', 'From St Nicholas Market, bought on Monday mornings while we’re closed'],
]
// What people say on Google. Sample reviews for the website concept: replace with the café's own
// Google reviews (and its real rating and count) before launch.
export const RATING = { score: 4.8, count: 312, source: 'Google' }
export const REVIEWS = [
  { name: 'Priya Shah', when: '2 weeks ago', stars: 5, text: 'The cardamom buns are the best thing on Gloucester Road. I order ahead on the way to the station and they’re in a bag with my name on it.' },
  { name: 'Daniel Morris', when: '1 month ago', stars: 5, text: 'Took the sourdough class with my dad. We both came home with a loaf and a starter that’s still alive three months later.' },
  { name: 'Jo Whitfield', when: '3 weeks ago', stars: 5, text: 'Booked a table for six for Sunday brunch with a buggy and a dog. Nobody blinked. Staff were lovely and the eggs were perfect.' },
  { name: 'Marcus Lee', when: '5 days ago', stars: 5, text: 'Proper flat white and a croissant that shatters when you bite it. Worth the queue, or order ahead like I do now.' },
  { name: 'Hannah Clarke', when: '2 months ago', stars: 4, text: 'Ordered a Victoria sponge for my mum’s 70th. Beautiful, not too sweet, and they wrote the message perfectly. Can get busy at weekends.' },
  { name: 'Tom Okafor', when: '1 week ago', stars: 5, text: 'Our team orders the morning pastry box every Friday. Always on time, always gone in ten minutes.' },
]
// The food hygiene rating shown on the site (a sample until the café's real rating is added)
export const HYGIENE = { rating: 5, label: 'Very good' }

export const sectionById = (id) => SECTIONS.find((s) => s.id === id)
export const itemById = (id) => MENU.find((m) => m.id === id)
export const workshopById = (id) => WORKSHOPS.find((w) => w.id === id)
export const cakeById = (id) => CAKES.find((c) => c.id === id)
export const boxById = (id) => BOXES.find((b) => b.id === id)
