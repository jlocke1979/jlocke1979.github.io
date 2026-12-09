# Repair A — Illinois education map

Branch review note for the historical 2015–2016 map.

## Factual corrections

- Basemap tiles now load over HTTPS from `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. The old `http://{s}.api.cartocdn.com/base-eco/` host failed certificate checks. Current unkeyed CARTO raster tiles return an “API key required” image, so they are not used.
- Popup and legend units follow the measure. Operating expenditure per pupil (`OEPP_2016`) was stored with `display_units` of `%` and dollar `display_value`s, so popups appended a percent sign to a dollar amount. ACT composite was stored as `%` on a score of about 13.9–25.0. Dollar fields format as dollars, ACT as a score, class size and ratios as numbers, and percent fields as percents.
- Legend labels use the quantile breaks the choropleth already computes. The previous legend printed stored stops such as `0%`–`90%` or the words “Percents” and “Values,” which did not match the colored classes.
- Spelling: “Unified Education,” “palette,” and “judgment.”
- The ISBE link no longer includes extra words inside the URL. Census links use the current HTTPS addresses that responded. Share and preview URLs point at `https://jlocke1979.github.io/` and the local share image. `thecuriousoutlier.com` is removed.

## OpenStreetMap tile use

Checked against the OSMF tile usage policy at https://operations.osmfoundation.org/policies/tiles/ and the attribution guidelines at https://osmfoundation.org/wiki/Licence/Attribution_Guidelines.

- The tile URL is the required HTTPS address. The page does not use the HTTP tile host.
- The Leaflet attribution reads “© OpenStreetMap contributors” and links to https://www.openstreetmap.org/copyright. It sits at the lower right of the map, outside the menu, and it is visible without opening the welcome note.
- The page sets no Referrer-Policy, so the browser sends a Referer with the tile request, and it sends the browser User-Agent. The page does not send `Cache-Control: no-cache`.
- Tiles load for the current view only. There is no prefetch, no offline pack, and no tile archive. Maximum zoom stays at 14.
- A sample tile response included `Cache-Control: no-cache`. That header comes from the tile server. The page does not add a no-cache request header.
- Publishing a “Report a map issue” link is recommended by the policy and is not part of this restore.

The service is best-effort and can block heavy use. This map requests only the tiles in the current view. A keyed basemap remains a later choice if traffic grows.

## School year and the opening measure

The stored field is `OEPP_2016`. Visitor-facing text says “Operating expenditure per pupil, 2015–2016” in the menu, the measure list, the legend, and the popup. The welcome note also names the 2015–2016 ISBE year. The field code stays `OEPP_2016`.

On the unified layer, 382 of 383 districts have a value, from $6,967 to $19,627. The category menu opens on Other Finance Details. The map still opens centered on Illinois at zoom 6.

Instructional expenditure per pupil (`IEPP_2016`) is also present, from $3,461 to $11,151. It stays available in the same menu. Operating expenditure is the broader per-pupil expenditure figure, so it is the default.

## Left unchanged

- District geometry, the name-match file, and the stored GeoJSON legend palettes.
- Coursework is not in this repository. No new application was added.
- The duplicate jQuery include remains. The second copy loads after the share widget is initialized.

## Missing values

A null was being painted in the lowest color class, because the existing choropleth treats `null` as a number. Those districts are now left unfilled, and the popup says “Not reported.”

Unified, one district: Salt Fork Community Unit School District 512.

Elementary: Spring Garden Community Consolidated School District 178, Bluford Community Consolidated School District 114, and Woodlawn Community Consolidated School District 4.

Secondary: Flanagan-Cornell District 74 in Cornell, in Rooks Creek, and in Pontiac; Webber Township High School District 204; Woodlawn Community High School District 205; and Chester Non-High School District 122.

## Remaining concerns

- Elementary districts have no ACT composite. Selecting ACT still draws the other layers.
- Stored legend stops inside the GeoJSON files were not rewritten. The map no longer displays those stops.
- The expenditure colors are the original purple-to-green palette. The labels now follow the quantile breaks those colors use.
- This branch is not merged and not deployed. The live page stays on `main` until review.
