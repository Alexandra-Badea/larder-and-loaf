# Larder & Loaf

The website for Larder & Loaf, a sourdough bakery and coffee shop on Harrogate Road, Chapel Allerton, Leeds.

**Live:** [larder.pagesbyalexa.com](https://larder.pagesbyalexa.com/)

![The home page](docs/home.jpg)

## What's on the site

- **Open now, in Leeds time.** The top of every page says whether the café is open and until when, and today's hours light up.
- **The loaf of the day.** Each day's special bake, and the week's loaves at a glance.
- **A menu people can read.** Breakfast, lunch, weekend brunch, bakes and drinks as text, opening on what's served right now, with vegetarian, vegan, gluten-free and dairy-free filters and the 14 allergens under each item.
- **Visit.** Hours and holiday closures, a map, getting there, step-free access, dogs and Wi-Fi.
- **Our story.** A day in the bakery, the people and the suppliers.
- **Made for phones.** A bar at the bottom to call, see the menu or order ahead.

In progress: ordering ahead with payment, table booking with live free times, baking workshops, celebration cakes and sharing boxes, gift cards, and an owner area to change the menu, prices and hours.

![The menu](docs/menu.jpg)

## How it's built

Plain HTML, CSS and JavaScript, no framework. The whole site is one page that draws each address (`/menu/`, `/visit/`...) from `site/main.js`; the café's facts, menu and prices are in `site/data.js`. Drawings, the logo and the map are made in code (`site/art.js`). Fonts: Lora and Figtree.

The live site is served from [personal-site](https://github.com/Alexandra-Badea/personal-site) (`previews/larder/`), on Cloudflare Workers, with a Cloudflare D1 database for orders and bookings.

Designed and built by [Pages by Alexa](https://pagesbyalexa.com).
