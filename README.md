# Earth

An interactive teaching site about the Earth, in French and English, meant as classroom support. It is a single page and depends on no outside service: the imagery, the relief, the places and the typefaces are all in the repository.

Six views:

- **3D Globe**: a globe to explore in the manner of Google Earth. Satellite imagery down to 1 km per pixel, 3D relief, borders, place names, search across 484,000 places, distance measurement, day and night at any date and time, twelve places with a short commentary. A star button turns it into a celestial globe: the 88 constellations with their figures and official boundaries, stars to magnitude 5.5, the celestial equator, the ecliptic and the Sun on the chosen date. The figures face the way they do in the sky, or, as an option, the way old celestial globes showed them, mirror-reversed. A click on a constellation gives its name, area and the month when it is highest in the evening. The address `#globe-fr-ciel` (or `#globe-en-sky`) opens the celestial globe directly, and `#globe-fr-ciel-ori` also centres it on a constellation, given by its IAU abbreviation.
- **Continents**: a five-step lesson that colours the seven continents on the globe: their sizes, with area and population; where a continent ends (the Europe–Asia boundary from the Urals to the Bosphorus, drawn on the globe, and the isthmuses of Suez and Panama); how many continents there are depending on the country (seven, six with a single America, five on the Olympic flag, or six with Eurasia); and continental drift. The continent of each point is derived in the page from the country map, with the countries that span two continents cut along the usual boundaries.
- **Day and night**: a five-step lesson that drives the globe to explain why there is day, then night. Rotation axis with an adjustable tilt (0 to 90°), a city to follow with its day length, adjustable date and speed.
- **Time zones**: a five-step lesson on why the time differs from one country to another. Theoretical 15° zones, real zones coloured on the globe, the time difference between two cities, the International Date Line.
- **Population**: every country coloured on the globe from 1950 to 2050, by population, population growth, population density or GDP per capita, with the path of each country and an 80% range for the projected years. Four more indicators, observed only, run from 1950 to the latest year available: children per woman, life expectancy, CO₂ emissions per capita and urban population. Four steps explain the growth of the world population, its unevenness, why a projection comes with a range, and GDP per capita.
- **Seasons**: a simulation of the orbit and the axial tilt, with day length and solar energy received by latitude.

## Running the site

You need Python 3 and nothing else:

```
python3 tools/serve.py
```

then open http://localhost:8000/. Pass another port as an argument (`python3 tools/serve.py 8080`).

Opening `index.html` straight from disk does not work: the browser then refuses to load the imagery and the data.

`index.html` deliberately has no `<!doctype>` and no `<html>` tag: whatever serves the page adds that wrapper. `tools/serve.py` adds it locally, and `tools/deploy.py` when it installs the site (see below). With another file server the site still works, but the browser renders it in quirks mode.

## Installing on a web server

The site is static. `tools/deploy.py` copies it into a folder served by any web server and writes the complete `index.html` there (with the `<!doctype>` wrapper the repository file leaves out):

```
python3 tools/deploy.py /var/www/example/earth
```

Run it again after a `git pull`: only the files that changed are rewritten, and nothing is deleted. Three options, used together, add a link back to the hosting site at the top of the page: `--back-url` (where `{lang}` becomes `fr` or `en`), `--back-fr` and `--back-en` (the link text in each language). If the server already wraps the page itself when serving it, pass `--no-wrap` instead: `index.html` is then installed without the wrapper.

`--sky-url` links the celestial globe to a guide to the constellations: a click on a constellation then offers its page at that address, where `{slug}` becomes the Latin name in lower case with hyphens (`ursa-major`) and `{lang}` becomes `fr` or `en`. A server that wraps the page itself can set `window.TERRE_CIEL` to the same address instead.

To keep the data of an installed site current without touching the repository, point the two update scripts at the folder, for instance from a monthly scheduled task:

```
python3 tools/update_population.py --out /var/www/example/earth
python3 tools/update_indicators.py --out /var/www/example/earth
```

`deploy.py` never replaces these two data files with an older copy from the repository.

## Opening a place, embedding the globe

`?place=latitude,longitude` opens the globe on a place, with a marker: `?place=48.87,2.33&name=Paris#globe-en`. A third number sets the distance of the camera in Earth radii (0.5 by default), and `name=Londres|London` gives the French and the English name.

