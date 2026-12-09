# Larder & Loaf

The website for Larder & Loaf, a sourdough bakery and coffee shop on Gloucester Road, Bishopston, Bristol.

**Live:** [larder.pagesbyalexa.com](https://larder.pagesbyalexa.com/)

![The home page](docs/home.jpg)

## What's on the site

- **Open now, in Bristol time.** The top of every page says whether the café is open and until when, and today's hours light up.
- **The loaf of the day.** Each day's special bake, and the week's loaves at a glance.
- **A menu people can read.** Breakfast, lunch, weekend brunch, bakes and drinks as text, opening on what's served right now, with vegetarian, vegan, gluten-free and dairy-free filters and the 14 allergens under each item.
- **Visit.** Hours and holiday closures, a map, getting there, step-free access, dogs and Wi-Fi.
- **Our story.** A day in the bakery, the people and the suppliers.
- **Made for phones.** A bar at the bottom to call, see the menu or order ahead.

- **Order ahead.** Pick coffee and bakes, a day and a 15-minute pickup slot (breakfast and lunch only when they're served), and pay by card. Gift cards pay for all or part of it.
- **Book a table.** Party size, day and only the times with a free table, a confirmation email with a link to change or cancel, and a calendar file.
- **Baking workshops.** Dates with seats left, booked and paid online; seats are held while someone pays.
- **Cakes and catering.** Whole cakes with a message written on top and sharing boxes, 48 hours ahead, and a private hire enquiry form.
- **Gift cards.** £5 to £150, emailed to them or to you, with a balance check.
- **Owner area** (`/admin/`). Today's orders to collect and tables, workshop lists, upcoming cake orders, prices and sold-out items, opening hours, closed days, and pausing online orders.

![The menu](docs/menu.jpg)

## How it's built

Plain HTML, CSS and JavaScript, no framework. The whole site is one page that draws each address (`/menu/`, `/visit/`...) from `site/main.js`; the café's facts, menu and prices are in `site/data.js`. Drawings, the logo and the map are made in code (`site/art.js`). Fonts: Cormorant Garamond and Figtree.

The server is `worker/larder.js` (Cloudflare Workers): it works out every price itself, keeps orders, bookings, seats and gift cards in Cloudflare D1, takes payments through Stripe Checkout (test mode only) and sends emails through Resend.

The live site is served from [personal-site](https://github.com/Alexandra-Badea/personal-site) (`previews/larder/`), on Cloudflare Workers, with a Cloudflare D1 database for orders and bookings.

Designed and built by [Pages by Alexa](https://pagesbyalexa.com).
