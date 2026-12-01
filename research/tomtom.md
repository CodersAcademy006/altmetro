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
