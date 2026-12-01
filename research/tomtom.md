# TomTom Traffic API: evaluation (2026-12-01)

Key: Infisical (sandclaw, personal profile, dev) `ALT_METRO_TOM_TOM_API_KEY`. Never put it in the site files.

## Test calls (2026-12-01, 9:35 pm IST)
- Flow Segment Data, Silk Board (12.9177, 77.6238): HTTP 200, current 41 km/h, free flow 41 km/h, confidence 1. Returns the segment shape too.
- Flow raster tile (png) and flow vector tile (pbf): HTTP 200.

## Free allowance (docs.tomtom.com/pricing, read 2026-12-01; monthly)
| Product | Free a month |
|---|---|
| Traffic Flow Segment Data (one road point) | 20,000 |
| Flow and incident raster tiles | 200,000 |
| Flow and incident vector tiles | 200,000 |
| Traffic Incidents | 2,500 |
Traffic Stats, O/D Analysis, Area Analytics (history): "Contact Sales", not self-serve.

## Not found (check in the TomTom dashboard or ask TomTom)
- What happens over the free limit: blocked or billed.
- Rules on storing results, on use over a non-TomTom map (OpenStreetMap / MapLibre), on attribution, on making a model from stored speeds.
The terms page (docs.tomtom.com/legal/terms-and-conditions) gave no text to a fetch.

## Fit with the model
- 28 road corridors in the pack. One point each, every 90 min = about 450 calls a day, about 13,500 a month: inside 20,000.
- Live speed / free-flow speed per corridor = how jammed the road is now.
- Stored for some weeks, the same calls give a real hourly and weekday/weekend road shape. It can replace the assumed `day.road` shape in city.json, if the terms allow storage.
- Tiles in the browser need the key in the page or a Worker proxy. 200,000 tiles a month is about 2,000 to 5,000 visits that switch the layer on.

## Terms check (TomTom Portal Terms & Conditions, docs.tomtom.com/legal/terms-and-conditions, read 2026-12-01)
The page builds itself with JavaScript; a normal fetch shows no text. Read in a browser.
- **11.4 Caching and storing.** Storing Results is not allowed. Only client caching within the cache-control headers. The clause ends: caching does not cover "scaling results to serve multiple clients or users". Our design (store in D1, serve one result to all visitors, edge cache) breaks this.
- **11.6.1 Derived data.** No "secondary or derived database" from the content. The hourly speed profile we planned is such a database.
- **2.1 and 2.2 Scope.** The paid licence covers a "Permitted Solution": an app with Asset Management Functionality (tracking and routing of vehicles, people, cargo). Otherwise the licence is Evaluation Use only: "internal evaluation and testing". A public simulator fits neither.
- **OpenStreetMap.** No clause forbids showing REST API results on a non-TomTom map. Clause 4.2 limits the SDKs only. Clause 3 is about TomTom's own ODbL data.
- **11.5** points to third-party product terms (tomtom.com/en_gb/thirdpartyproductterms/), not checked.
Result: the live speeds on altmetro.com do not fit the portal terms. Use needs a written licence from TomTom.

## Decision (2026-12-01)
Switched off. Hourly job removed, stored speeds and the TomTom key deleted from Cloudflare, Data tab row removed. Code kept, off.