`?embed` shows the globe alone, for another page of the same site that displays it in an `<iframe>`. That page drives it through `iframe.contentWindow.EarthGlobe`: `place({lat, lon, n: ['Londres', 'London'], range})` flies to a place and marks it (an empty name leaves the marker anonymous, `null` removes it), `opt.names = false` followed by `redraw()` hides the place names, and `Site.setLang('en', true)` changes the language. An embedded globe neither reads nor stores the visitor's settings.

## Browser requirements

- The globe uses WebGL 2, or WebGL 1 if that is unavailable.
- Without WebGL (graphics acceleration turned off, for example), it falls back to a renderer computed on the processor: same imagery and same tools, but no 3D relief.
- The layers panel offers three levels of detail, from "Light" (under 10 MB to load) to "Full" (up to 110 MB).
- Settings are remembered in the browser (`localStorage`).

## Repository layout

| Path | Contents |
|---|---|
| `index.html` | The page: navigation, the views, styles, Seasons view |
| `globe.js` | The globe, the "Continents", "Day and night" and "Time zones" lessons, the Population view |
| `tiles/` | Daytime imagery at four levels of detail, night lights |
| `fonts/` | The two typefaces of the page and their licenses |
| `data/` | Relief, coastlines and borders, places, time zones, country map, population and GDP, other indicators, the sky (`sky.json`) |
| `tools/build_assets.py` | Rebuilds `tiles/` and `data/` from the public sources |
| `tools/capitales.py` | Corrects the capitals of `data/places*.json` where Natural Earth is wrong or silent |
| `tools/build_sky.py` | Rebuilds `data/sky.json` from the public sources |
| `tools/update_population.py` | Refreshes `data/population.json` from the pib-mondial repository |
| `tools/update_indicators.py` | Refreshes `data/indicateurs.json` from Our World in Data |
| `tools/deploy.py` | Installs or updates the site in a folder served by a web server |
| `tools/serve.py` | Local server |
| `tests/` | Automated tests |

The code comments and the build script messages are in French.

## Tests

```
python3 -m unittest discover -s tests
```

The tests need Python 3.8 or later and nothing else to install. They take about two minutes and cover three things:

- `tests/test_donnees.py`: the files shipped with the site. Shape of the data, tiles announced by `tiles/levels.json`, files the page refers to, nothing loaded from another site.
- `tests/test_outils.py`: the scripts in `tools/`, run in temporary folders against fake sources. They touch neither the repository nor the network.
- `tests/test_page.py`: the page itself in a headless Chrome. Loading, the six views in both languages, the celestial globe, search, playback, saved choices, network failures and recovery, narrow and touch screens, loss of the 3D context, a browser without WebGL. Any exception, console error or missing file fails the test that caused it.

The page tests look for Chrome in the `CHROME` environment variable, then in the Playwright cache, then under its usual command names (`chromium`, `google-chrome`…). Without a browser they are skipped and the run says so. They run on Linux and macOS (on Windows, under WSL).

GitHub runs the whole suite on every push and pull request (`.github/workflows/tests.yml`); there, a missing browser is an error rather than a skip.

To run only the first two files, which take two seconds:

```
python3 -m unittest tests/test_donnees.py tests/test_outils.py
```

## Rebuilding the imagery and the data

`tiles/` and `data/` are already in the repository. To rebuild them:

```
python3 -m venv venv
venv/bin/pip install pillow numpy
venv/bin/python tools/build_assets.py <cache_dir> .
```

Natural Earth also marks as capitals cities that are not, or no longer, capitals (Kyoto, Lagos, Johannesburg, The Hague…), and it marks no chief town for most territories (Nuuk, San Juan, Papeete…). `tools/capitales.py` lists the countries whose capitals must be corrected; for each one, the listed cities are the capitals and no other city of the country is. Several capitals are kept where the country has several (South Africa, Bolivia, Sri Lanka, Eswatini). It also gives renamed cities their current name (Astana). `build_assets.py` applies these corrections on every rebuild. After changing the list, `python3 tools/capitales.py` applies it to the files in `data/` without downloading anything.

The script downloads about 1 GB into the cache directory (650 MB of it for GeoNames) and does not repeat downloads that are already there.

`data/sky.json` has its own script, which needs nothing but Python and downloads about 2 MB:

```
python3 tools/build_sky.py <cache_dir>
```

