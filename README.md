# Frontend Mentor - IP address tracker solution

This is a solution to the [IP address tracker challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/ip-address-tracker-I8-0yYAH0). Frontend Mentor challenges help you improve your coding skills by building realistic projects.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [What I learned](#what-i-learned)
  - [Continued development](#continued-development)
  - [AI Collaboration](#ai-collaboration)
- [How to run](#how-to-run)
- [Author](#author)

## Overview

### The challenge

Users should be able to:

- View the optimal layout for each page depending on their device's screen size
- See hover states for all interactive elements on the page
- See their own IP address on the map on the initial page load
- Search for any IP addresses or domains and see the key information and location

### Links

- Live Site URL: [https://qiran0000.github.io/ip-address-tracker/](https://qiran0000.github.io/ip-address-tracker/)
- Repository: [https://github.com/qiran0000/ip-address-tracker](https://github.com/qiran0000/ip-address-tracker)

## My process

### Built with

- Semantic HTML5 markup (`header` / `main` / `dl` / `dt` / `dd`)
- CSS custom properties for colors, sizes and the type scale
- Flexbox for the hero and the search bar, CSS Grid for the four-column result card
- Vanilla JavaScript: `async/await`, `fetch`, `URL` / `URLSearchParams`
- [Leaflet 1.9.4](https://leafletjs.com/) for the map
- Esri World Street Map tiles
- [api.ip.sb](https://api.ip.sb/geoip) for IP geolocation (no API key required)
- [AliDNS DoH](https://dns.alidns.com/resolve) to resolve domains into an IP address

### What I learned

**The card sits on the boundary between the hero and the map.** Both sides of the overlap are symmetrical (80px above, 80px below), so the card is absolutely positioned at `top: -80px` inside the map wrapper. That keeps the map height a plain `calc(100vh - 280px)` instead of a stack of subtractions.

**Divider lines are quarters of the card, not of the padded content.** The card has no horizontal padding; each column gets `padding-left: 32px` instead. With `grid-template-columns: repeat(4, 1fr)` the dividers land exactly on the 1/4, 2/4, 3/4 marks.

**`iconAnchor` must point at the tip of the marker**, not its center — otherwise the pin looks right at low zoom and drifts visibly when zoomed in.

**A browser cannot resolve a domain name itself.** To support domain search, the input is first resolved through a DNS-over-HTTPS endpoint, then the resulting IP goes to the geolocation API.

**Different map providers use different coordinate systems.** Mainland providers (AMap, Baidu) use GCJ-02, while the geolocation APIs return WGS84, so mixing them shifts the marker by hundreds of meters.

### Continued development

- Move the two API calls behind a small server-side proxy so the requests can be cached and rate-limited.
- Add a loading state and a proper error message inside the card instead of replacing one field.
- Compare visual fidelity with a pixel-overlay tool and tune the last 2–4px of spacing.

### AI Collaboration

Used an AI assistant for measuring the design JPGs (pixel probing to extract spacing, font sizes and divider positions), for discussing trade-offs between map and API providers, and for reviewing the CSS structure. The layout logic, styling and data flow were written and adjusted by hand.

## How to run

The project is plain HTML/CSS/JS — no build step.

```bash
# any static server works, e.g.
python -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` directly with `file://` will break the API calls because of CORS.

## Author

- Frontend Mentor - [@qiran0000](https://www.frontendmentor.io/profile/qiran0000)
- GitHub - [@qiran0000](https://github.com/qiran0000)
