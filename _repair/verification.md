# Repair A — Illinois education map

Branch review note for the historical 2015–2016 map.

## Factual corrections

- Basemap tiles now load over HTTPS from OpenStreetMap. The old `http://{s}.api.cartocdn.com/base-eco/` host failed certificate checks. Current unkeyed CARTO raster tiles return an “API key required” image, so they are not used. Attribution is OpenStreetMap.
- Popup and legend units follow the measure. Operating expenditure per pupil (`OEPP_2016`) was stored with `display_units` of `%` and dollar `display_value`s, so popups appended a percent sign to a dollar amount. ACT composite was stored as `%` on a score of about 13.9–25.0. Dollar fields format as dollars, ACT as a score, class size and ratios as numbers, and percent fields as percents.
- Legend labels use the quantile breaks the choropleth already computes. The previous legend printed stored stops such as `0%`–`90%` or the words “Percents” and “Values,” which did not match the colored classes.
- Spelling: “Unified Education,” “palette,” and “judgment.”
- The ISBE link no longer includes extra words inside the URL. Census links use the current HTTPS addresses that responded. Share and preview URLs point at `https://jlocke1979.github.io/` and the local share image. `thecuriousoutlier.com` is removed.

## Default view

`OEPP_2016` is operating expenditure per pupil. On the unified layer, 382 of 383 districts have a value, from $6,967 to $19,627, and the stored display values are dollars. That is the opening measure, and the category menu opens on Other Finance Details / OEPP 2016. The map still opens centered on Illinois at zoom 6.

Instructional expenditure per pupil (`IEPP_2016`) is also present, from $3,461 to $11,151. It stays available in the same menu. Operating expenditure is the broader per-pupil expenditure figure, so it is the default.

## Left unchanged

- District geometry, the name-match file, and the stored GeoJSON legend palettes.
- Coursework is not in this repository. No new application was added.
- The duplicate jQuery include remains. The second copy loads after the share widget is initialized.

## Remaining concerns

- One unified district has no `OEPP_2016` value. Its popup says “Not reported.”
- Elementary districts have no ACT composite. Selecting ACT still draws the other layers.
- Stored legend stops inside the GeoJSON files were not rewritten. The map no longer displays those stops.
- Quantile breaks can include a null if a district value is missing. That behavior comes from the existing choropleth bundle.
- OpenStreetMap’s public tile service is appropriate for this low-traffic historical map. A keyed basemap would be a later choice if traffic grew.
- The expenditure colors are the original purple-to-green palette. The labels now follow the quantile breaks those colors use.
- This branch is not merged and not deployed. The live page stays on `main` until review.