It reads the stars, the constellation figures and their names from d3-celestial, the official boundaries from N. G. Roman's table (1987, CDS catalogue VI/42) and the star names from the IAU catalogue. From Roman's table it computes the boundaries, the areas, the centre of each constellation and the month when it crosses the meridian around 9 p.m.; the table itself is shipped too, so that the page can tell which constellation a clicked point falls in.

## Population and GDP data

The figures of the Population view come from a separate project, [pib-mondial](https://github.com/fbastin/pib-mondial), which collects them from the United Nations, the World Bank, the IMF and the OECD, and computes the ranges from the past errors of the projections. It publishes them as one file, `export/terre.json`.

- `data/population.json` is a copy of that file, so the view works offline.
- On every load, the page also asks GitHub for the current file and uses whichever of the two is more recent. The footer of the view says which one is shown and its date. When GitHub cannot be reached (offline, for instance), the copy is used and nothing is reported.
- To refresh the copy after pib-mondial has been updated (the IMF publishes in April and October): `python3 tools/update_population.py`.

## Other indicators

Children per woman, life expectancy, CO₂ emissions per capita and urban population come from [Our World in Data](https://ourworldindata.org). `tools/update_indicators.py` downloads each chart's data and metadata, keeps the years from 1950 and the countries of the map, and writes them to `data/indicateurs.json`. The page only reads that copy: it never contacts Our World in Data.

The same file keeps the land area of each country (`superficies`: the latest year of the chart "Land area", FAO via the World Bank, in km² without inland waters). The page divides the population of `data/population.json` by it, so the density covers 1950 to 2050, with the projections and their ranges. A few small territories have no land area in that chart, nor do Taiwan, Kosovo, Western Sahara and Vatican City: they show no density.

- To refresh the copy: `python3 tools/update_indicators.py`. The script prints the license of every underlying source; check that they are still open before publishing.
- To add an indicator: one line in `INDICATEURS` in the script, then its colours, thresholds and texts in `globe.js` (see the comment above `xData`) and a button in `index.html`.

## Credits and data licenses

The files in `tiles/` and `data/` are derived from the sources below and remain under their terms. The project's MIT license does not apply to them.

| Files | Source | Terms |
|---|---|---|
| `tiles/0` to `tiles/3` | NASA Blue Marble (shaded relief and bathymetry), NASA Earth Observatory, obtained through the GIBS service | NASA data, not copyrighted; credit requested |
| `tiles/night.jpg` | NASA Black Marble 2016: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román (NASA GSFC), obtained through the GIBS service | NASA data, not copyrighted; credit requested |
| `data/elev.png` | ETOPO2v2, NOAA National Geophysical Data Center, 2006 | Public domain (U.S. government) |
| `data/lines.json` | Natural Earth (coastlines, borders, lakes at 1:50,000,000) | Public domain |
| `data/places.json` | Natural Earth (countries, major cities) and GeoNames (other places, provinces and states, French and English names) | Natural Earth: public domain. GeoNames: CC BY 4.0 |
| `data/places-small.json`, `data/places-tiny.json`, `data/places-hamlets.json` | GeoNames | CC BY 4.0 |
| `data/pays.png`, `data/pays.json` | Natural Earth (countries at 1:50,000,000) | Public domain |
| `data/population.json` | Population: United Nations, World Population Prospects 2024. GDP per capita: World Bank (World Development Indicators), IMF (World Economic Outlook, October 2026), OECD (long-term scenario, Economic Outlook 117). Ranges: pib-mondial | UN: CC BY 3.0 IGO. World Bank: CC BY 4.0. OECD: CC BY 4.0 under the OECD terms and conditions (content published since 1 July 2024). IMF: not an open licence; the IMF's terms allow copying, derivative works and redistribution with attribution, and require its permission for commercial reuse |
| `data/indicateurs.json` | Our World in Data, from: United Nations, World Population Prospects 2024 (children per woman, life expectancy); United Nations, World Urbanization Prospects 2025 (urban population); Global Carbon Project, Global Carbon Budget (CO₂ emissions), divided by Our World in Data's population series; Food and Agriculture Organization of the United Nations (FAO), via the World Bank's World Development Indicators (land area) | Our World in Data: CC BY 4.0. UN: CC BY 3.0 IGO. Global Carbon Project: CC BY 4.0. FAO via World Bank: CC BY 4.0. The charts' older sources (before 1950) are not used |
| `data/sky.json` | d3-celestial by Olaf Frohn (stars to magnitude 5.5, constellation figures, French names); constellation boundaries of the International Astronomical Union, from the table of N. G. Roman (1987), CDS catalogue VI/42; star names from the IAU Catalog of Star Names (WGSN) | d3-celestial: BSD 3-Clause, copyright (c) 2015 Olaf Frohn, see `data/d3-celestial-LICENSE.txt`. IAU: CC BY 4.0. CDS catalogue: free use with acknowledgement |
| `data/tz.png` | Time zone boundaries from timezone-boundary-builder (release 2026f), derived from OpenStreetMap; UTC offsets from the IANA time zone database | Boundaries: © OpenStreetMap contributors, Open Database License (ODbL). IANA database: public domain |

Acknowledgments requested by the sources:

- We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS): https://earthdata.nasa.gov/gibs
- Made with Natural Earth: https://www.naturalearthdata.com
- d3-celestial, copyright (c) 2015 Olaf Frohn, BSD 3-Clause License: https://github.com/ofrohn/d3-celestial
- This research has made use of the VizieR catalogue access tool, CDS, Strasbourg, France (Roman, N. G. 1987, Identification of a constellation from a position, PASP 99, 695).
- International Astronomical Union, Working Group on Star Names, IAU Catalog of Star Names: https://www.iau.org/public/themes/naming_stars/
- Time zone boundaries © OpenStreetMap contributors, available under the Open Database License: https://www.openstreetmap.org/copyright and https://github.com/evansiroky/timezone-boundary-builder
- GeoNames, licensed under Creative Commons Attribution 4.0: https://www.geonames.org and https://creativecommons.org/licenses/by/4.0/
- United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024, Online Edition. Licensed under CC BY 3.0 IGO: https://population.un.org/wpp/ and https://creativecommons.org/licenses/by/3.0/igo/
- World Bank, World Development Indicators, licensed under CC BY 4.0: https://datacatalog.worldbank.org/search/dataset/0037712/World-Development-Indicators
- Source: International Monetary Fund, World Economic Outlook Database, October 2026, https://www.imf.org/en/Publications/WEO
- OECD (2025), OECD Economic Outlook No. 117, long-term baseline projections, https://www.oecd.org/en/topics/economic-outlook.html
- Our World in Data, https://ourworldindata.org, licensed under CC BY 4.0: charts "Fertility rate: births per woman", "Life expectancy", "CO₂ emissions per capita", "Share of population living in urban areas" and "Land area"
- Global Carbon Project, Global Carbon Budget, licensed under CC BY 4.0: https://globalcarbonbudget.org
- United Nations, Department of Economic and Social Affairs, Population Division (2025). World Urbanization Prospects 2025. Licensed under CC BY 3.0 IGO

The GDP figures are not those sources' figures as published: pib-mondial splices the World Bank levels with the growth rates of the IMF forecasts and of the OECD scenario, converts them to purchasing power parity, and computes the ranges. None of these organisations endorses the result. Anyone reusing `data/population.json` commercially needs the IMF's permission for the part derived from its data (copyright@imf.org).

The two typefaces of the page, Bricolage Grotesque and Instrument Sans, are in `fonts/` (Latin and Latin Extended subsets, as served by Google Fonts). They are under the SIL Open Font License 1.1: see `fonts/OFL-BricolageGrotesque.txt` and `fonts/OFL-InstrumentSans.txt`.

## Known limits

- Imagery stops at 1 km per pixel: a mountain range or a delta is recognizable, a city is not.
- The relief is smoothed to 14 km: displayed elevations are approximate and summits are flattened.
- Borders are indicative.
- Time zones show normal legal time, without daylight saving time. For China the single official time (UTC+8) is used.
- Population and GDP figures after the last observed year are projections. Their ranges come from past projection errors and assume the future errs no more than the past. Borders are those of today for every year: countries that no longer exist (USSR, Yugoslavia) appear as their successors.
- The four Our World in Data indicators are observed values only: no projection, no range, and they stop in 2023 or 2025. CO₂ emissions are missing for some small territories. Urban population follows each country's own definition of a town.
- Density is an average over the whole land area of a country: it hides the contrast between cities and empty land. The land area is that of a single recent year, applied to every year.
- GeoNames does not know the population of most hamlets: only places with a recorded population are included, and coverage is very uneven from one country to another.

## License

The project's code and texts (`index.html`, `globe.js`, `tools/`) are under the MIT license: see [LICENSE](LICENSE). The imagery, the data and the typefaces remain under the terms of their sources, detailed above.
