/* ---------- vue « Globe 3D » ----------
   Un globe WebGL fait de tuiles d'images à plusieurs niveaux de détail, posées sur un maillage qui suit le relief.
   Tout est servi par le site lui-même : tiles/ (images), data/ (relief, lignes, lieux). Voir tools/build_assets.py.
   Repère : la Terre est une sphère de rayon 1 ; x pointe vers (0° N, 0° E), y vers le pôle Nord, -z vers 90° E. */
(function(){
"use strict";
var Site=window.Site;
function $(id){return document.getElementById(id)}
var stage=$('gstage'), glc=$('gl'), lbc=$('glabels');
if(!stage||!Site) return;

var DEG=Math.PI/180, TAU=2*Math.PI, RKM=6371.0088, FOV=30*DEG, TANV=Math.tan(FOV/2);
var EMBED=document.documentElement.classList.contains('embed');       /* globe intégré à une autre page : ni réglages lus, ni réglages retenus */
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var coarse=window.matchMedia&&matchMedia('(pointer: coarse)').matches;
function clamp(x,a,b){return x<a?a:x>b?b:x}
function wrap180(x){x=(x+180)%360; if(x<0) x+=360; return x-180;}
function pad(n){return (n<10?'0':'')+n}

/* ---------- textes ---------- */
var li=0;
var EN={
  gH1:"Explore Earth in 3D",
  gAria:"Interactive globe. Arrow keys to move, plus and minus to zoom. While measuring, Enter places a point at the centre of the view.",
  gPh:"City, country or coordinates", gSearchAria:"Search for a place", gPlaces:"Places", gToolbar:"Navigation",
  gLayersT:"Layers and settings", gNorthT:"Put north back at the top", gInT:"Zoom in", gOutT:"Zoom out", gTiltT:"Tilt the view",
  gHomeT:"Back to the whole Earth", gMeasureT:"Measure a distance", gFullT:"Full screen",
  gLBorders:"Borders and coastlines", gLNames:"Place names", gLGrid:"Meridians and parallels", gLCircles:"Tropics and polar circles", gLEquator:"Equator", jShow:"Show on the globe",
  gSkyT:"Celestial globe: stars and constellations", gLSkyBorders:"Constellation boundaries", gLSkyNames:"Constellation and star names",
  gLSkyAxis:"Axis of the celestial poles", gLSkyEquator:"Celestial equator", gLSkyCircles:"Ecliptic", gLSkyGrid:"Right ascension and declination",
  gLSkySun:"Sun on the chosen date", gOrientL:"Orientation", gOrientSky:"As seen in the sky", gOrientOld:"Old celestial globe",
  gOrientTxt:"As seen in the sky: the figures face the way they do when you look up. Old celestial globes showed the sky from outside, mirror-reversed.",
  gHelp5:"<b>Sky.</b> The star button turns the globe into a celestial globe; click a constellation to get its name.",
  gFootSky:"Sky: stars to magnitude 5.5, figures and names from d3-celestial (Olaf Frohn, BSD licence); official boundaries from the IAU, after the table of N. G. Roman (1987); star names from the IAU.",
  gLRelief:"Exaggerated relief", gModeL:"Level of detail", gModeLight:"Light", gModeStd:"Standard", gModeFull:"Full", gLSun:"Day and night", gLDate:"Date", gLHour:"Time (UTC)", gNow:"Now",
  gH2:"Places to explore",
  gHelp1:"<b>Move.</b> Drag the globe. On a keyboard, use the arrow keys.",
  gHelp2:"<b>Zoom.</b> Scroll wheel, two-finger pinch or double-click.",
  gHelp3:"<b>Tilt and rotate.</b> Right-click or Shift + drag; on a touch screen, two fingers sliding up or twisting.",
  gHelp4:"<b>Measure.</b> Turn on the ruler, then click two or more points: the distance follows Earth's curvature.",
  gFoot:"Imagery: NASA Blue Marble (day) and Black Marble 2016 (night), about 1 km per pixel at the finest. Relief: NOAA ETOPO2, smoothed to 14 km, so displayed elevations are approximate and summits somewhat flattened. Coastlines, borders and major cities: Natural Earth. Other towns, villages and hamlets, provinces and states: GeoNames (CC BY 4.0). Borders are indicative."
};
var EN_J={
  jH1:"Why is there day, then night?",
  jLede:"Because Earth is a ball that <b>spins on itself</b> in front of the Sun. At every moment one half is lit and the other is in shadow. In one turn, every place passes from one to the other.",
  j1h:"One half lit, one half in shadow",
  j1p:"The Sun lights only one side of the globe. On that side it is day. On the other it is night, and city lights can be seen shining. The boundary between the two is called the terminator.",
  j2h:"Earth spins on itself",
  j2p:"It makes one turn in 24 hours, from west to east, around the axis that runs through both poles (the white line). This axis is tilted by 23.4° relative to its orbit around the Sun, and the globe is shown that way. Here the camera stays fixed relative to the Sun: the light does not move, the continents slide past and go in turn from day to night.",
  j3h:"Follow a city",
  j3p:"Pick a city and watch it turn with the Earth. When it crosses the boundary into the light, the Sun rises there; when it goes back into shadow, the Sun sets. Because nobody feels this motion, it looks as if the Sun were crossing the sky.",
  j4h:"Noon here, midnight on the other side",
  j4p:"This time the camera turns with the Earth, as we do. The small sun marks the place where it is exactly noon. It moves 15° of longitude per hour, 360° in 24 hours. On the opposite side of the globe it is midnight. That is why the time differs from one country to another.",
  j5h:"Longer days in summer",
  j5p:"Earth's axis is tilted by 23.4°. On June 21 the North Pole leans toward the Sun: in the north, every city spends more time in the light than in shadow, and beyond the Arctic Circle the Sun no longer sets. On December 21 it is the reverse. At the equinoxes, day and night last about 12 hours everywhere. Change the tilt of the axis to see its effect: with the axis upright, day and night last 12 hours everywhere, all year round; with the axis lying flat, almost the whole Earth gets, depending on the season, 24-hour days or 24-hour nights. The <a class=\"inline\" href=\"#saisons\" data-view=\"saisons\">Seasons</a> view explains this mechanism.",
  jqL:"Or type the city to follow", jqPh:"Sherbrooke, Nairobi, Lima…", jTiltL:"Tilt", jTiltG:"Axial tilt", jT0:"Straighten the axis (0°)", jT23:"Real Earth (23.4°)", jT90:"Lay the axis flat (90°)",
  jToday:"Today", jSpeedL:"Speed", gLAxis:"Rotation axis",
  jD1:"June 21", jD2:"December 21", jD3:"March 20", jGo:"Show on the globe",
  jMh:"What day and night are not",
  jM1:"<b>The Sun does not go around the Earth.</b> It seems to rise in the east and set in the west because we turn with the ground, from west to east.",
  jM2:"<b>Night is not caused by the Moon or by clouds.</b> Nothing hides the Sun: we are simply on the side of the Earth that faces away from it.",
  jM3:"<b>Day and night are not the seasons.</b> One turn of the Earth on itself takes 24 hours and gives day and night. One trip around the Sun takes a year and, with the tilted axis, gives the seasons.",
  jFoot:"Sun position computed to within a fraction of a degree. The boundary between day and night is drawn with a twilight band; atmospheric refraction is not taken into account. Times are in Universal Time (UTC)."
};
var EN_F={
  fH1:"Time zones",
  fLede:"The time differs from one country to another because the Sun is not at its highest everywhere at the same moment. To keep noon close to the middle of the day, the Earth is divided into <b>time zones</b>: within each one, every clock shows the same time.",
  fHourL:"Time", fqAL:"First city", fqBL:"Second city",
  f1h:"Noon moves from east to west",
  f1p:"The small sun marks the place where the Sun is at its highest: it is noon there. Because the Earth turns 360° in 24 hours, that point moves 15° westward every hour. If every town set its clock by its own noon, two neighbouring towns would never show the same time.",
  f2h:"Twenty-four zones of 15°",
  f2p:"The solution, adopted in the 19th century with railways and the telegraph: divide the Earth into 24 slices of 15° of longitude. Within a slice, everyone uses the same time. From one slice to the next going east, the clock moves forward one hour. The starting slice is that of the Greenwich meridian: its time is the reference for all the others, under the name Coordinated Universal Time (UTC).",
  f3h:"Real zones follow borders",
  f3p:"In practice each country chooses its time. The limits therefore follow borders rather than meridians, and a few countries use an offset of half an hour or a quarter of an hour. Hover over the globe, or touch it, to read the time at each place.",
  f4h:"What time is it elsewhere?",
  f4p:"Pick two cities. The gap between their times is the gap between their offsets from UTC. These are normal legal times: daylight saving time, which adds an hour for part of the year in some countries, is not counted.",
  f5h:"The International Date Line",
  f5p:"Going around the Earth eastward, the clock moves forward one hour at each zone: after 24 zones you would be a day ahead. So there has to be a place where the date goes back one day. That is the International Date Line, drawn in the Pacific near the 180° meridian. Crossing it westward skips a day; crossing it eastward, you live the same date again. The other boundary between two dates is the meridian where it is midnight: that one goes around the Earth in 24 hours.",
  fMh:"To remember",
  fM1:"<b>15° of longitude equal one hour.</b> The Earth turns 360° in 24 hours.",
  fM2:"<b>UTC is the reference time.</b> Each zone is written UTC+n or UTC−n, depending on whether it is ahead of it or behind it.",
  fM3:"<b>Going east the clock moves forward, going west it moves back.</b> Crossing the International Date Line, it is the day that changes.",
  fFoot:"Zone limits: timezone-boundary-builder, from OpenStreetMap contributors (ODbL license), 2026 release. Normal legal times, without daylight saving time. For China, the single official time (UTC+8) is used."
};
for(var ek in EN) Site.EN[ek]=EN[ek];
for(ek in EN_J) Site.EN[ek]=EN_J[ek];
for(ek in EN_F) Site.EN[ek]=EN_F[ek];
var EN_P={
  pH1:"Population",
  pLede:"How many of us live on Earth, where, and for how much longer will the population keep growing? The globe colours every country from 1950 to 2050. Beyond today these are <b>projections</b>: they come with a range. Four other indicators, without projections, show how these people live: children per woman, life expectancy, CO₂ emitted, share of the population living in towns.",
  pIndAria:"Indicator", pIndPop:"Population", pIndGrowth:"Growth", pIndGdp:"GDP per capita", pIndFert:"Children per woman", pIndLife:"Life expectancy", pIndCo2:"CO₂ per capita", pIndUrban:"Urban population", pIndDens:"Density", pYearL:"Year", pNow:"Today", pCountryL:"Country (or click the globe)",
  p1h:"From 2.5 to more than 8 billion",
  p1p:"In 1950 Earth had 2.5 billion inhabitants. Today it has more than 8 billion: the population has more than tripled within a human lifetime. The animation starts again from 1950; watch Asia, then Africa, change colour.",
  p2h:"Very uneven growth",
  p2p:"The population does not grow at the same pace everywhere. In much of Africa it grows by more than 2% a year: at that pace it doubles in 35 years. Elsewhere it is already shrinking: in Japan, in China, in part of Europe. The map shows the change from one year to the next.",
  p3h:"Tomorrow: a range, not a number",
  p3p:"Nobody knows the population of 2050. It depends on the births, deaths and migrations of the years to come. United Nations projections have been wrong before, and those errors are used here to draw a range: if today's projections err no more than yesterday's, the true value has 8 chances in 10 of falling inside it. The further ahead you look, the wider it gets. Example: Nigeria.",
  p4h:"Standard of living: GDP per capita",
  p4p:"Gross domestic product (GDP) is the value of everything a country produces in a year. Divided by the number of inhabitants, it gives an idea of the average standard of living. It is expressed here at purchasing power parity: amounts are corrected for price differences between countries, to compare what people can actually buy. It is an average: it says nothing about how wealth is shared.",
  pM1:"<b>The world population is still growing, but more and more slowly.</b> Its growth rate has been falling since the 1960s.",
  pM2:"<b>A projection is not a certain forecast.</b> It extends trends; its range tells how far it can be trusted.",
  pM3:"<b>A large country is not necessarily a rich one.</b> Population and GDP per capita draw two very different maps.",
  pFoot:"Population: United Nations, World Population Prospects 2024 (medium variant, as of 1 July). GDP per capita: World Bank (World Development Indicators), then International Monetary Fund (<a class=\"inline\" href=\"https://www.imf.org/en/Publications/WEO\">World Economic Outlook Database</a>) and the OECD long-term scenario, spliced and converted to constant 2021 international dollars. 80% ranges computed from the past errors of projections by the <a class=\"inline\" href=\"https://github.com/fbastin/pib-mondial\">pib-mondial</a> project. Children per woman, life expectancy, CO₂ per capita and urban population: <a class=\"inline\" href=\"https://ourworldindata.org\">Our World in Data</a> (CC BY), based on the United Nations (World Population Prospects 2024, World Urbanization Prospects 2025) and the Global Carbon Project. Land areas, for the density: FAO, via the World Bank and Our World in Data. Borders are indicative (Natural Earth)."
};
for(ek in EN_P) Site.EN[ek]=EN_P[ek];
var EN_C={
  cH1:"Continents",
  cLede:"Oceans cover more than two thirds of the Earth. The land forms a few large masses, the <b>continents</b>, surrounded by islands. How many there are and where they end is partly a convention, which changes from one country to another.",
  cKeyAria:"Continents", cModelsAria:"Ways of dividing the land",
  c1h:"Seven great masses of land",
  c1p:"Seen from space, the Earth is mostly blue: oceans cover 71% of its surface. The land is grouped into continents. In Quebec, as in English-speaking countries, there are seven: Asia, Africa, North America, South America, Antarctica, Europe and Oceania. Hover over the globe, or touch it, to read the name of the continent and the country.",
  c2h:"From largest to smallest",
  c2p:"Asia is by far the largest continent: nearly a third of the land, and more than half of the planet's people. Oceania is the smallest; it brings together Australia, New Guinea, New Zealand and thousands of Pacific islands. Each continent has its islands: Madagascar is part of Africa, Japan of Asia, Greenland of North America. Pick a continent from the list, or click the globe.",
  c3h:"Where does a continent end?",
  c3p:"Most continents are separated by oceans. Some touch, though, through a narrow strip of land called an isthmus: Africa and Asia at Suez, the two Americas at Panama. Between Europe and Asia there is neither ocean nor isthmus: the boundary, drawn in white on the globe, is a convention. It follows the Ural Mountains and the Ural River, the Caspian Sea, the Caucasus, the Black Sea and the Bosphorus. Russia, Kazakhstan, Turkey and Egypt thus stretch across two continents.",
  c4h:"How many continents?",
  c4p:"The number of continents is not a law of nature: it is a way of dividing up the land, and it changes from one country to another. The land stays the same; only the colours change. Pick a division.",
  c5h:"Continents move",
  c5p:"Continents do not stay put. They ride on plates that slide a few centimetres a year, roughly as fast as fingernails grow. About 200 million years ago, almost all the land formed a single supercontinent, Pangaea. Look at the coasts of South America and Africa: they fit together like two pieces of a jigsaw puzzle. The Atlantic Ocean opened up between them, and it is still widening. The “Iceland” and “East African Rift” tours of the <a class=\"inline\" href=\"#globe\" data-view=\"globe\">3D globe</a> show plates moving apart today.",
  cM1:"<b>The number of continents is a convention.</b> Seven in Quebec, six in France, five on the Olympic flag: the land is the same, only the division changes.",
  cM2:"<b>Antarctica is a continent, the Arctic is not.</b> At the South Pole, an ice sheet covers land. At the North Pole there is only sea ice, floating on the Arctic Ocean.",
  cM3:"<b>Greenland is an island, not a continent.</b> It is the largest island in the world. It is part of North America, even though it belongs to the Kingdom of Denmark.",
  cFoot:"Continent boundaries: the most widespread convention (Ural Mountains and Ural River, Caspian Sea, crests of the Caucasus, Black Sea, Bosphorus and Dardanelles; Suez Canal; border between Panama and Colombia), applied to the countries of Natural Earth. Remote islands are assigned to the nearest continent or to that of their country. Areas rounded, islands included. Population in 2025, rounded, from the United Nations (World Population Prospects 2024)."
};
for(ek in EN_C) Site.EN[ek]=EN_C[ek];
var D={
  noGL:["La 3D (WebGL) est indisponible ici. Vérifiez que l'accélération graphique du navigateur est activée, ou ouvrez la page dans un autre navigateur. La vue Saisons fonctionne sans.","3D (WebGL) is unavailable here. Check that the browser's graphics acceleration is turned on, or open the page in another browser. The Seasons view works without it."],
  mLight:["Images à 4 km par pixel, villes de plus de 5 000 habitants, sans relief. Moins de 10 Mo à charger.","Imagery at 4 km per pixel, towns over 5,000 inhabitants, no relief. Under 10 MB to load."],
  mStd:["Images à 2 km par pixel, localités de plus de 1 000 habitants, relief. Jusqu'à 40 Mo.","Imagery at 2 km per pixel, places over 1,000 inhabitants, relief. Up to 40 MB."],
  mFull:["Images à 1 km par pixel, tous les villages et hameaux connus, relief, affichage le plus net. Jusqu'à 110 Mo.","Imagery at 1 km per pixel, every known village and hamlet, relief, sharpest display. Up to 110 MB."],
  softNote:["rendu simplifié, sans carte graphique","simplified rendering, no graphics card"],
  glErr:["Le rendu 3D n'a pas pu démarrer sur cette carte graphique.","3D rendering could not start on this graphics card."],
  loading:["Chargement du globe…","Loading the globe…"],
  noData:["Les images du globe n'ont pas pu être chargées. Nouvel essai en cours ; sinon, rechargez la page.","The globe imagery could not be loaded. Trying again; otherwise, reload the page."],
  noPlaces:["La liste des lieux n'a pas pu être chargée. Nouvel essai en cours…","The list of places could not be loaded. Trying again…"],
  lost:["L'affichage 3D s'est interrompu. Il reprend dès que le navigateur le permet ; sinon, rechargez la page.","The 3D display stopped. It resumes as soon as the browser allows; otherwise, reload the page."],
  elev:["altitude ≈ {0} m","elevation ≈ {0} m"], depth:["profondeur ≈ {0} m","depth ≈ {0} m"],
  eye:["vue de {0} km d'altitude","eye altitude {0} km"], ex:["relief × {0}","relief × {0}"],
  country:["pays","country"], city:["ville","city"], capital:["capitale","capital"], coords:["coordonnées","coordinates"],
  goto:["Aller à {0}","Go to {0}"], none:["Aucun lieu trouvé. Essayez une ville, un pays ou « 45,5 N 73,6 O ».","No place found. Try a city, a country or “45.5 N 73.6 W”."],
  m0:["Cliquez un premier point sur le globe.","Click a first point on the globe."],
  m1:["Cliquez un deuxième point.","Click a second point."],
  m0k:["Avec les flèches, amenez un premier point sous la croix, puis appuyez sur Entrée.","Use the arrow keys to bring a first point under the cross, then press Enter."],
  m1k:["Amenez un deuxième point sous la croix, puis appuyez sur Entrée.","Bring a second point under the cross, then press Enter."],
  mDk:["<b>{0} km</b> en suivant la courbure de la Terre{1}. Entrée prolonge le trajet, Échap termine.","<b>{0} km</b> along Earth's curvature{1}. Enter extends the path, Escape ends."],
  mD:["<b>{0} km</b> en suivant la courbure de la Terre{1}. Cliquez pour prolonger le trajet.","<b>{0} km</b> along Earth's curvature{1}. Click to extend the path."],
  mSeg:[" ({0} segments)"," ({0} segments)"],
  sunTxt:["Soleil au zénith à {0}. Il est midi solaire sur ce méridien.","The Sun is overhead at {0}. It is solar noon on that meridian."],
  zenith:["Soleil au zénith","Sun overhead"],
  skyLoading:["Chargement du ciel…","Loading the sky…"],
  skyFail:["Les données du ciel n'ont pas pu être chargées. Nouvel essai en cours ; sinon, rechargez la page.","The sky data could not be loaded. Trying again; otherwise, reload the page."],
  skySun:["Soleil","Sun"], skyEq:["équateur céleste","celestial equator"], skyEcl:["écliptique","ecliptic"],
  skyCoord:["AD {0} · Déc. {1}","RA {0} · Dec {1}"], skyPh:["Constellation","Constellation"], cstKind:["constellation","constellation"],
  skyCard:["{0}\u00a0: {1} degrés carrés, {2} des 88 par la superficie\u202f; au plus haut vers 21 h en {3}.","{0}: {1} square degrees, {2} of 88 by area; highest around 9 p.m. in {3}."],
  skyLink:["La fiche de la constellation","The constellation’s page"],
  turn:["un tour en {0}","one turn in {0}"], secs:["{0} s","{0} s"], mins:["{0} min","{0} min"],
  fLive1:["Il est midi au Soleil sur le méridien {0}. À 15° plus à l'est, midi est passé depuis une heure ; à 15° plus à l'ouest, il faut encore l'attendre une heure.","It is solar noon on the {0} meridian. 15° farther east, noon was an hour ago; 15° farther west, it is still an hour away."],
  fLive2:["Fuseau de Greenwich : {0}. Chaque fuseau vers l'est ajoute une heure, chaque fuseau vers l'ouest en retire une. Les heures sont écrites le long de l'équateur.","Greenwich zone: {0}. Each zone to the east adds an hour, each zone to the west takes one away. The times are written along the equator."],
  fLive3:["Chaque couleur est un fuseau. Survolez le globe, ou touchez-le : l'heure de l'endroit s'affiche en bas à gauche.","Each colour is a zone. Hover over the globe, or touch it: the local time appears at the bottom left."],
  fCity:["<b>{0}</b> : {1} ({2})","<b>{0}</b>: {1} ({2})"],
  fAhead:["{0} a {1} d'avance sur {2}.","{0} is {1} ahead of {2}."], fSame:["Les deux villes ont la même heure.","Both cities have the same time."],
  fNoTz:["Chargement des fuseaux…","Loading time zones…"],
  fTzErr:["La carte des fuseaux n'a pas pu être chargée. Nouvel essai en cours…","The time zone map could not be loaded. Trying again…"],
  fDate:["{0}on est le {1}","{0}it is {1}"],
  fDateTxt:["Deux dates coexistent sur la Terre : {0}. La limite fixe est la ligne de changement de date ; la limite mobile est le méridien de minuit.","Two dates coexist on Earth: {0}. The fixed boundary is the International Date Line; the moving boundary is the midnight meridian."],
  fDate3:["Trois dates coexistent en ce moment, à cause des fuseaux UTC+13 et UTC+14 : {0}.","Three dates coexist right now, because of the UTC+13 and UTC+14 zones: {0}."],
  nextDay:["le lendemain","next day"], prevDay:["la veille","previous day"], hAnd:[" et "," and "],
  jPlay:["▶ Lancer","▶ Play"], jPause:["❚❚ Pause","❚❚ Pause"],
  jUp:["<b>{0}</b> : le Soleil est à {1}° au-dessus de l'horizon. Il fait jour.","<b>{0}</b>: the Sun is {1}° above the horizon. It is daytime."],
  jTw:["<b>{0}</b> : le Soleil vient de passer sous l'horizon ({1}°). C'est le crépuscule ou l'aube.","<b>{0}</b>: the Sun is just below the horizon ({1}°). It is dusk or dawn."],
  jDown:["<b>{0}</b> : le Soleil est à {1}° sous l'horizon. Il fait nuit.","<b>{0}</b>: the Sun is {1}° below the horizon. It is night."],
  jNoon:["Il est midi solaire sur le méridien {0}, et minuit sur le méridien {1}.","It is solar noon on the {0} meridian and midnight on the {1} meridian."],
  jDayLen:["<b>{0}</b>, ce jour-là : le jour dure {1} et la nuit {2}.","<b>{0}</b>, that day: the day lasts {1} and the night {2}."],
  jDayAll:["<b>{0}</b>, ce jour-là : le Soleil ne se couche pas, 24 h de jour.","<b>{0}</b>, that day: the Sun does not set, 24 hours of daylight."],
  jDayNone:["<b>{0}</b>, ce jour-là : le Soleil ne se lève pas, 24 h de nuit.","<b>{0}</b>, that day: the Sun does not rise, 24 hours of night."],
  spin:["▶ 24 h","▶ 24 h"], spinStop:["❚❚ Pause","❚❚ Pause"],
  pLoading:["Chargement des données…","Loading data…"], pNoData:["Les données de population n'ont pas pu être chargées.","The population data could not be loaded."],
  pPlay:["▶ Lancer","▶ Play"], pPause:["❚❚ Pause","❚❚ Pause"],
  pObs:["observé","observed"], pEst:["estimation","estimate"], pProj:["projection","projection"], pImf:["prévision du FMI","IMF forecast"],
  pBn:["milliard","billion"], pBn2:["milliards","billion"], pMn:["million","million"], pMn2:["millions","million"],
  pInh:["habitants","people"], pInhOf:["d'habitants","people"], pPerYear:["par an","a year"],
  pWorld:["Monde","World"], pWorldTxt:["<b>Monde</b>, {0} : {1}","<b>World</b>, {0}: {1}"],
  pPick:["Choisissez un pays dans la liste, ou cliquez sur le globe, pour voir sa trajectoire.","Choose a country in the list, or click the globe, to see its path."],
  pPickW:["La courbe est celle du monde. Choisissez un pays dans la liste, ou cliquez sur le globe, pour voir la sienne.","The curve is that of the world. Choose a country in the list, or click the globe, to see its own."],
  pVal:["<b>{0}</b>, {1} : {2}{3}.","<b>{0}</b>, {1}: {2}{3}."], pNone:["<b>{0}</b>, {1} : pas de données.","<b>{0}</b>, {1}: no data."],
  pBand:[" Fourchette : de {0} à {1} (8 chances sur 10).", " Range: {0} to {1} (8 chances in 10)."],
  pLegPop:["Habitants","Inhabitants"], pLegGrowth:["Variation de la population en un an","Population change over one year"], pLegGdp:["PIB par habitant, en dollars à parité de pouvoir d'achat","GDP per capita, in dollars at purchasing power parity"],
  pLegFert:["Enfants par femme","Children per woman"], pLegLife:["Espérance de vie à la naissance, en années","Life expectancy at birth, in years"],
  pLegCo2:["Émissions de CO₂ par habitant, en tonnes par an","CO₂ emissions per capita, in tonnes a year"], pLegUrban:["Part de la population qui vit en ville","Share of the population living in urban areas"],
  pLegDens:["Habitants par km² de terres","People per km² of land"],
  pUDens:["habitants par km²","people per km²"],
  pNoteDens:["Habitants divisés par la superficie des terres, sans les lacs ni les fleuves. Une moyenne cache de grands écarts : presque tous les Égyptiens vivent le long du Nil.","Inhabitants divided by the land area, without lakes and rivers. An average hides large contrasts: almost all Egyptians live along the Nile."],
  pArea:[" Superficie des terres : {0} km².", " Land area: {0} km²."],
  pDataArea:[" Superficies : Our World in Data, d'après {0} (valeurs de {1}).", " Areas: Our World in Data, based on {0} ({1} values)."],
  pUFert:["enfants par femme","children per woman"], pUYears:["ans","years"], pUCo2:["de CO₂ par habitant","of CO₂ per person"], pUUrban:["de population urbaine","urban population"],
  pNoteFert:["Nombre moyen d'enfants qu'aurait une femme au cours de sa vie avec les taux de natalité de l'année. Autour de 2,1, une génération remplace la précédente.","Average number of children a woman would have over her life at the birth rates of that year. Around 2.1, one generation replaces the previous one."],
  pNoteLife:["Nombre d'années que vivrait en moyenne un nouveau-né si les risques de décès de l'année restaient les mêmes toute sa vie.","Number of years a newborn would live on average if the risks of dying of that year stayed the same throughout its life."],
  pNoteCo2:["CO₂ émis par la combustion du charbon, du pétrole et du gaz et par l'industrie, divisé par le nombre d'habitants. Le déboisement n'est pas compté, ni le CO₂ des produits importés.","CO₂ emitted by burning coal, oil and gas and by industry, divided by the number of inhabitants. Deforestation is not counted, nor the CO₂ of imported goods."],
  pNoteUrban:["Chaque pays définit lui-même ce qu'il appelle une ville : les comparaisons entre pays sont approximatives.","Each country defines for itself what it calls a town: comparisons between countries are approximate."],
  pDataX:["Données : Our World in Data, d'après {0} ; série mise à jour le {1}.","Data: Our World in Data, based on {0}; series updated on {1}."],
  pNd:["Pas de données","No data"], pM:["M","M"], pMd:["Md","B"], pK:["k","k"],
  pKeyObs:["observé","observed"], pKeyProj:["projection","projection"], pKeyBand:["fourchette à 80 %","80% range"],
  pChartAria:["{0} : {1}, de {2} à {3}","{0}: {1}, {2} to {3}"],
  pHoverHint:["Survolez la courbe pour lire une valeur ; cliquez pour choisir l'année.","Hover over the curve to read a value; click to choose the year."],
  pDataLocal:["Données du {0} (copie livrée avec le site).","Data of {0} (copy shipped with the site)."],
  pDataRemote:["Données du {0} (mises à jour depuis le dépôt pib-mondial).","Data of {0} (updated from the pib-mondial repository)."],
  eq:["Équateur","Equator"], tc:["Tropique du Cancer","Tropic of Cancer"], tp:["Tropique du Capricorne","Tropic of Capricorn"],
  ac:["Cercle arctique","Arctic Circle"], aa:["Cercle antarctique","Antarctic Circle"],
  cLoading:["Chargement de la carte des continents…","Loading the map of the continents…"],
  cNoMap:["La carte des pays n'a pas pu être chargée. Elle sera demandée de nouveau au retour sur cette vue.","The country map could not be loaded. It will be requested again when you come back to this view."],
  cLive1:["Survolez le globe, ou touchez-le, pour lire le nom du continent. Cliquez sur un continent, ou choisissez-le dans la liste, pour le mettre en valeur.","Hover over the globe, or touch it, to read the name of the continent. Click a continent, or pick it from the list, to highlight it."],
  cLive2:["Choisissez un continent dans la liste, ou cliquez sur le globe.","Pick a continent from the list, or click the globe."],
  cLive3:["La ligne blanche suit la limite habituelle entre l'Europe et l'Asie. Choisissez un lieu pour vous en approcher.","The white line follows the usual boundary between Europe and Asia. Pick a place to zoom in on it."],
  cLive5:["Les côtes de l'Amérique du Sud et de l'Afrique s'emboîtent : la pointe du Brésil se loge dans le golfe de Guinée.","The coasts of South America and Africa fit together: the tip of Brazil tucks into the Gulf of Guinea."],
  cModel7:["<b>Sept continents.</b> C'est le découpage appris au Québec, dans les pays de langue anglaise et en Chine.","<b>Seven continents.</b> This is the division taught in Quebec, in English-speaking countries and in China."],
  cModel6:["<b>Six continents.</b> En France, en Espagne et dans une grande partie de l'Amérique latine, l'Amérique ne forme qu'un seul continent.","<b>Six continents.</b> In France, Spain and much of Latin America, America is a single continent."],
  cModel5:["<b>Cinq continents.</b> Les cinq anneaux du drapeau olympique représentent les cinq continents habités. L'Antarctique, sans habitants permanents, n'est pas compté.","<b>Five continents.</b> The five rings of the Olympic flag stand for the five inhabited continents. Antarctica, which has no permanent inhabitants, is not counted."],
  cModeleu:["<b>Six continents, autrement.</b> En Russie, l'Europe et l'Asie forment un seul continent, l'Eurasie, puisqu'aucun océan ne les sépare.","<b>Six continents, another way.</b> In Russia, Europe and Asia form a single continent, Eurasia, since no ocean separates them."],
  cBtn7:["7 continents","7 continents"], cBtn6:["6 : une seule Amérique","6: one America"], cBtn5:["5 : les anneaux olympiques","5: the Olympic rings"], cBtneu:["6 : l'Eurasie","6: Eurasia"],
  cCard:["<b>{0}</b> : {1} millions de km², {2}\u00a0% des terres. Environ {3} d'habitants.","<b>{0}</b>: {1} million km², {2}% of the land. About {3} people."],
  cCardAnt:["<b>{0}</b> : {1} millions de km², {2}\u00a0% des terres. Aucun habitant permanent : seulement des scientifiques, environ 1\u00a0000 l'hiver et 5\u00a0000 l'été.","<b>{0}</b>: {1} million km², {2}% of the land. No permanent inhabitants: only scientists, about 1,000 in winter and 5,000 in summer."],
  habBn:["{0} milliard","{0} billion"], habBns:["{0} milliards","{0} billion"], habMn:["{0} millions","{0} million"]
};
var MONTHS=[['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
            ['January','February','March','April','May','June','July','August','September','October','November','December']];
var MLEN=[31,28,31,30,31,30,31,31,30,31,30,31];
function t(k){return D[k][li]}
function tf(k){var s=D[k][li]; for(var a=1;a<arguments.length;a++) s=s.replace('{'+(a-1)+'}',arguments[a]); return s;}
function nf(x,n){return x.toLocaleString(li?'en-US':'fr-FR',{minimumFractionDigits:n,maximumFractionDigits:n})}
function coordStr(lat,lon,n){
  if(n===undefined) n=2;
  return nf(Math.abs(lat),n)+'° '+(lat>=0?'N':'S')+'  '+nf(Math.abs(lon),n)+'° '+(lon>=0?'E':(li?'W':'O'));
}
function lonStr(lon){return nf(Math.abs(lon),0)+'° '+(lon>=0?'E':(li?'W':'O'));}
function dateStr(di){var m=0; while(m<11&&di>=MLEN[m]){di-=MLEN[m]; m++;} var d=di+1; return li?MONTHS[1][m]+' '+d:(d===1?'1er':d)+' '+MONTHS[0][m];}
function hourStr(h){var hh=Math.floor(h+1e-9), mm=Math.round((h-hh)*60); if(mm>=60){hh++;mm=0;} return li?pad(hh)+':'+pad(mm)+' UTC':hh+' h '+pad(mm)+' UTC';}
function fold(s){
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ø/g,'o').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss')
    .replace(/[-'’.,()]/g,' ').replace(/\s+/g,' ').trim();
}

/* Grands repères écrits à la main : [latitude, longitude, français, anglais] */
var OCEANS=[[24,-158,"Océan Pacifique","Pacific Ocean"],[-28,-125,"Océan Pacifique","Pacific Ocean"],[31,-42,"Océan Atlantique","Atlantic Ocean"],
  [-24,-14,"Océan Atlantique","Atlantic Ocean"],[-24,78,"Océan Indien","Indian Ocean"],[84,-150,"Océan Arctique","Arctic Ocean"],
  [-61,95,"Océan Austral","Southern Ocean"],[-63,-115,"Océan Austral","Southern Ocean"]];
var SEAS=[[35,18.5,"Mer Méditerranée","Mediterranean Sea"],[15,-75,"Mer des Caraïbes","Caribbean Sea"],[25,-90,"Golfe du Mexique","Gulf of Mexico"],
  [13,114,"Mer de Chine méridionale","South China Sea"],[16,64,"Mer d'Arabie","Arabian Sea"],[14,89,"Golfe du Bengale","Bay of Bengal"],
  [60,-85,"Baie d'Hudson","Hudson Bay"],[56,3,"Mer du Nord","North Sea"],[43.3,34.5,"Mer Noire","Black Sea"],[41.5,51,"Mer Caspienne","Caspian Sea"],
  [20,38.5,"Mer Rouge","Red Sea"],[58,-178,"Mer de Béring","Bering Sea"],[40,135,"Mer du Japon","Sea of Japan"],[-39,160,"Mer de Tasman","Tasman Sea"],
  [-17,155,"Mer de Corail","Coral Sea"],[1,3,"Golfe de Guinée","Gulf of Guinea"],[58,19.8,"Mer Baltique","Baltic Sea"],[74,38,"Mer de Barents","Barents Sea"],
  [57,-146,"Golfe d'Alaska","Gulf of Alaska"],[72,-66,"Baie de Baffin","Baffin Bay"],[-15,42,"Canal du Mozambique","Mozambique Channel"]];
var CONTS=[[8,22,"Afrique","Africa"],[50,16,"Europe","Europe"],[47,90,"Asie","Asia"],[47,-102,"Amérique du Nord","North America"],
  [-12,-58,"Amérique du Sud","South America"],[-24,134,"Océanie","Oceania"],[-82,60,"Antarctique","Antarctica"]];
/* Visites : [latitude, longitude, distance (rayons terrestres), inclinaison°, cap°, nom fr, nom en, légende fr, légende en] */
var TOURS=[
  [30,84,0.36,58,0,"Himalaya","Himalayas","<b>Himalaya.</b> La plaque indienne pousse contre l'Asie depuis 50 millions d'années et soulève la plus haute chaîne du monde. L'Everest atteint 8 849 m.","<b>Himalayas.</b> The Indian plate has been pushing into Asia for 50 million years, raising the highest range on Earth. Everest reaches 8,849 m."],
  [-21,-69,0.42,58,80,"Andes","Andes","<b>Cordillère des Andes.</b> La plaque de Nazca plonge sous l'Amérique du Sud. Résultat : 7 000 km de montagnes, la plus longue chaîne émergée.","<b>The Andes.</b> The Nazca plate dives beneath South America. The result is 7,000 km of mountains, the longest range on land."],
  [46,9.5,0.14,55,0,"Alpes","Alps","<b>Alpes.</b> Elles sont nées de la rencontre de l'Afrique et de l'Europe. Le mont Blanc culmine à 4 806 m.","<b>The Alps.</b> They rose where Africa met Europe. Mont Blanc peaks at 4,806 m."],
  [29.5,31,0.13,0,0,"Vallée du Nil","Nile valley","<b>Le Nil.</b> Un ruban vert de 6 650 km dans le désert : presque toute la population de l'Égypte vit le long du fleuve et dans son delta.","<b>The Nile.</b> A green ribbon 6,650 km long across the desert: almost all of Egypt's population lives along the river and in its delta."],
  [22,9,0.75,0,0,"Sahara","Sahara","<b>Sahara.</b> Le plus grand désert chaud du monde couvre 9 millions de km², presque la surface des États-Unis.","<b>Sahara.</b> The largest hot desert on Earth covers 9 million km², nearly the area of the United States."],
  [-3,-60,0.5,0,0,"Amazonie","Amazon","<b>Amazonie.</b> La plus grande forêt tropicale. L'Amazone y transporte à lui seul près d'un cinquième de l'eau douce que les fleuves apportent aux océans.","<b>The Amazon.</b> The largest tropical forest. The Amazon River alone carries nearly a fifth of all the fresh water that rivers bring to the oceans."],
  [65,-18.5,0.11,0,0,"Islande","Iceland","<b>Islande.</b> L'île est posée sur la dorsale médio-atlantique : l'Amérique du Nord et l'Eurasie s'y écartent d'environ 2 cm par an.","<b>Iceland.</b> The island sits on the Mid-Atlantic Ridge, where North America and Eurasia drift apart by about 2 cm a year."],
  [-3,35.5,0.3,50,0,"Rift est-africain","East African Rift","<b>Rift est-africain.</b> L'Afrique se déchire ici en deux plaques. Les grands lacs et le Kilimandjaro (5 895 m) jalonnent la fracture.","<b>East African Rift.</b> Africa is splitting into two plates here. The great lakes and Kilimanjaro (5,895 m) line the fracture."],
  [36,-5.5,0.07,0,0,"Gibraltar","Gibraltar","<b>Détroit de Gibraltar.</b> Quatorze kilomètres séparent l'Europe de l'Afrique et relient l'Atlantique à la Méditerranée.","<b>Strait of Gibraltar.</b> Fourteen kilometres separate Europe from Africa and link the Atlantic to the Mediterranean."],
  [47.6,-70.2,0.13,0,0,"Saint-Laurent","St. Lawrence","<b>Fleuve Saint-Laurent.</b> Il vide les Grands Lacs dans l'Atlantique par l'un des plus vastes estuaires du monde.","<b>St. Lawrence River.</b> It drains the Great Lakes into the Atlantic through one of the largest estuaries in the world."],
  [-18,147,0.22,0,0,"Grande Barrière","Great Barrier Reef","<b>Grande Barrière de corail.</b> Le plus grand ensemble corallien du monde longe l'Australie sur 2 300 km.","<b>Great Barrier Reef.</b> The largest coral reef system on Earth runs along Australia for 2,300 km."],
  [-84,0,1.25,0,0,"Antarctique","Antarctica","<b>Antarctique.</b> Une calotte de glace épaisse de 2 km en moyenne recouvre le continent. Elle contient la majeure partie de l'eau douce de la planète.","<b>Antarctica.</b> An ice sheet 2 km thick on average covers the continent. It holds most of the planet's fresh water."]
];

/* Cas remarquables de l'étape 3 : [nom fr, nom en, latitude, longitude, distance, phrase fr, phrase en] */
var TZX=[
  ["Chine","China",35,103,1.5,"La Chine s'étend sur cinq fuseaux théoriques mais n'utilise qu'une seule heure, UTC+8, celle de Pékin.","China spans five theoretical zones but uses a single time, UTC+8, that of Beijing."],
  ["Inde","India",22,79,1.2,"L'Inde a choisi une heure unique décalée d'une demi-heure : UTC+5:30.","India chose a single time offset by half an hour: UTC+5:30."],
  ["Népal","Nepal",28,84,0.5,"Le Népal se distingue de son voisin par un quart d'heure : UTC+5:45.","Nepal sets itself apart from its neighbour by a quarter of an hour: UTC+5:45."],
  ["France et Espagne","France and Spain",44,0,0.8,"Le méridien de Greenwich traverse la France et l'Espagne, mais toutes deux sont à UTC+1, comme l'Allemagne.","The Greenwich meridian crosses France and Spain, yet both are on UTC+1, like Germany."],
  ["Russie","Russia",62,95,2.3,"La Russie compte onze fuseaux, de UTC+2 à UTC+12.","Russia has eleven zones, from UTC+2 to UTC+12."],
  ["Australie","Australia",-25,134,1.3,"L'Australie continentale a trois heures : UTC+8 à l'ouest, UTC+9:30 au centre, UTC+10 à l'est.","Mainland Australia has three times: UTC+8 in the west, UTC+9:30 in the centre, UTC+10 in the east."]
];
var JCITIES=[["Montréal","Montreal",45.5,-73.57],["Paris","Paris",48.86,2.35],["Dakar","Dakar",14.7,-17.45],["Tokyo","Tokyo",35.68,139.69],["Sydney","Sydney",-33.87,151.21],["Quito","Quito",-0.18,-78.47]];

/* ---------- niveaux de détail ----------
   maxL : niveau d'images le plus fin ; rank : rang maximal des localités (10 = 5 000 hab., 11 = 1 000, 13 = 100, 14 = hameaux) ;
   elev : relief ; dpr : pixels d'écran par point ; mem : mémoire d'images (Mo). */
var MODES={light:{maxL:1,rank:10,elev:false,dpr:1,mem:110,txt:'mLight'},
           std:{maxL:2,rank:11,elev:true,dpr:1.5,mem:260,txt:'mStd'},
           full:{maxL:3,rank:14,elev:true,dpr:2,mem:460,txt:'mFull'}};
var mode='full', M=MODES.full;

/* ---------- choix mémorisés ----------
   Les réglages du globe et ceux de la leçon sont gardés dans le navigateur : on les retrouve en changeant d'onglet
   comme en rouvrant la page. Sans stockage disponible, tout fonctionne avec les valeurs par défaut. */
var PREF_KEY='terre-choix', SHOWN=['axis','equator','circles','grid','borders','names'];
var prefs={globe:{borders:true,names:true,grid:false,equator:false,circles:false,axis:false,tz:false,sun:false,ex:10,mode:'',sky:false,skyOld:false},
           pop:{ind:'pop',year:0,iso:''},
           cont:{step:0,model:'7'},
           tz:{step:0,a:{lat:45.5,lon:-73.57,n:['Montréal','Montreal']},b:{lat:48.86,lon:2.35,n:['Paris','Paris']}},
           lesson:{step:0,day:null,speed:3,ecl:true,city:0,place:null,show:{axis:true,equator:true,circles:false,grid:false,borders:true,names:true}}};
(function(){
  if(EMBED) return;
  try{
    var d=JSON.parse(localStorage.getItem(PREF_KEY)||'null'); if(!d) return;
    ['globe','lesson','tz','cont'].forEach(function(g){ if(d[g]) for(var k in prefs[g]) if(d[g][k]!==undefined&&typeof d[g][k]===typeof prefs[g][k]||(prefs[g][k]===null&&d[g][k]!==undefined)) prefs[g][k]=d[g][k]; });
    var L=prefs.lesson; L.step=clamp(L.step|0,0,4); L.speed=clamp(L.speed|0,0,6);
    var S0={axis:true,equator:true,circles:false,grid:false,borders:true,names:true};
    if(!L.show||typeof L.show!=='object'||Array.isArray(L.show)) L.show=S0; else for(var sk in S0) if(typeof L.show[sk]!=='boolean') L.show[sk]=S0[sk];
    if(L.day!==null) L.day=clamp(L.day|0,0,364);
    if(L.place&&!(typeof L.place.lat==='number'&&typeof L.place.lon==='number'&&L.place.n&&L.place.n.length===2)){L.place=null;}
    if(!(L.city>=0&&L.city<6)) L.city=L.place?-1:0;
    prefs.globe.ex=clamp(prefs.globe.ex|0,1,30);
    prefs.tz.step=clamp(prefs.tz.step|0,0,4);
    prefs.cont.step=clamp(prefs.cont.step|0,0,4); if(!/^(7|6|5|eu)$/.test(prefs.cont.model)) prefs.cont.model='7';
    ['a','b'].forEach(function(k){var c=prefs.tz[k]; if(!(c&&typeof c.lat==='number'&&typeof c.lon==='number'&&c.n&&c.n.length===2)) prefs.tz[k]=k==='a'?{lat:45.5,lon:-73.57,n:['Montréal','Montreal']}:{lat:48.86,lon:2.35,n:['Paris','Paris']};});
    if(!MODES[prefs.globe.mode]) prefs.globe.mode='';
    if(d.pop){ if(/^(pop|growth|dens|gdp|fert|life|co2|urban)$/.test(d.pop.ind)) prefs.pop.ind=d.pop.ind; if(typeof d.pop.year==='number') prefs.pop.year=d.pop.year|0; if(typeof d.pop.iso==='string'&&d.pop.iso.length<=3) prefs.pop.iso=d.pop.iso; }
  }catch(e){}
})();
function savePrefs(){
  if(EMBED) return;
  prefs.globe.mode=modeChosen?mode:''; if(!soft) prefs.globe.ex=opt.ex;
  if(pop.on){ prefs.pop.ind=pop.want||pop.ind; prefs.pop.year=pop.today?0:pop.year; prefs.pop.iso=pop.iso; try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){} return; }
  if(cont.on){ prefs.cont.step=cont.step; prefs.cont.model=cont.model; try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){} return; }
  if(tz.on){ prefs.tz.step=tz.step; prefs.tz.a=tz.a; prefs.tz.b=tz.b; try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){} return; }
  var o=lesson.on?prefs.lesson.show:prefs.globe;
  SHOWN.forEach(function(k){o[k]=lesson.on&&lesson.auto[k]?false:opt[k];});      /* ce qu'une étape a allumé n'est pas un choix */
  if(lesson.on){
    var L=prefs.lesson; L.step=lesson.step; L.day=lesson.today?null:sunSt.day; L.speed=Math.max(0,SPEEDS.indexOf(speed)); L.ecl=lesson.ecl; L.city=lesson.city; L.place=lesson.place;
  } else { prefs.globe.sun=opt.sun; prefs.globe.tz=opt.tz; }
  try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}
}

/* ---------- état ---------- */
var lesson={on:false,step:0,follow:null,elev:0.14,ecl:true,city:0,place:null,day:null,today:true,saved:null,auto:{},tilt:23.44};
var cam={lat:22,lon:8,range:3.4,heading:0,tilt:0};
var opt={borders:true,names:true,grid:false,equator:false,circles:false,axis:false,tz:false,ex:10,sun:false};
var SPEEDS=[0.1,0.25,0.5,1,2,4,8], speed=1;      /* heures simulées par seconde */
var soft=false, modeChosen=false;
var sunSt={day:171,hour:12,playing:false};
var dirty=true, inited=false, gl=null, glCtx=null, glGen=0, frameNo=0, lastT=0;       /* glGen change à chaque perte du contexte WebGL : ce qui a été demandé avant est périmé */
var eye=[0,0,0], fwd=[0,0,0], rgt=[0,0,0], upv=[0,0,0], eyeD=1, W=1, H=1, DPR=1, aspect=1, VP=new Float32Array(16), SVP=new Float32Array(16);
var tz={on:false,step:0,a:null,b:null,note:-1,saved:null,n:1}, pins=[];       /* n : nombre de minuits UTC passés dans la leçon, pour qu'une date garde sa couleur */
var pop={on:false,want:'',ind:'pop',year:0,iso:'',today:true,playing:false,acc:0,stop:0,step:-1,saved:null};
var cont={on:false,step:0,model:'7',sel:0,place:-1,saved:null};       /* leçon « Continents » : étape, découpage, continent et lieu choisis */
var hover=null, pin=null, measure={on:false,pts:[]}, fly=null, zoomTo=null, anchor=null, tourMsg=null;
var msgEl=$('gMsg'), foot=document.querySelector('.gfoot');

function ll2v(lat,lon){var f=lat*DEG, l=lon*DEG, c=Math.cos(f); return [c*Math.cos(l), Math.sin(f), -c*Math.sin(l)];}
function v2ll(v){return {lat:Math.asin(clamp(v[1],-1,1))/DEG, lon:Math.atan2(-v[2],v[0])/DEG};}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l];}

var busyMsg=false, msgKey='';
function showKey(key,bad){ showMsg(t(key),bad); msgKey=key; }       /* message tiré des textes : il suit la langue */
function showMsg(html,bad){
  busyMsg=false; msgKey='';
  if(!html){msgEl.hidden=true; dirty=true; return;}
  msgEl.innerHTML=html; msgEl.hidden=false; msgEl.classList.toggle('bad',!!bad); dirty=true;
}

/* ---------- relief ---------- */
var EW=0, EH=0, elev=null, elevVer=0, elevState=0;
function elevAt(lat,lon){     /* altitude en mètres, interpolée ; 0 sans relief (mode léger) ou tant que la grille n'est pas arrivée */
  if(!elev||!M.elev) return 0;
  var x=(lon+180)/360*EW-0.5, y=(90-lat)/180*EH-0.5;
  var x0=Math.floor(x), y0=Math.floor(y), fx=x-x0, fy=y-y0;
  var xa=((x0%EW)+EW)%EW, xb=(xa+1)%EW, ya=clamp(y0,0,EH-1), yb=clamp(y0+1,0,EH-1);
  var a=elev[ya*EW+xa], b=elev[ya*EW+xb], c=elev[yb*EW+xa], d=elev[yb*EW+xb];
  return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
}
function loadBitmap(url){
  return fetch(url).then(function(r){ if(!r.ok) throw new Error(url); return r.blob(); })
    .then(function(b){ return createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}); });
}
function loadElev(){
  if(elevState) return Promise.resolve();
  elevState=1;
  return loadBitmap('data/elev.png').then(function(bmp){
    var c=document.createElement('canvas'); c.width=bmp.width; c.height=bmp.height;
    var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(bmp,0,0);
    var d=x.getImageData(0,0,c.width,c.height).data, n=c.width*c.height, e=new Int16Array(n);
    for(var i=0;i<n;i++) e[i]=(d[i*4]<<8|d[i*4+1])-11000;
    EW=c.width; EH=c.height; elev=e; elevVer++; elevState=2; rebuildLines(); dirty=true;
  }).catch(function(){elevState=0;});
}

/* ---------- WebGL ---------- */
/* Les shaders sont écrits en GLSL ES 1.00 : ils tournent aussi bien avec WebGL 2 qu'avec WebGL 1. */
var FP='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
var VS_TILE='attribute vec3 aDir; attribute float aElev; attribute vec2 aUV;\n'+
  'uniform mat4 uVP; uniform float uEx; varying vec2 vUV; varying vec3 vN;\n'+
  'void main(){ vUV=aUV; vN=aDir; gl_Position=uVP*vec4(aDir*(1.0+max(aElev,0.0)*uEx),1.0); }';
var FS_TILE=FP+'varying vec2 vUV; varying vec3 vN; uniform sampler2D uTex; uniform sampler2D uNight; uniform sampler2D uTz; uniform sampler2D uPal; uniform vec3 uSun; uniform float uSunOn; uniform float uNightOn; uniform float uTzOn;\n'+
  'void main(){ vec3 c=texture2D(uTex,vUV).rgb; vec3 n=normalize(vN);\n'+
  ' vec2 q=vec2(atan(-n.z,n.x)*0.15915494+0.5, 0.5-asin(clamp(n.y,-1.0,1.0))*0.31830989);\n'+
  ' if(uSunOn>0.5){ float d=dot(n,uSun); float day=smoothstep(-0.10,0.10,d);\n'+
  '  vec3 lit=c*(0.74+0.26*smoothstep(0.0,0.7,d)); vec3 dark=c*vec3(0.05,0.07,0.13);\n'+
  '  if(uNightOn>0.5){ dark=max(dark,texture2D(uNight,q).rgb*1.35); }\n'+
  '  c=mix(dark,lit,day); }\n'+
  ' if(uTzOn>0.5){ float z=texture2D(uTz,q).r*255.0; vec4 p=texture2D(uPal,vec2((z+0.5)/256.0,0.5)); c=mix(c,p.rgb,p.a); }\n'+
  ' gl_FragColor=vec4(c,1.0); }';
var VS_LINE='attribute vec3 aDir; attribute float aElev;\n'+
  'uniform mat4 uVP; uniform float uEx; uniform vec3 uEye; varying float vVis;\n'+
  'void main(){ vVis=dot(aDir,uEye)-1.0; gl_Position=uVP*vec4(aDir*(1.0005+max(aElev,0.0)*uEx),1.0); }';
var FS_LINE=FP+'varying float vVis; uniform vec4 uColor; uniform float uFade;\n'+
  'void main(){ if(vVis<0.0) discard; gl_FragColor=vec4(uColor.rgb,uColor.a*smoothstep(0.0,uFade,vVis)); }';
var VS_ATMO='attribute vec2 aP; varying vec2 vP;\nvoid main(){ vP=aP; gl_Position=vec4(aP,0.0,1.0); }';
var FS_ATMO=FP+'varying vec2 vP; uniform vec3 uEye; uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform vec3 uSun; uniform float uSunOn;\n'+
  'void main(){ vec3 dir=normalize(uF+vP.x*uR+vP.y*uU); float tca=-dot(uEye,dir); float b2=dot(uEye,uEye)-tca*tca; float a=0.0; vec3 P=uEye;\n'+
  ' if(tca>0.0){ if(b2>1.0){ a=exp(-(sqrt(b2)-1.0)/0.02)*0.7; P=uEye+dir*tca; } else { a=pow(b2,5.0)*0.3; P=uEye+dir*(tca-sqrt(1.0-b2)); } }\n'+
  ' if(uSunOn>0.5) a*=mix(0.07,1.0,smoothstep(-0.3,0.25,dot(normalize(P),uSun)));\n'+
  ' gl_FragColor=vec4(vec3(0.34,0.60,1.0)*a,1.0); }';
var VS_STAR='attribute vec4 aP; uniform mat4 uVP; uniform float uSize; varying float vB;\n'+
  'void main(){ vB=aP.w; vec4 p=uVP*vec4(aP.xyz,1.0); gl_Position=vec4(p.xy,p.w*0.9999,p.w); gl_PointSize=uSize*(0.7+aP.w); }';
var FS_STAR=FP+'varying float vB;\nvoid main(){ gl_FragColor=vec4(vec3(0.82,0.88,1.0)*(0.25+0.75*vB),1.0); }';
/* le globe céleste : la sphère sombre (rayon lancé par pixel), puis les étoiles en points ronds, cachées derrière l'horizon */
var FS_SKY=FP+'varying vec2 vP; uniform vec3 uEye; uniform vec3 uR; uniform vec3 uU; uniform vec3 uF;\n'+
  'void main(){ vec3 dir=normalize(uF+vP.x*uR+vP.y*uU); float tca=-dot(uEye,dir); float b2=dot(uEye,uEye)-tca*tca; vec3 c=vec3(0.031,0.047,0.106);\n'+
  ' if(tca>0.0&&b2<1.0){ c=mix(vec3(0.030,0.050,0.120),vec3(0.050,0.082,0.180),sqrt(1.0-b2)); }\n'+
  ' else if(tca>0.0){ c+=vec3(0.10,0.16,0.32)*exp(-(sqrt(b2)-1.0)/0.012)*0.5; }\n'+
  ' gl_FragColor=vec4(c,1.0); }';
var VS_SSTAR='attribute vec4 aP; attribute vec3 aC; uniform mat4 uVP; uniform vec3 uEye; uniform float uK; varying vec3 vC; varying float vVis;\n'+
  'void main(){ vC=aC; vVis=dot(aP.xyz,uEye)-1.0; gl_Position=uVP*vec4(aP.xyz*1.001,1.0); gl_PointSize=max(1.5,aP.w*uK); }';
var FS_SSTAR=FP+'varying vec3 vC; varying float vVis;\n'+
  'void main(){ if(vVis<0.0) discard; vec2 d=gl_PointCoord-0.5; float r=dot(d,d); if(r>0.25) discard; gl_FragColor=vec4(vC,smoothstep(0.25,0.06,r)); }';

function program(vs,fs,attribs,names){
  function sh(type,src){var s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)||'shader'); return s;}
  var p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
  attribs.forEach(function(n,i){gl.bindAttribLocation(p,i,n);});
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)||'link');
  var u={p:p}; names.forEach(function(n){u[n]=gl.getUniformLocation(p,n);}); return u;
}
function getGL(){     /* WebGL 2 si possible, sinon WebGL 1 avec l'extension des « vertex arrays » */
  var o={antialias:true,alpha:false}, g=null, kinds=['webgl2','webgl','experimental-webgl'];
  for(var i=0;i<kinds.length&&!g;i++){ try{g=glc.getContext(kinds[i],o);}catch(e){g=null;} }
  if(!g) return null;
  if(!g.createVertexArray){
    var x=g.getExtension('OES_vertex_array_object'); if(!x) return null;
    g.createVertexArray=function(){return x.createVertexArrayOES();};
    g.bindVertexArray=function(v){x.bindVertexArrayOES(v);};
    g.deleteVertexArray=function(v){x.deleteVertexArrayOES(v);};
  }
  return g;
}
var pTile,pLine,pAtmo,pStar,pSky,pSStar, aniso=null, nightTex=null, starVao=null, triVao=null, STARS=1500, ibos={};

function ibo(sx,sy){
  var k=sx+'x'+sy; if(ibos[k]) return ibos[k];
  var a=new Uint16Array(sx*sy*6), n=0, w=sx+1;
  for(var j=0;j<sy;j++) for(var i=0;i<sx;i++){var p=j*w+i; a[n++]=p; a[n++]=p+w; a[n++]=p+1; a[n++]=p+1; a[n++]=p+w; a[n++]=p+w+1;}
  var b=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW);
  return (ibos[k]={buf:b,count:a.length});
}

/* ---------- tuiles ---------- */
var meta=[{cols:1,rows:1,w:4096,h:2048},{cols:10,rows:5,w:1024,h:1024},{cols:10,rows:5,w:2048,h:2048}];
var tiles=new Map(), loading=0, usedBytes=0;
function tileAt(L,c,r){
  var key=L+'/'+c+'_'+r, tl=tiles.get(key); if(tl) return tl;
  var m=meta[L], lon0=-180+c*360/m.cols, lon1=lon0+360/m.cols, lat1=90-r*180/m.rows, lat0=lat1-180/m.rows;
  var cen=ll2v((lat0+lat1)/2,(lon0+lon1)/2), rad=0;
  for(var j=0;j<=2;j++) for(var i=0;i<=2;i++){var a=Math.acos(clamp(dot(cen,ll2v(lat0+(lat1-lat0)*j/2,lon0+(lon1-lon0)*i/2)),-1,1)); if(a>rad) rad=a;}
  var span=360/m.cols;
  tl={L:L,c:c,r:r,key:key,lon0:lon0,lon1:lon1,lat0:lat0,lat1:lat1,cen:cen,rad:L?rad:Math.PI,chord:L?2*Math.sin(rad/2):2,
      sx:L?(span>30?(L>1?128:64):96):256, sy:L?(span>30?(L>1?128:64):96):128,
      state:0,tex:null,vao:null,vbo:null,ver:-1,used:0,bytes:m.w*m.h*4*1.34};
  tiles.set(key,tl); return tl;
}
function buildMesh(tl){
  var sx=tl.sx, sy=tl.sy, a=new Float32Array((sx+1)*(sy+1)*6), k=0;
  for(var j=0;j<=sy;j++){
    var lat=tl.lat1-(tl.lat1-tl.lat0)*j/sy, sf=Math.sin(lat*DEG), cf=Math.cos(lat*DEG);
    if(Math.abs(lat)>89.9999) cf=0;
    for(var i=0;i<=sx;i++){
      var lon=tl.lon0+(tl.lon1-tl.lon0)*i/sx, l=lon*DEG;
      a[k++]=cf*Math.cos(l); a[k++]=sf; a[k++]=-cf*Math.sin(l); a[k++]=elevAt(lat,lon)/6371008.8; a[k++]=i/sx; a[k++]=j/sy;
    }
  }
  if(!tl.vao){
    tl.vao=gl.createVertexArray(); tl.vbo=gl.createBuffer();
    gl.bindVertexArray(tl.vao); gl.bindBuffer(gl.ARRAY_BUFFER,tl.vbo);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,1,gl.FLOAT,false,24,12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,2,gl.FLOAT,false,24,16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo(sx,sy).buf);
  } else { gl.bindVertexArray(tl.vao); gl.bindBuffer(gl.ARRAY_BUFFER,tl.vbo); }
  gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW); gl.bindVertexArray(null);
  tl.ver=elevVer;
}
function makeTex(bmp,repeatS,mips){
  var tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeatS?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(mips){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4); }
  else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  return tex;
}
function retryDelay(n){ return Math.min(60000,1000*Math.pow(2,n)); }
var softFails={};
function loadTile(tl){
  var gen=glGen;
  tl.state=1; loading++;
  loadBitmap('tiles/'+tl.L+'/'+tl.c+'_'+tl.r+'.jpg').then(function(bmp){
    if(gen!==glGen){ if(bmp.close) bmp.close(); return; }       /* contexte perdu entre-temps : la tuile sera redemandée */
    tl.tex=makeTex(bmp,tl.L===0,true); if(bmp.close) bmp.close();
    tl.state=2; tl.used=frameNo; usedBytes+=tl.bytes;
    if(tl.L===0){ stage.removeAttribute('aria-busy'); if(busyMsg){busyMsg=false; showMsg('');} }
  }).catch(function(){
    if(gen!==glGen) return;
    tl.state=3; if(tl.L===0){ showKey('noData',true); busyMsg=true; }       /* busyMsg : le message s'efface quand l'image arrive enfin */
    tl.fails=(tl.fails||0)+1;        /* nouvel essai après 2, 4, 8… secondes (60 au plus), si la tuile est encore demandée */
    setTimeout(function(){ if(gen===glGen&&tl.state===3){ tl.state=0; dirty=true; } },retryDelay(tl.fails));
  }).then(function(){ loading--; dirty=true; });
}
function evict(){
  var BUDGET=M.mem*(coarse?0.6:1)*1048576;
  if(usedBytes<=BUDGET) return;
  var old=[]; tiles.forEach(function(tl){ if(tl.state===2&&tl.L>0&&tl.used<frameNo-1) old.push(tl); });
  old.sort(function(a,b){return a.used-b.used});
  for(var i=0;i<old.length&&usedBytes>BUDGET*0.85;i++){
    var tl=old[i]; gl.deleteTexture(tl.tex); gl.deleteBuffer(tl.vbo); gl.deleteVertexArray(tl.vao);
    usedBytes-=tl.bytes; tiles.delete(tl.key);
  }
}
function visible(tl){   /* la tuile est-elle devant l'horizon et dans le champ ? (sphère englobante, test prudent) */
  if(tl.L===0) return true;
  var eh=[eye[0]/eyeD,eye[1]/eyeD,eye[2]/eyeD];
  if(Math.acos(clamp(dot(tl.cen,eh),-1,1))>Math.acos(1/eyeD)+tl.rad+0.05) return false;
  var v=[tl.cen[0]-eye[0],tl.cen[1]-eye[1],tl.cen[2]-eye[2]], x=dot(v,rgt), y=dot(v,upv), z=dot(v,fwd), r=tl.chord+0.06;
  var hh=Math.atan(TANV*aspect), ch=Math.cos(hh), sh=Math.sin(hh), cv=Math.cos(FOV/2), sv=Math.sin(FOV/2);
  return Math.abs(x)*ch-z*sh<=r && Math.abs(y)*cv-z*sv<=r;
}
/* Détail utile à l'endroit d'une tuile : angle au sol que couvre un pixel d'écran à cette distance.
   Un niveau sert là où le précédent serait étiré de plus de 1,6 fois. */
function texel(L){return TAU/(meta[L].cols*meta[L].w);}
function pixelAt(tl){
  var d=Math.hypot(tl.cen[0]-eye[0],tl.cen[1]-eye[1],tl.cen[2]-eye[2])-tl.chord*0.75;
  return Math.max(d,eyeD-1,cam.range*0.6)*2*TANV/(H*(soft?1:DPR));
}
function maxLevel(){return Math.min(meta.length-1,M.maxL);}
function wantedLevel(){
  var px=Math.max(eyeD-1,cam.range*0.6)*2*TANV/(H*(soft?1:DPR)), top=maxLevel();
  for(var L=0;L<top;L++) if(texel(L)<=px*1.6) return L;
  return top;
}

/* ---------- lignes ---------- */
var lineSets={};
function lineSet(name,polys,color,deg){    /* polys : listes [lon,lat,lon,lat…] en centièmes de degré (ou en degrés si deg) */
  var n=0; polys.forEach(function(p){n+=p.length/2-1;});
  if(soft){
    var sc=deg?1:0.01;
    softLines[name]={color:color,arr:polys.map(function(p){
      var f=new Float32Array(p.length/2*3);
      for(var i=0,j=0;i<p.length;i+=2){var v=ll2v(p[i+1]*sc,p[i]*sc); f[j++]=v[0]; f[j++]=v[1]; f[j++]=v[2];}
      return f; })};
    return;
  }
  if(!gl){ lineSets[name]={vao:null,vbo:null,count:0,color:color,polys:polys,deg:deg}; return; }       /* contexte perdu : tracé au retour */
  var a=new Float32Array(n*8), k=0, s=deg?1:0.01;
  function put(lon,lat){var v=ll2v(lat,lon); a[k++]=v[0]; a[k++]=v[1]; a[k++]=v[2]; a[k++]=elevAt(lat,lon)/6371008.8;}
  polys.forEach(function(p){ for(var i=0;i+3<p.length;i+=2){ put(p[i]*s,p[i+1]*s); put(p[i+2]*s,p[i+3]*s); } });
  var old=lineSets[name];
  if(old){gl.deleteBuffer(old.vbo); gl.deleteVertexArray(old.vao);}
  var vao=gl.createVertexArray(), vbo=gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,vbo); gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,1,gl.FLOAT,false,16,12);
  gl.bindVertexArray(null);
  lineSets[name]={vao:vao,vbo:vbo,count:n*2,color:color,polys:polys,deg:deg};
}
var EPS0=23.44;          /* inclinaison réelle de l'axe, en degrés */
function axTilt(){ return lesson.on?lesson.tilt:EPS0; }        /* la leçon « Jour et nuit » peut redresser ou coucher l'axe */
/* Tropiques à ±ε, cercles polaires à ±(90° − ε) : ils suivent l'inclinaison. Axe droit ou couché, ils se confondent avec l'équateur ou les pôles et ne sont pas tracés. */
function circleList(){
  var e=axTilt(), L=[[0,'eq']];
  if(e>0.5&&e<89.5) L.push([e,'tc'],[-e,'tp'],[90-e,'ac'],[e-90,'aa']);
  return L;
}
var circTilt=null;
function buildCircles(){
  var circ=[]; circTilt=axTilt();
  circleList().forEach(function(c){ if(!c[0]) return; var p=[]; for(var i=-180;i<=180;i+=1) p.push(i,c[0]); circ.push(p); });
  lineSet('circles',circ,[1,0.80,0.30,0.85],true);
}
function syncCircles(){ if(axTilt()!==circTilt){ buildCircles(); dirty=true; } }
function buildGraticule(){
  var grid=[], circ=[], eq=[], i, j, p;
  for(i=-180;i<180;i+=10){p=[]; for(j=-85;j<=85;j+=1) p.push(i,j); grid.push(p);}
  for(j=-80;j<=80;j+=10){ if(!j) continue; p=[]; for(i=-180;i<=180;i+=1) p.push(i,j); grid.push(p);}
  p=[]; for(i=-180;i<=180;i+=1) p.push(i,0); eq.push(p);
  lineSet('equator',eq,[1,0.80,0.30,0.9],true);
  lineSet('grid',grid,[0.72,0.80,1,0.26],true);
  buildCircles();
}
function rebuildLines(){ if(soft) return; for(var k in lineSets){var s=lineSets[k]; lineSet(k,s.polys,s.color,s.deg);} }

/* ---------- lieux ---------- */
var places=null, placesFail=0;   /* {countries:[{n:[fr,en],lat,lon,v,rank,k}], cities:[…]} */
function loadPlaces(){
  return fetch('data/places.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    var cs=d.countries.map(function(c){return {n:[c[0],c[1]],lat:c[2],lon:c[3],rank:c[4]/10,span:c[5],v:ll2v(c[2],c[3]),k:null,type:0};});
    places={countries:cs,cities:[],ends:[],admins:d.admins||[]};
    placesFail=0; addCities(d.cities); needSmall();
  }).catch(function(){ if(places) return; placesFail++; setTimeout(loadPlaces,retryDelay(placesFail)); });
}
function addCities(rows){      /* rows triées par rang ; ends[r] = nombre de villes de rang <= r */
  var ct=places.cities;         /* objets légers : le vecteur v et les clés de recherche ne sont calculés qu'au besoin */
  rows.forEach(function(c){ct.push({n:[c[0],c[1]||c[0]],ci:c[2],lat:c[3],lon:c[4],pop:c[5],rank:c[6],cap:c[7],ai:c[8],v:null,k:null,type:1});});
  var ends=[], r=0;
  for(var i=0;i<ct.length;i++){ while(r<ct[i].rank) ends[r++]=i; }
  while(r<=15) ends[r++]=ct.length;
  places.ends=ends; dirty=true; prefold();
}
/* Clés de recherche : le nom en minuscules sans accents, précédé d'une espace (un mot commence donc toujours par ' ').
   Elles sont préparées par paquets pendant les temps morts, pour que la première recherche ne fige pas la page. */
function keyOf(s){ return ' '+(/^[A-Za-z]+( [A-Za-z]+)*$/.test(s)?s.toLowerCase():fold(s)); }
function setKeys(o){ o.k=keyOf(o.n[0]); o.k2=o.n[1]===o.n[0]?o.k:keyOf(o.n[1]); }
var foldAt=0, foldBusy=false;
function prefold(){
  if(foldBusy||!places) return;
  var ct=places.cities; if(foldAt>=ct.length) return;
  foldBusy=true;
  (window.requestIdleCallback||function(f){return setTimeout(f,30);})(function(){
    for(var end=Math.min(ct.length,foldAt+12000); foldAt<end; foldAt++) if(ct[foldAt].k===null) setKeys(ct[foldAt]);
    foldBusy=false; prefold();
  });
}
/* Fichiers de lieux supplémentaires, du plus peuplé au moins peuplé. Chacun n'est chargé que si le mode le permet
   et quand on en a besoin : le premier tout de suite, les autres à la première recherche ou au zoom rapproché. */
var EXTRA=[['places-small.json',11],['places-tiny.json',12],['places-hamlets.json',14]], extraAt=0, extraBusy=false;
function needPlaces(rank){
  if(extraBusy||!places||extraAt>=EXTRA.length||EXTRA[extraAt][1]>Math.min(rank,M.rank)) return;
  extraBusy=true;
  fetch('data/'+EXTRA[extraAt][0]).then(function(r){return r.json()}).then(function(d){
    addCities(d.cities); extraAt++; extraBusy=false;
    if(!qPop.hidden) renderSearch(); if(!jqPop.hidden) jqRender();
    needPlaces(rank);
  }).catch(function(){ setTimeout(function(){extraBusy=false;},4000); });       /* pas de nouvel essai immédiat à chaque frappe */
}
function needSmall(){needPlaces(11);}
function fixed(list,type){return list.map(function(o){return {n:[o[2],o[3]],lat:o[0],lon:o[1],v:ll2v(o[0],o[1]),type:type};});}
var oceans=fixed(OCEANS,2), seas=fixed(SEAS,3), conts=fixed(CONTS,4);

/* ---------- caméra ---------- */
function minRange(){return Math.max(0.035,(opt.ex*9000/6371008.8*1.25+0.004)/Math.cos(cam.tilt));}
function clampCam(){
  cam.lat=clamp(cam.lat,-90,90); cam.lon=wrap180(cam.lon);
  cam.tilt=clamp(cam.tilt,0,80*DEG*clamp((3.2-cam.range)/1.6,0,1));
  cam.range=clamp(cam.range,minRange(),14);
  cam.heading=Math.atan2(Math.sin(cam.heading),Math.cos(cam.heading));
}
function updateCam(){
  var f=cam.lat*DEG, l=cam.lon*DEG, sf=Math.sin(f), cf=Math.cos(f), sl=Math.sin(l), cl=Math.cos(l);
  var U=[cf*cl,sf,-cf*sl], E=[-sl,0,-cl], N=[-sf*cl,cf,sf*sl];
  var ch=Math.cos(cam.heading), sh=Math.sin(cam.heading), ct=Math.cos(cam.tilt), st=Math.sin(cam.tilt);
  var F=[N[0]*ch+E[0]*sh, N[1]*ch+E[1]*sh, N[2]*ch+E[2]*sh];
  for(var i=0;i<3;i++){
    eye[i]=U[i]+cam.range*(U[i]*ct-F[i]*st);
    fwd[i]=-U[i]*ct+F[i]*st;
    upv[i]=F[i]*ct+U[i]*st;
  }
  var r=cross(fwd,upv); rgt[0]=r[0]; rgt[1]=r[1]; rgt[2]=r[2];
  eyeD=Math.hypot(eye[0],eye[1],eye[2]);
  var relief=opt.ex*9000/6371008.8, near=Math.max(1e-4,(eyeD-1-relief)*0.5), far=Math.sqrt(Math.max(eyeD*eyeD-1,0))+0.6;
  var fy=1/TANV, fx=fy/aspect, A=(far+near)/(near-far), B=2*far*near/(near-far);
  var ex=-dot(rgt,eye), ey=-dot(upv,eye), ez=dot(fwd,eye);
  /* VP = projection × vue, colonnes d'abord */
  for(i=0;i<3;i++){ VP[i*4]=fx*rgt[i]; VP[i*4+1]=fy*upv[i]; VP[i*4+2]=-A*fwd[i]; VP[i*4+3]=fwd[i]; }
  VP[12]=fx*ex; VP[13]=fy*ey; VP[14]=A*ez+B; VP[15]=-ez;
  /* étoiles : même orientation, sans translation */
  var A2=-1.0002, B2=-0.02;
  for(i=0;i<3;i++){ SVP[i*4]=fx*rgt[i]; SVP[i*4+1]=fy*upv[i]; SVP[i*4+2]=-A2*fwd[i]; SVP[i*4+3]=fwd[i]; }
  SVP[12]=0; SVP[13]=0; SVP[14]=B2; SVP[15]=0;
}
function pick(x,y){      /* point du globe (niveau de la mer) sous le pixel (x, y), ou null */
  var nx=(2*x/W-1)*TANV*aspect, ny=(1-2*y/H)*TANV;
  var d=norm([fwd[0]+rgt[0]*nx+upv[0]*ny, fwd[1]+rgt[1]*nx+upv[1]*ny, fwd[2]+rgt[2]*nx+upv[2]*ny]);
  var b=dot(eye,d), c=eyeD*eyeD-1, q=b*b-c;
  if(q<0||b>0) return null;
  var s=-b-Math.sqrt(q);
  return [eye[0]+d[0]*s, eye[1]+d[1]*s, eye[2]+d[2]*s];
}
function project(v,h){    /* vecteur unitaire (et altitude relative h) -> pixel, ou null si derrière l'horizon ou hors champ */
  if(dot(v,eye)<1.0) return null;
  var s=1+(h||0), x=v[0]*s-eye[0], y=v[1]*s-eye[1], z=v[2]*s-eye[2];
  var zf=x*fwd[0]+y*fwd[1]+z*fwd[2]; if(zf<=1e-6) return null;
  var px=(x*rgt[0]+y*rgt[1]+z*rgt[2])/(zf*TANV*aspect), py=(x*upv[0]+y*upv[1]+z*upv[2])/(zf*TANV);
  return [(px*0.5+0.5)*W,(0.5-py*0.5)*H];
}
function grabTo(P,x,y){   /* déplace le point visé pour que le point P du globe vienne sous le pixel (x, y) */
  var g=v2ll(P);
  for(var k=0;k<4;k++){
    clampCam(); updateCam();
    var c=pick(x,y); if(!c) return false;
    var q=v2ll(c);
    cam.lon+=wrap180(g.lon-q.lon); cam.lat=clamp(cam.lat+clamp(g.lat-q.lat,-40,40),-90,90);
  }
  clampCam(); updateCam(); return true;
}
function homeRange(){     /* distance d'où la Terre entière tient dans le cadre */
  var half=Math.min(FOV/2,Math.atan(TANV*aspect))*0.86;
  return clamp(1/Math.sin(half)-1,2.4,13);
}
function stopMotion(){fly=null; zoomTo=null; anchor=null;}
function flyTo(o){
  var to={lat:o.lat,lon:o.lon,range:o.range===undefined?cam.range:o.range,heading:o.heading||0,tilt:o.tilt||0};
  stopMotion();
  if(reduce){cam.lat=to.lat; cam.lon=to.lon; cam.range=to.range; cam.heading=to.heading; cam.tilt=to.tilt; dirty=true; return;}
  var a=ll2v(cam.lat,cam.lon), b=ll2v(to.lat,to.lon), ang=Math.acos(clamp(dot(a,b),-1,1));
  var dh=to.heading-cam.heading; dh=Math.atan2(Math.sin(dh),Math.cos(dh));
  fly={a:a,b:b,ang:ang,r0:cam.range,r1:to.range,h0:cam.heading,dh:dh,t0:cam.tilt,t1:to.tilt,
       bump:Math.max(0,Math.min(2.2,ang*1.3)-Math.max(cam.range,to.range)*0.6),s:0,
       dur:clamp(0.9+ang*0.9+Math.abs(Math.log(to.range/cam.range))*0.35,0.9,3.6)};
}
function step(dt){
  if(fly){
    fly.s=Math.min(1,fly.s+dt/fly.dur);
    var s=fly.s, e=s*s*(3-2*s), v;
    if(fly.ang<1e-6) v=fly.b;
    else{var sa=Math.sin(fly.ang), k0=Math.sin((1-e)*fly.ang)/sa, k1=Math.sin(e*fly.ang)/sa; v=norm([fly.a[0]*k0+fly.b[0]*k1,fly.a[1]*k0+fly.b[1]*k1,fly.a[2]*k0+fly.b[2]*k1]);}
    var g=v2ll(v); cam.lat=g.lat; cam.lon=g.lon;
    cam.range=Math.exp(Math.log(fly.r0)+(Math.log(fly.r1)-Math.log(fly.r0))*e)+fly.bump*Math.sin(Math.PI*e);
    cam.heading=fly.h0+fly.dh*e; cam.tilt=fly.t0+(fly.t1-fly.t0)*e;
    if(s>=1) fly=null;
    dirty=true;
  }
  if(zoomTo!==null){
    var k=reduce?1:1-Math.exp(-dt*13), lr=Math.log(cam.range), lt=Math.log(zoomTo);
    cam.range=Math.exp(lr+(lt-lr)*k);
    if(Math.abs(lt-Math.log(cam.range))<0.003){cam.range=zoomTo; zoomTo=null;}
    if(anchor) grabTo(anchor.P,anchor.x,anchor.y);
    if(zoomTo===null) anchor=null;
    dirty=true;
  }
  if(sunSt.playing&&(opt.sun||tz.on)){
    sunSt.hour+=dt*speed; if(sunSt.hour>=24){sunSt.hour-=24; if(!lesson.on){ sunSt.day=(sunSt.day+1)%365; if(tz.on) tz.n++; }}
    syncSun(); dirty=true;
  }
  if(pop.on&&pop.playing&&popData){        /* les années défilent */
    pop.acc+=dt*6;
    if(pop.acc>=1){ var ny=Math.min(pop.stop,pop.year+Math.floor(pop.acc)); pop.acc-=Math.floor(pop.acc); pop.year=ny; pop.today=false; if(ny>=pop.stop) pop.playing=false; renderP(); hud={}; dirty=true; }
  }
  if(lesson.on&&lesson.follow!==null){        /* caméra fixe par rapport au Soleil : c'est la Terre qui tourne dessous */
    var busy=(drag&&drag.moved)||pinch||zoomTo!==null||fly, sl=sunPos().lon;
    if(lesson.ecl){
      /* Vue liée au plan de l'orbite : le haut de l'écran est le nord de l'écliptique, l'axe terrestre apparaît donc penché. */
      var B=eclBasis(), U;
      if(busy){ U=ll2v(cam.lat,cam.lon); lesson.follow=Math.atan2(dot(U,B.P),dot(U,B.S))/DEG; lesson.elev=clamp(Math.asin(clamp(dot(U,B.Ne),-1,1)),-1.3,1.3); }
      else{
        var f=lesson.follow*DEG, ce=Math.cos(lesson.elev), se=Math.sin(lesson.elev), cf=Math.cos(f), sf=Math.sin(f);
        var g=v2ll([ce*(B.S[0]*cf+B.P[0]*sf)+se*B.Ne[0], ce*(B.S[1]*cf+B.P[1]*sf)+se*B.Ne[1], ce*(B.S[2]*cf+B.P[2]*sf)+se*B.Ne[2]]);
        if(Math.abs(g.lat-cam.lat)>1e-9||Math.abs(wrap180(g.lon-cam.lon))>1e-9){cam.lat=g.lat; cam.lon=g.lon; dirty=true;}
      }
      if(!(drag&&drag.orbit)&&!pinch){
        var la=cam.lat*DEG, lo=cam.lon*DEG, E=[-Math.sin(lo),0,-Math.cos(lo)], N=[-Math.sin(la)*Math.cos(lo),Math.cos(la),Math.sin(la)*Math.sin(lo)];
        var h=Math.atan2(dot(B.Ne,E),dot(B.Ne,N));
        if(Math.abs(h-cam.heading)>1e-9){cam.heading=h; dirty=true;}
      }
    }
    else if(busy) lesson.follow=wrap180(cam.lon-sl);
    else{ var nl=wrap180(sl+lesson.follow); if(Math.abs(wrap180(nl-cam.lon))>1e-9){cam.lon=nl; dirty=true;} }
  }
}
function zoomBy(f,x,y){
  fly=null;
  var target=clamp((zoomTo===null?cam.range:zoomTo)*f,minRange(),14);
  anchor=null;
  if(x!==undefined){ clampCam(); updateCam(); var P=pick(x,y); if(P) anchor={P:P,x:x,y:y}; }
  zoomTo=target; dirty=true;
}

/* ---------- fuseaux horaires ----------
   data/tz.png : chaque pixel vaut 1 + (décalage UTC + 12 h) en quarts d'heure. Une petite palette de 256 couleurs
   dit comment teinter chaque décalage ; la changer suffit pour colorer par fuseau, par date ou pour deux villes. */
var TZW=0, TZH=0, tzPx=null, tzState=0, tzFails=0, tzTexReal=null, tzTexIdeal=null, palTex=null, palKey='', pal=new Uint8Array(1024);
var tzIdeal=new Uint8Array(2048);
(function(){ for(var i=0;i<2048;i++){ var lon=(i+0.5)/2048*360-180, k=Math.round(lon/15); tzIdeal[i]=(k+12)*4+1; } })();    /* 24 tranches de 15° */
function lumTex(data,w,h){
  var tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,w,h,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  return tex;
}
function ensurePal(){
  if(!gl||palTex) return;
  palTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,palTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,pal);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  palKey='';
}
function loadTz(){
  if(tzState||!inited||!(gl||soft)) return;
  tzState=1;
  if(gl){ ensurePal(); if(!tzTexIdeal) tzTexIdeal=lumTex(tzIdeal,2048,1); }
  loadBitmap('data/tz.png').then(function(bmp){
    var w=bmp.width, h=bmp.height, d=pixelsOf(bmp), a=new Uint8Array(w*h);
    for(var i=0;i<w*h;i++) a[i]=d[i]&255;
    TZW=w; TZH=h; tzPx=a; if(gl) tzTexReal=lumTex(a,w,h);
    tzState=2; tzFails=0; hud={}; dirty=true;
  }).catch(function(){        /* échec : on le dit, puis nouvel essai après 2, 4, 8… secondes (30 au plus), tant que les fuseaux sont demandés */
    tzState=3; tzFails++; hud={}; dirty=true;
    setTimeout(function(){ tzState=0; if(tz.on||opt.tz) loadTz(); },Math.min(30000,1000*Math.pow(2,tzFails)));
  });
}
function tzAt(lat,lon){       /* décalage UTC en heures de l'heure légale, ou null si la carte n'est pas chargée */
  if(!tzPx) return null;
  var x=Math.min(TZW-1,Math.max(0,((lon+180)/360*TZW)|0)), y=Math.min(TZH-1,Math.max(0,((90-lat)/180*TZH)|0)), v=tzPx[y*TZW+x];
  return v?(v-1)/4-12:null;
}
function zoneShow(){          /* quoi teinter : rien, les pays, les tranches théoriques ou les vrais fuseaux, et selon quelle palette */
  if(cont.on) return contPx?{cont:true,pal:'cont'}:null;
  if(pop.on) return paysState===2&&popData?{pays:true,pal:'pop'}:null;
  if(tz.on) return tz.step===0?null:tz.step===1?{ideal:true,pal:'zones'}:{ideal:false,pal:tz.step===3?'pair':tz.step===4?'date':'zones'};
  return opt.tz?{ideal:false,pal:'zones'}:null;
}
function tzReady(zs){ if(zs.pays||zs.cont) return true; if(!tzState) loadTz(); return zs.ideal?!!(tzTexIdeal||soft):tzState===2; }
var ZCOL=[[70,150,255],[255,190,70],[90,200,130],[235,110,110]], DCOL=[[70,150,255],[255,176,64],[240,96,170]];
function dcol(sh){ return DCOL[((tz.n+sh)%3+3)%3]; }       /* couleur de la date UTC décalée de sh jours : la même avant et après minuit UTC */
function palette(zs){         /* remplit pal ; renvoie une clé qui change quand la palette change */
  var key=zs.pal, oa=null, ob=null, i, off, c, a;
  if(zs.pal==='pair'){ oa=tzAt(tz.a.lat,tz.a.lon); ob=tzAt(tz.b.lat,tz.b.lon); key+=oa+'/'+ob; }
  if(zs.pal==='date') key+=Math.floor(sunSt.hour*4)+'/'+tz.n;
  if(zs.pal==='pop') key+=pop.ind+pop.year+'/'+popVer;
  if(zs.pal==='cont'){ var fade=Math.round(clamp((cam.range-0.05)/0.45,0.35,1)*10)/10; key+=cont.model+'/'+cont.sel+'/'+fade; }
  if(key===pal.key) return key;
  pal.key=key;
  for(i=0;i<1024;i++) pal[i]=0;
  if(zs.pal==='cont'){         /* une couleur par continent du découpage choisi ; le continent choisi ressort, la mer reste nue.
                                  De près, la teinte s'efface : la carte des pays n'a que 10 km par pixel. */
    for(i=1;i<=7;i++){
      var dk=MODELS[cont.model][i]; if(!dk) continue;
      c=CONT[dk].c; pal[i*4]=c[0]; pal[i*4+1]=c[1]; pal[i*4+2]=c[2]; pal[i*4+3]=Math.round((cont.sel?(dk===cont.sel?185:40):150)*fade);
    }
    return key;
  }
  if(zs.pal==='pop'){          /* une couleur par pays, selon sa valeur de l'année ; la mer est assombrie */
    pal[0]=8; pal[1]=12; pal[2]=28; pal[3]=120;
    for(i=0;i<paysList.length;i++){
      var pv=valAt(paysList[i][0],pop.ind,pop.year); c=pv===null?[74,78,90]:RAMP[pop.ind][classOf(pop.ind,pv)];
      pal[i*4+4]=c[0]; pal[i*4+5]=c[1]; pal[i*4+6]=c[2]; pal[i*4+7]=pv===null?185:225;
    }
    return key;
  }
  for(i=1;i<=105;i++){
    off=(i-1)/4-12;
    if(zs.pal==='zones'){ c=off%1?[205,125,235]:ZCOL[((off%4)+4)%4]; a=108; }
    else if(zs.pal==='pair'){ if(off===oa){c=[255,200,60]; a=150;} else if(off===ob){c=[90,170,255]; a=150;} else {c=[14,18,36]; a=95;} }
    else { c=dcol(Math.floor((sunSt.hour+off)/24)); a=118; }
    pal[i*4]=c[0]; pal[i*4+1]=c[1]; pal[i*4+2]=c[2]; pal[i*4+3]=a;
  }
  return key;
}
function offStr(off){ var a=Math.abs(off), h=Math.floor(a+1e-9), m=Math.round((a-h)*60); return off===0?'UTC':'UTC'+(off<0?'−':'+')+h+(m?':'+pad(m):''); }
function clockStr(h){ h=((h%24)+24)%24; var hh=Math.floor(h+1e-9), mm=Math.floor((h-hh)*60+1e-6); return li?pad(hh)+':'+pad(mm):hh+' h '+pad(mm); }
function localAt(off){ var t0=sunSt.hour+off, sh=Math.floor(t0/24); return {h:t0-24*sh,shift:sh}; }
function dayHours(lat,dec){    /* durée du jour en heures, centre du Soleil sur l'horizon, sans réfraction */
  if(Math.cos(lat*DEG)<1e-9) return Math.abs(dec)<1e-9?12:(lat*dec>0?24:0);
  var x=-Math.tan(lat*DEG)*Math.tan(dec*DEG);
  return x<=-1?24:x>=1?0:Math.acos(x)/Math.PI*24;
}
function durStr(x){ var h=Math.floor(x+1e-9), m=Math.round((x-h)*60); return li?(h?h+' h':'')+(m?(h?' ':'')+m+' min':''):(h?h+' h':'')+(m?(h?' '+pad(m):m+' min'):''); }

/* ---------- Soleil ---------- */
function eclBasis(){    /* dans le repère de la Terre : direction du Soleil S, nord de l'écliptique Ne, sens de l'orbite P */
  var sp=sunPos(), S=ll2v(sp.lat,sp.lon), e=axTilt()*DEG, se0=Math.sin(e), sd=se0>1e-6?clamp(S[1]/se0,-1,1):0;
  var cl=Math.sqrt(1-sd*sd)*((sunSt.day<172||sunSt.day>=355)?1:-1);          /* cosinus de la longitude écliptique du Soleil */
  var X=cross(S,[0,1,0]), ce=Math.cos(e), se=Math.sin(e);
  var Ne=norm([ce*(0-S[1]*S[0])+cl*se*X[0], ce*(1-S[1]*S[1])+cl*se*X[1], ce*(0-S[1]*S[2])+cl*se*X[2]]);
  return {S:S,Ne:Ne,P:cross(Ne,S)};
}
function sunPos(){   /* point où le Soleil est au zénith (formules de la NOAA, précision d'une fraction de degré) */
  var g=TAU/365*(sunSt.day+(sunSt.hour-12)/24);
  var eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  var de=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  /* Leçon « Jour et nuit », axe redressé ou couché : même date, mais le Soleil monte de ±ε au lieu de ±23,44° (sin δ = sin ε · sin λ). */
  if(lesson.on&&lesson.tilt!==EPS0) de=Math.asin(clamp(Math.sin(lesson.tilt*DEG)*Math.sin(de)/Math.sin(EPS0*DEG),-0.99999,0.99999));
  return {lat:de/DEG, lon:wrap180(-15*(sunSt.hour-12+eq/60))};
}
function syncSun(){
  $('gDay').value=sunSt.day; $('gHour').value=sunSt.hour;
  var ds=dateStr(sunSt.day), hs=hourStr(sunSt.hour), s=sunPos();
  $('gDayOut').textContent=ds; $('gHourOut').textContent=hs;
  $('gDay').setAttribute('aria-valuetext',ds); $('gHour').setAttribute('aria-valuetext',hs);
  $('gSunTxt').textContent=tf('sunTxt',coordStr(s.lat,s.lon,1));
  $('gSpin').textContent=t(sunSt.playing?'spinStop':'spin'); $('gSpin').setAttribute('aria-pressed',String(sunSt.playing));
  $('jPlay').textContent=t(sunSt.playing?'jPause':'jPlay'); $('jTime').textContent=ds+', '+hs;
  $('fPlay').textContent=t(sunSt.playing?'jPause':'jPlay'); $('fTime').textContent=hs+' · '+ds; $('fHour').value=sunSt.hour; $('fHour').setAttribute('aria-valuetext',hs);
  $('jDay').value=sunSt.day; $('jDay').setAttribute('aria-valuetext',ds);
  var to=tiltStr(lesson.tilt); $('jTiltOut').textContent=to; $('jTilt').setAttribute('aria-valuetext',to);
  var sec=24/speed, so=tf('turn',sec>=60?tf('mins',nf(sec/60,0)):tf('secs',nf(sec,0)));
  $('jSpeedOut').textContent=so; $('jSpeed').setAttribute('aria-valuetext',so);
  document.querySelectorAll('#jDates button').forEach(function(b){b.setAttribute('aria-pressed',String(+b.getAttribute('data-jday')===sunSt.day));});
}
function setNow(){
  var d=new Date(), y0=Date.UTC(d.getUTCFullYear(),0,1);
  var n=Math.floor((d.getTime()-y0)/864e5);
  if(d.getUTCMonth()>1&&new Date(d.getUTCFullYear(),1,29).getMonth()===1) n--;   /* année bissextile : le calendrier de la page a 365 jours */
  sunSt.day=clamp(n,0,364);
  sunSt.hour=d.getUTCHours()+d.getUTCMinutes()/60;
}

/* ---------- rendu ---------- */
function resize(){
  var w=stage.clientWidth, h=stage.clientHeight; if(!w||!h) return false;
  var dpr=Math.min(window.devicePixelRatio||1,M.dpr), pw=Math.round(w*dpr), ph=Math.round(h*dpr);
  var gw=soft?w:pw, gh=soft?h:ph;                 /* le rendu de secours se contente d'un pixel par point d'écran */
  if(w===W&&h===H&&glc.width===gw&&glc.height===gh&&lbc.width===pw) return false;
  W=w; H=h; DPR=dpr; aspect=w/h;
  glc.width=gw; glc.height=gh; lbc.width=pw; lbc.height=ph;
  return true;
}
function render(){
  frameNo++;
  if(sky.on){ renderSky(); return; }
  gl.viewport(0,0,glc.width,glc.height);
  gl.clearColor(0.031,0.047,0.106,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var sp=sunPos(), sv=ll2v(sp.lat,sp.lon), ex=opt.ex;

  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.useProgram(pStar.p); gl.uniformMatrix4fv(pStar.uVP,false,SVP); gl.uniform1f(pStar.uSize,1.1*DPR);
  gl.bindVertexArray(starVao); gl.drawArrays(gl.POINTS,0,STARS);

  /* Les niveaux se recouvrent du plus grossier au plus fin ; la profondeur est remise à zéro entre deux niveaux. */
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.useProgram(pTile.p);
  gl.uniformMatrix4fv(pTile.uVP,false,VP); gl.uniform1f(pTile.uEx,ex); gl.uniform3f(pTile.uSun,sv[0],sv[1],sv[2]);
  gl.uniform1f(pTile.uSunOn,opt.sun?1:0); gl.uniform1f(pTile.uNightOn,nightTex?1:0);
  gl.uniform1i(pTile.uTex,0); gl.uniform1i(pTile.uNight,1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,nightTex);
  var zs=zoneShow(), zOn=zs&&tzReady(zs)?1:0;
  gl.uniform1i(pTile.uTz,2); gl.uniform1i(pTile.uPal,3); gl.uniform1f(pTile.uTzOn,zOn);
  if(zOn){
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,zs.cont?contTex:zs.pays?paysTex:zs.ideal?tzTexIdeal:tzTexReal);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,palTex);
    var key=palette(zs); if(key!==palKey){ palKey=key; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,pal); }
  }
  gl.activeTexture(gl.TEXTURE0);
  var want=wantedLevel(), queue=[], target=ll2v(cam.lat,cam.lon);
  for(var L=0;L<=want;L++){
    var m=meta[L], drew=false, tx=L?texel(L-1):0, last=L===maxLevel();
    for(var r=0;r<m.rows;r++) for(var c=0;c<m.cols;c++){
      var tl=tileAt(L,c,r);
      if(!visible(tl)) continue;
      if(L>0){
        var px=pixelAt(tl)*1.6;
        if(tx<=px) continue;                                  /* le niveau précédent suffit ici */
        /* On demande le niveau le plus fin utile, et le niveau 1 comme aperçu rapide ; les autres servent s'ils sont déjà là. */
        if(tl.state===0){ if(L===1||last||texel(L)<=px) queue.push(tl); continue; }
      } else if(tl.state===0){ loadTile(tl); continue; }
      if(tl.state!==2) continue;
      if(tl.ver!==elevVer) buildMesh(tl);
      if(!drew){ if(L>0) gl.clear(gl.DEPTH_BUFFER_BIT); drew=true; }
      tl.used=frameNo;
      gl.bindTexture(gl.TEXTURE_2D,tl.tex); gl.bindVertexArray(tl.vao);
      gl.drawElements(gl.TRIANGLES,ibo(tl.sx,tl.sy).count,gl.UNSIGNED_SHORT,0);
    }
  }
  if(queue.length&&loading<6){
    queue.sort(function(a,b){return (a.L===1?0:1)-(b.L===1?0:1)||dot(b.cen,target)-dot(a.cen,target)});
    for(var i=0;i<queue.length&&loading<6;i++) loadTile(queue[i]);
  }
  evict();

  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE);
  gl.useProgram(pAtmo.p);
  gl.uniform3f(pAtmo.uEye,eye[0],eye[1],eye[2]); gl.uniform3f(pAtmo.uF,fwd[0],fwd[1],fwd[2]);
  gl.uniform3f(pAtmo.uR,rgt[0]*TANV*aspect,rgt[1]*TANV*aspect,rgt[2]*TANV*aspect); gl.uniform3f(pAtmo.uU,upv[0]*TANV,upv[1]*TANV,upv[2]*TANV);
  gl.uniform3f(pAtmo.uSun,sv[0],sv[1],sv[2]); gl.uniform1f(pAtmo.uSunOn,opt.sun?1:0);
  gl.bindVertexArray(triVao); gl.drawArrays(gl.TRIANGLES,0,3);

  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(pLine.p);
  gl.uniformMatrix4fv(pLine.uVP,false,VP); gl.uniform1f(pLine.uEx,ex); gl.uniform3f(pLine.uEye,eye[0],eye[1],eye[2]);
  gl.uniform1f(pLine.uFade,0.05*eyeD);
  var far=clamp((cam.range-0.5)/2,0,1);        /* de loin, les lignes s'effacent un peu pour laisser voir l'image */
  function lines(name,k){var s=lineSets[name]; if(!s) return; gl.uniform4f(pLine.uColor,s.color[0],s.color[1],s.color[2],s.color[3]*k); gl.bindVertexArray(s.vao); gl.drawArrays(gl.LINES,0,s.count);}
  if(opt.grid) lines('grid',1);
  if(opt.borders){ lines('coast',1-0.45*far); lines('lakes',1-0.6*far); lines('borders',1-0.3*far); }
  if(opt.equator) lines('equator',1);
  if(opt.circles) lines('circles',1);
  gl.bindVertexArray(null);
}

/* ---------- rendu de secours, sans WebGL ----------
   Chaque pixel lance un rayon vers la sphère et lit la couleur dans les tuiles décodées en mémoire.
   Pas de relief en 3D ; pendant un mouvement l'image est calculée en plus petit, puis affinée à l'arrêt. */
var softLines={}, sctx=null, sbuf=document.createElement('canvas'), sbx=sbuf.getContext('2d'), simg=null, s32=null;
var softTiles=new Map(), softGrid=[], softBytes=0, softLoading=0, nightPx=null, NW=0, NH=0, refineAt=0, softCost=40;
function pixelsOf(bmp){
  var c=document.createElement('canvas'); c.width=bmp.width; c.height=bmp.height;
  var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(bmp,0,0);
  var d=x.getImageData(0,0,c.width,c.height); if(bmp.close) bmp.close();
  return new Uint32Array(d.data.buffer);
}
function softLoad(L,c,r){
  var key=L+'/'+c+'_'+r, m=meta[L], tl={key:key,L:L,i:r*m.cols+c,state:1,used:frameNo,bytes:m.w*m.h*4};
  softTiles.set(key,tl); softLoading++;
  loadBitmap('tiles/'+key+'.jpg').then(function(bmp){
    if(!softGrid[L]) softGrid[L]=[];
    softGrid[L][tl.i]=pixelsOf(bmp); tl.state=2; softBytes+=tl.bytes;
    if(L===0){ stage.removeAttribute('aria-busy'); if(busyMsg){busyMsg=false; showMsg('');} }
  }).catch(function(){
    tl.state=3; if(L===0){ showKey('noData',true); busyMsg=true; }
    softFails[key]=(softFails[key]||0)+1;        /* la tuile est oubliée après un délai : elle sera redemandée si elle sert encore */
    setTimeout(function(){ if(softTiles.get(key)===tl){ softTiles.delete(key); dirty=true; } },retryDelay(softFails[key]));
  }).then(function(){softLoading--; dirty=true;});
}
function softEvict(){
  var budget=M.mem*(coarse?0.5:0.75)*1048576; if(softBytes<=budget) return;
  var old=[]; softTiles.forEach(function(tl){ if(tl.state===2&&tl.L>0&&tl.used<frameNo-1) old.push(tl); });
  old.sort(function(a,b){return a.used-b.used});
  for(var i=0;i<old.length&&softBytes>budget*0.8;i++){ softGrid[old[i].L][old[i].i]=null; softBytes-=old[i].bytes; softTiles.delete(old[i].key); }
}
function renderSoft(fine){
  frameNo++;
  if(sky.on){ renderSkySoft(); return; }
  var cw=glc.width, ch=glc.height, maxPx=fine?Math.min(W*H,900000):clamp(170000*(40/softCost),60000,260000);
  var sc=Math.min(1,Math.sqrt(maxPx/(cw*ch))), w=Math.max(2,Math.round(cw*sc)), h=Math.max(2,Math.round(ch*sc));
  if(!simg||simg.width!==w||simg.height!==h){ sbuf.width=w; sbuf.height=h; simg=sbx.createImageData(w,h); s32=new Uint32Array(simg.data.buffer); }
  var t0=performance.now();
  /* tuiles : le niveau voulu au point visé ; on demande celles qui sont en vue */
  var want=wantedLevel(), queue=[], target=ll2v(cam.lat,cam.lon), L, m;
  if(!softTiles.has('0/0_0')) softLoad(0,0,0);
  for(L=1;L<=want;L++){
    m=meta[L];
    for(var r=0;r<m.rows;r++) for(var c=0;c<m.cols;c++){
      var tl=tileAt(L,c,r); if(!visible(tl)) continue;
      var st=softTiles.get(tl.key);
      if(st){st.used=frameNo; continue;}
      if(L===want&&texel(L-1)>pixelAt(tl)*1.6) queue.push(tl);
    }
  }
  queue.sort(function(a,b){return dot(b.cen,target)-dot(a.cen,target)});
  for(var q=0;q<queue.length&&softLoading<4;q++) softLoad(queue[q].L,queue[q].c,queue[q].r);
  softEvict();

  var levels=[]; for(L=want;L>=0;L--) if(softGrid[L]) levels.push({g:softGrid[L],cols:meta[L].cols,rows:meta[L].rows,w:meta[L].w,h:meta[L].h});
  var zs=zoneShow(), zArr=null, zW=0, zH=1; if(zs&&tzReady(zs)){ palette(zs); if(zs.cont){zArr=contPx; zW=PW; zH=PH;} else if(zs.pays){zArr=paysPx; zW=PW; zH=PH;} else if(zs.ideal){zArr=tzIdeal; zW=2048; zH=1;} else {zArr=tzPx; zW=TZW; zH=TZH;} }
  var nl=levels.length, sun=opt.sun, sp=sunPos(), sv=ll2v(sp.lat,sp.lon), sx=sv[0], sy=sv[1], sz=sv[2];
  var ex=eye[0], ey=eye[1], ez=eye[2], C=eyeD*eyeD-1, ta=TANV*aspect, INV2PI=1/TAU, INVPI=1/Math.PI, SPACE=0xff1b0c08;
  for(var y=0;y<h;y++){
    var ny=(1-(y+0.5)/h*2)*TANV, bx=fwd[0]+upv[0]*ny, by=fwd[1]+upv[1]*ny, bz=fwd[2]+upv[2]*ny, o=y*w;
    for(var x=0;x<w;x++,o++){
      var nx=((x+0.5)/w*2-1)*ta, dx=bx+rgt[0]*nx, dy=by+rgt[1]*nx, dz=bz+rgt[2]*nx;
      var A=dx*dx+dy*dy+dz*dz, B=ex*dx+ey*dy+ez*dz, disc=B*B-A*C, R, G, Bl, a;
      if(B>=0){ s32[o]=SPACE; continue; }
      if(disc<0){                                    /* à côté de la Terre : fond d'espace et halo de l'atmosphère */
        var b2=eyeD*eyeD-B*B/A;
        if(b2>1.2){ s32[o]=SPACE; continue; }
        a=Math.exp(-(Math.sqrt(b2)-1)/0.02)*0.7;
        if(sun){ var tc=-B/A, hx=ex+dx*tc, hy=ey+dy*tc, hz=ez+dz*tc, hl=Math.sqrt(hx*hx+hy*hy+hz*hz), sd=(hx*sx+hy*sy+hz*sz)/hl; a*=0.07+0.93*clamp((sd+0.3)/0.55,0,1); }
        s32[o]=0xff000000|Math.min(255,27+255*a)<<16|Math.min(255,12+153*a)<<8|Math.min(255,8+87*a); continue;
      }
      var tt=(-B-Math.sqrt(disc))/A, px=ex+dx*tt, py=ey+dy*tt, pz=ez+dz*tt;
      var u=Math.atan2(-pz,px)*INV2PI+0.5, v=0.5-Math.asin(py>1?1:py<-1?-1:py)*INVPI, col=0;
      if(u>=1) u-=1; if(v>=1) v=0.999999;
      for(var k=0;k<nl;k++){
        var lv=levels[k], fu=u*lv.cols, fv=v*lv.rows, ci=fu|0, ri=fv|0, tp=lv.g[ri*lv.cols+ci];
        if(tp){ col=tp[((fv-ri)*lv.h|0)*lv.w+((fu-ci)*lv.w|0)]; break; }
      }
      if(!col){ s32[o]=0xff3a2412; continue; }
      R=col&255; G=col>>8&255; Bl=col>>16&255;
      if(sun){
        var d=px*sx+py*sy+pz*sz, day=clamp((d+0.1)/0.2,0,1); day=day*day*(3-2*day);
        var lt=0.74+0.26*clamp(d/0.7,0,1), nr=R*0.05, ng=G*0.07, nb=Bl*0.13;
        if(nightPx&&day<1){ var np=nightPx[(v*NH|0)*NW+(u*NW|0)]; nr=Math.max(nr,(np&255)*1.35); ng=Math.max(ng,(np>>8&255)*1.35); nb=Math.max(nb,(np>>16&255)*1.35); }
        R=nr+(R*lt-nr)*day; G=ng+(G*lt-ng)*day; Bl=nb+(Bl*lt-nb)*day;
      }
      if(zArr){ var zi=zArr[(v*zH|0)*zW+(u*zW|0)]*4, za=pal[zi+3]/255; if(za>0){ R+=(pal[zi]-R)*za; G+=(pal[zi+1]-G)*za; Bl+=(pal[zi+2]-Bl)*za; } }
      var e2=eyeD*eyeD-B*B/A;                         /* brume bleutée vers le bord du disque */
      if(e2>0.55){ a=e2*e2; a=a*a*e2*0.3; if(sun) a*=0.07+0.93*clamp((px*sx+py*sy+pz*sz+0.3)/0.55,0,1); R+=87*a; G+=153*a; Bl+=255*a; }
      s32[o]=0xff000000|(Bl>255?255:Bl)<<16|(G>255?255:G)<<8|(R>255?255:R);
    }
  }
  sbx.putImageData(simg,0,0);
  sctx.imageSmoothingEnabled=true; sctx.drawImage(sbuf,0,0,cw,ch);
  if(!fine) softCost=softCost*0.7+(performance.now()-t0)*(170000/(w*h))*0.3;      /* coût ramené à 170 000 pixels */
}
function drawSoftLines(ctx){
  var step=cam.range>1.5?4:cam.range>0.6?2:1, hw=W/2, hh=H/2, kx=1/(TANV*aspect), ky=1/TANV;
  var ex=eye[0], ey=eye[1], ez=eye[2], far=clamp((cam.range-0.5)/2,0,1);
  function set(name,alpha,lw,st){
    var s=softLines[name]; if(!s) return;
    ctx.beginPath();
    for(var p=0;p<s.arr.length;p++){
      var f=s.arr[p], n=f.length/3, pen=false;
      for(var i=0;i<n;i+=(i+st<n||i===n-1?st:n-1-i)){
        var j=i*3, vx=f[j], vy=f[j+1], vz=f[j+2];
        if(vx*ex+vy*ey+vz*ez<1.0){pen=false; continue;}
        var x=vx-ex, y=vy-ey, z=vz-ez, zf=x*fwd[0]+y*fwd[1]+z*fwd[2];
        if(zf<=1e-6){pen=false; continue;}
        var sx=hw+(x*rgt[0]+y*rgt[1]+z*rgt[2])/zf*kx*hw, sy=hh-(x*upv[0]+y*upv[1]+z*upv[2])/zf*ky*hh;
        if(sx<-200||sx>W+200||sy<-200||sy>H+200){pen=false; continue;}
        if(pen) ctx.lineTo(sx,sy); else ctx.moveTo(sx,sy); pen=true;
      }
    }
    ctx.strokeStyle='rgba('+Math.round(s.color[0]*255)+','+Math.round(s.color[1]*255)+','+Math.round(s.color[2]*255)+','+(s.color[3]*alpha).toFixed(3)+')';
    ctx.lineWidth=lw; ctx.stroke();
  }
  ctx.save(); ctx.lineJoin='round';
  if(sky.on){
    if(opt.grid) set('skyGrid',1,1,1); if(opt.equator) set('equator',1,1.4,2); if(opt.circles) set('skyEcl',1,1.4,1);
    if(opt.borders) set('skyBnd',1,1,1); set('skyFig',1,1.3,1); if(sky.sel) set('skySel',1,2,1);
    ctx.restore(); return;
  }
  if(opt.grid) set('grid',1,1,2);
  if(opt.borders){ set('coast',1-0.45*far,1,step); set('lakes',1-0.6*far,1,step); set('borders',1-0.3*far,1,step); }
  if(opt.equator) set('equator',1,1.4,2);
  if(opt.circles) set('circles',1,1.2,2);
  ctx.restore();
}

/* ---------- étiquettes et tracés, sur une toile 2D posée sur le globe ---------- */
var lctx=lbc.getContext('2d'), FONT='"Instrument Sans",system-ui,sans-serif', widths=new Map(), boxes=[];
function tw(font,s){var k=font+'|'+s, w=widths.get(k); if(w===undefined){lctx.font=font; w=lctx.measureText(s).width; widths.set(k,w);} return w;}
var footH=30;
function free(x0,y0,x1,y1){
  if(x0<4||y0<50||x1>W-56||y1>H-footH) return false;
  for(var i=0;i<boxes.length;i++){var b=boxes[i]; if(x0<b[2]&&x1>b[0]&&y0<b[3]&&y1>b[1]) return false;}
  boxes.push([x0,y0,x1,y1]); return true;
}
function label(p,txt,font,color,align,dx,dy){
  var w=tw(font,txt), x=p[0]+(dx||0), y=p[1]+(dy||0), x0=align==='center'?x-w/2:x;
  if(!free(x0-7,y-11,x0+w+7,y+11)) return false;
  lctx.font=font; lctx.textAlign='left'; lctx.strokeText(txt,x0,y); lctx.fillStyle=color; lctx.fillText(txt,x0,y); return true;
}
function limb(v){return dot(v,eye)/eyeD-1/eyeD;}       /* > 0 devant l'horizon ; petit = près du bord du disque */
function arcPts(a,b,n){
  var ang=Math.acos(clamp(dot(a,b),-1,1)), out=[]; if(ang<1e-9) return [a];
  var sa=Math.sin(ang);
  for(var i=0;i<=n;i++){var e=i/n, k0=Math.sin((1-e)*ang)/sa, k1=Math.sin(e*ang)/sa; out.push([a[0]*k0+b[0]*k1,a[1]*k0+b[1]*k1,a[2]*k0+b[2]*k1]);}
  return out;
}
function seen(P){        /* un point de l'espace est-il visible, ou caché derrière la Terre ? -> pixel ou null */
  var dx=P[0]-eye[0], dy=P[1]-eye[1], dz=P[2]-eye[2], A=dx*dx+dy*dy+dz*dz, B=eye[0]*dx+eye[1]*dy+eye[2]*dz, q=B*B-A*(eyeD*eyeD-1);
  if(q>0&&B<0&&(-B-Math.sqrt(q))/A<0.999) return null;
  var zf=dx*fwd[0]+dy*fwd[1]+dz*fwd[2]; if(zf<=1e-6) return null;
  return [((dx*rgt[0]+dy*rgt[1]+dz*rgt[2])/(zf*TANV*aspect)*0.5+0.5)*W,(0.5-(dx*upv[0]+dy*upv[1]+dz*upv[2])/(zf*TANV)*0.5)*H];
}
function drawAxis(ctx){   /* l'axe dépasse des deux pôles ; une flèche courbe indique le sens de rotation, d'ouest en est */
  var L=0.3+Math.min(0.05,opt.ex*0.0006), i, p, pen;
  ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
  function path(pts){ ctx.beginPath(); pen=false; var last=null, prev=null;
    pts.forEach(function(P){ p=seen(P); if(!p){pen=false; return;} if(pen) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]); pen=true; prev=last; last=p; });
    ctx.lineWidth=5; ctx.strokeStyle='rgba(5,8,20,0.7)'; ctx.stroke(); ctx.lineWidth=2.2; ctx.strokeStyle='#fff'; ctx.stroke();
    return last&&prev?[prev,last]:null; }
  [1,-1].forEach(function(sg){
    var pts=[]; for(i=0;i<=10;i++) pts.push([0,sg*(1+L*i/10),0]);
    path(pts);
    p=seen([0,sg*(1+L),0]);
    if(p){ ctx.font='700 13px '+FONT; ctx.textAlign='left'; ctx.lineWidth=3; ctx.strokeStyle='rgba(5,8,20,0.85)'; ctx.strokeText(sg>0?'N':'S',p[0]+9,p[1]); ctx.fillStyle='#fff'; ctx.fillText(sg>0?'N':'S',p[0]+9,p[1]); }
  });
  /* flèche autour de l'axe, au-dessus du pôle Nord : la longitude croît dans le sens de la rotation */
  var arc=[], r=0.13, y=1+L*0.62, a0=cam.lon*DEG-2.3;      /* la flèche finit sur le devant, pointe vers l'est */
  for(i=0;i<=28;i++){var a=a0+i/28*3.2; arc.push([r*Math.cos(a),y,-r*Math.sin(a)]);}
  var end=path(arc);
  if(end&&pen){ var ang=Math.atan2(end[1][1]-end[0][1],end[1][0]-end[0][0]), x=end[1][0], yy=end[1][1];
    ctx.beginPath(); ctx.moveTo(x+Math.cos(ang)*7,yy+Math.sin(ang)*7); ctx.lineTo(x+Math.cos(ang+2.4)*6,yy+Math.sin(ang+2.4)*6); ctx.lineTo(x+Math.cos(ang-2.4)*6,yy+Math.sin(ang-2.4)*6); ctx.closePath();
    ctx.fillStyle='#fff'; ctx.strokeStyle='rgba(5,8,20,0.7)'; ctx.lineWidth=1; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawLine(ctx,pts,ex){       /* une ligne posée sur le relief, en arcs de grand cercle entre des points [latitude, longitude] */
  ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath();
  var pen=false;
  for(var i=0;i+1<pts.length;i++){
    arcPts(ll2v(pts[i][0],pts[i][1]),ll2v(pts[i+1][0],pts[i+1][1]),10).forEach(function(v,k){
      if(k===0&&i>0) return;
      var g=v2ll(v), q=project(v,Math.max(0,elevAt(g.lat,g.lon))*ex);
      if(!q){pen=false; return;} if(pen) ctx.lineTo(q[0],q[1]); else ctx.moveTo(q[0],q[1]); pen=true;
    });
  }
  ctx.lineWidth=5; ctx.strokeStyle='rgba(5,8,20,0.7)'; ctx.stroke(); ctx.lineWidth=2.2; ctx.strokeStyle='#fff'; ctx.stroke();
  ctx.restore();
}
function drawOverlay(){
  var ctx=lctx; ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  footH=(foot.offsetHeight||30)+2;
  if(soft) drawSoftLines(ctx);
  boxes=[]; ctx.textBaseline='middle'; ctx.lineJoin='round'; ctx.lineWidth=3; ctx.strokeStyle='rgba(5,8,20,0.85)';
  if(sky.on){ drawSkyOverlay(ctx); return; }
  var ex=opt.ex/6371008.8, i, o, p, rng=cam.range, edge=0.10*(1-1/eyeD)+0.01;
  function hOf(o){ if(o.h===undefined||o.hv!==elevVer){o.h=Math.max(0,elevAt(o.lat,o.lon)); o.hv=elevVer;} return o.h*ex; }

  if(opt.axis) drawAxis(ctx);
  /* mesure au clavier : une croix marque le centre de la vue, où Entrée pose un point */
  if(measure.on&&kbdMeasure()){
    var mc=pick(W/2,H/2), mq=mc&&project(norm(mc),0);
    if(mq){
      ctx.save(); ctx.lineCap='round';
      [[5,'#151a2d'],[2.5,'#ffd24a']].forEach(function(st){
        ctx.lineWidth=st[0]; ctx.strokeStyle=st[1]; ctx.beginPath();
        ctx.moveTo(mq[0]-13,mq[1]); ctx.lineTo(mq[0]-4,mq[1]); ctx.moveTo(mq[0]+4,mq[1]); ctx.lineTo(mq[0]+13,mq[1]);
        ctx.moveTo(mq[0],mq[1]-13); ctx.lineTo(mq[0],mq[1]-4); ctx.moveTo(mq[0],mq[1]+4); ctx.lineTo(mq[0],mq[1]+13); ctx.stroke();
      });
      ctx.restore();
    }
  }
  /* trajet mesuré */
  if(measure.pts.length){
    ctx.save(); ctx.lineWidth=2.5; ctx.strokeStyle='#ffd24a'; ctx.beginPath();
    for(i=0;i+1<measure.pts.length;i++){
      var pen=false; arcPts(measure.pts[i].v,measure.pts[i+1].v,48).forEach(function(v){
        var q=project(v,Math.max(0,elevAt(v2ll(v).lat,v2ll(v).lon))*ex);
        if(!q){pen=false; return;} if(pen) ctx.lineTo(q[0],q[1]); else ctx.moveTo(q[0],q[1]); pen=true; });
    }
    ctx.stroke();
    measure.pts.forEach(function(m){ var q=project(m.v,hOf(m)); if(!q) return;
      ctx.beginPath(); ctx.arc(q[0],q[1],4.5,0,TAU); ctx.fillStyle='#ffd24a'; ctx.fill(); ctx.lineWidth=1.5; ctx.strokeStyle='#151a2d'; ctx.stroke(); });
    ctx.restore();
  }
  if(cont.on&&cont.step===2) drawLine(ctx,EA_LINE,ex);
  /* repère du lieu choisi : toujours affiché, il passe avant les autres étiquettes */
  if(pin){
    p=project(pin.v,hOf(pin));
    if(p){
      ctx.save(); ctx.beginPath(); ctx.arc(p[0],p[1],6,0,TAU); ctx.fillStyle='#ffd24a'; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle='#151a2d'; ctx.stroke(); ctx.restore();
      if(pin.n) label(p,pin.n,(EMBED?'700 17px ':'600 13px ')+FONT,'#ffd24a','left',11,0);
    }
  }
  pins.forEach(function(q){
    var pp=project(q.v,hOf(q)); if(!pp) return;
    ctx.save(); ctx.beginPath(); ctx.arc(pp[0],pp[1],6,0,TAU); ctx.fillStyle=q.color; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle='#151a2d'; ctx.stroke(); ctx.restore();
    label(pp,q.n,'600 13px '+FONT,q.color,'left',11,0);
  });
  if(tz.on&&tz.step<=1){        /* l'heure de chaque tranche de 15°, écrite le long de l'équateur */
    for(i=-11;i<=12;i++){
      var hv=ll2v(0,i*15); if(limb(hv)<edge) continue;
      p=project(hv,0); if(p) label(p,clockStr(localAt(i).h),'600 12px '+FONT,'#fff','center',0,0);
    }
  }
  if(opt.sun){
    var s=sunPos(); p=project(ll2v(s.lat,s.lon),0);
    if(p){
      ctx.save(); ctx.fillStyle='#ffd24a'; ctx.strokeStyle='#ffd24a'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(p[0],p[1],4,0,TAU); ctx.fill();
      for(i=0;i<8;i++){var a=i*TAU/8; ctx.beginPath(); ctx.moveTo(p[0]+Math.cos(a)*7,p[1]+Math.sin(a)*7); ctx.lineTo(p[0]+Math.cos(a)*10.5,p[1]+Math.sin(a)*10.5); ctx.stroke();}
      ctx.restore();
      label(p,t('zenith'),'500 12px '+FONT,'#ffd24a','left',15,0);
    }
  }
  if(opt.circles||opt.equator){
    circleList().forEach(function(c){
      if(c[0]?!opt.circles:!opt.equator) return;
      var v=ll2v(c[0],cam.lon+(rng>1.2?-28:-rng*14)); if(limb(v)<edge) return;
      p=project(v,0); if(p) label(p,t(c[1]),'500 11px '+FONT,'rgba(255,214,110,0.95)','center',0,-10);
    });
  }
  if(!opt.names){return;}
  var count=0, box=Math.min(90,Math.acos(1/eyeD)/DEG+2), boxL=Math.abs(cam.lat)+box>80?180:box/Math.cos((Math.abs(cam.lat)+box)*DEG);
  function run(list,font,color,test,upper,dot2,n){
    if(n===undefined) n=list.length;
    for(var i=0;i<n&&count<110;i++){
      var o=list[i]; if(test&&!test(o)) continue;
      if(dot2){                                   /* villes : tri grossier par latitude et longitude avant tout calcul */
        var dl=o.lat-cam.lat; if(dl>box||dl<-box) continue;
        if(boxL<180){ dl=o.lon-cam.lon; if(dl>180) dl-=360; else if(dl<-180) dl+=360; if(dl>boxL||dl<-boxL) continue; }
        if(!o.v) o.v=ll2v(o.lat,o.lon);
      }
      if(limb(o.v)<edge) continue;
      var p=project(o.v,hOf(o)); if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H) continue;
      var txt=upper?o.n[li].toUpperCase():o.n[li];
      if(dot2){
        if(label(p,txt,font,color,'left',7,0)){
          ctx.beginPath(); ctx.arc(p[0],p[1],o.cap?3.2:2.4,0,TAU); ctx.fillStyle=o.cap?'#ffd24a':'#fff'; ctx.fill(); ctx.lineWidth=1.2; ctx.strokeStyle='rgba(5,8,20,0.9)'; ctx.stroke(); ctx.lineWidth=3; ctx.strokeStyle='rgba(5,8,20,0.85)';
          count++;
        }
      } else if(label(p,txt,font,color,'center',0,0)) count++;
    }
  }
  if(rng>=2.4) run(cont.on?contLabels():conts,'600 13px '+FONT,'rgba(255,255,255,0.96)',null,true);
  if(rng>=0.9) run(oceans,'italic 500 13px '+FONT,'rgba(178,210,255,0.95)');
  if(places){
    var cmax=3.05-Math.log2(rng), tmax=Math.round(1.5-3*Math.log2(rng));
    if(rng<2.4) run(places.countries,'600 12px '+FONT,'rgba(255,255,255,0.96)',function(o){return o.rank<=cmax;},true);
    if(rng<1.1) run(seas,'italic 500 12px '+FONT,'rgba(178,210,255,0.95)');
    if(tmax>=0){
      run(places.cities,'500 12px '+FONT,'rgba(255,255,255,0.97)',null,false,true,places.ends[Math.min(tmax,M.rank)]);
      if(tmax>=12) needPlaces(tmax);
    }
  }
}

/* ---------- le ciel : un globe céleste ----------
   Le bouton « Ciel » remplace la Terre par la sphère des étoiles, vue de l'extérieur : les 88 constellations, leurs
   figures et leurs frontières officielles, l'équateur céleste, l'écliptique et le Soleil à la date choisie. Par défaut,
   les figures sont dans le sens où on les voit dans le ciel : l'ascension droite croît vers la gauche, comme l'est quand
   on regarde vers le sud. L'option « globe céleste ancien » les retourne, comme sur les globes d'autrefois, qui
   montraient le ciel vu de l'extérieur. Un clic désigne une constellation : la table de Roman (data/sky.json) dit à
   laquelle appartient le point. Si la page connaît un guide des constellations (window.TERRE_CIEL, une adresse où
   {slug} et {lang} sont remplacés), la fiche de la constellation y est liée. */
var sky={on:false,old:false,data:null,state:0,fails:0,sel:null,want:'',cst:[],by:{},vao:null,vbo:null,n:0,pts:null,sz:null,rgb:null};
function skyLon(ra){ return wrap180(sky.old?ra:-ra); }
function skyV(ra,dec){ return ll2v(dec,skyLon(ra)); }
function skyRaDec(v){ var g=v2ll(v), ra=sky.old?g.lon:-g.lon; return {ra:((ra%360)+360)%360,dec:g.lat}; }
function skyAt(ra,dec){          /* la constellation d'un point (degrés, J2000), lue dans la table de Roman (équinoxe B1875) */
  var d=sky.data, m=d.p1875, a=ra*DEG, f=dec*DEG, x=Math.cos(f)*Math.cos(a), y=Math.cos(f)*Math.sin(a), z=Math.sin(f);
  var X=m[0]*x+m[1]*y+m[2]*z, Y=m[3]*x+m[4]*y+m[5]*z, Z=m[6]*x+m[7]*y+m[8]*z, r=Math.atan2(Y,X)/DEG, de=Math.asin(clamp(Z,-1,1))/DEG;
  if(r<0) r+=360;
  for(var i=0;i<d.roman.length;i++){ var q=d.roman[i]; if(de>=q[2]&&r>=q[0]&&r<q[1]) return sky.by[q[3]]||null; }
  return null;
}
function loadSky(){
  if(sky.state) return;
  sky.state=1;
  fetch('data/sky.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    sky.data=d; sky.state=2; sky.fails=0;
    sky.cst=d.cst.map(function(c){ var o={a:c[0],la:c[1],fr:c[2],slug:c[3],ra:c[4],dec:c[5],rank:c[6],area:c[7],month:c[8],n:[c[2],c[1]],type:5,k:null}; sky.by[o.a]=o; return o; });
    buildSky();
    if(sky.on&&busyMsg){ busyMsg=false; showMsg(''); }
    if(sky.want){ var w=sky.want; sky.want=''; skyGoto(w); }
    if(!qPop.hidden) renderSearch();
    dirty=true;
  }).catch(function(){
    sky.state=0; sky.fails++;
    if(sky.on){ showKey('skyFail',true); busyMsg=true; setTimeout(function(){ if(sky.on) loadSky(); },retryDelay(sky.fails)); }
  });
}
/* Le Soleil sur l'écliptique, à la date et à l'heure du curseur (année en cours ; à un dixième de degré près). */
function eclRaDec(lam){ var l=lam*DEG, e=EPS0*DEG; return {ra:(Math.atan2(Math.sin(l)*Math.cos(e),Math.cos(l))/DEG+360)%360, dec:Math.asin(Math.sin(e)*Math.sin(l))/DEG}; }
function sunRaDec(){
  var n=Date.UTC(new Date().getUTCFullYear(),0,1)/864e5-10957.5+sunSt.day+sunSt.hour/24;
  var L=280.46+0.9856474*n, g=(357.528+0.9856003*n)*DEG;
  return eclRaDec(((L+1.915*Math.sin(g)+0.02*Math.sin(2*g))%360+360)%360);
}
function skyArc(pts){        /* [ra, dec, …] en centièmes de degré -> [lon, lat, …] en degrés, recoupé tous les 2° le long des grands cercles */
  var out=[], prev=null;
  for(var i=0;i<pts.length;i+=2){
    var v=skyV(pts[i]/100,pts[i+1]/100);
    if(prev){
      var n=Math.ceil(Math.acos(clamp(dot(prev,v),-1,1))/DEG/2);
      if(n>1){ var a=arcPts(prev,v,n); for(var k=1;k<n;k++){ var q=v2ll(a[k]); out.push(q.lon,q.lat); } }
    }
    var g=v2ll(v); out.push(g.lon,g.lat); prev=v;
  }
  return out;
}
function skyColor(bv){ return bv<0?[0.72,0.80,1]:bv<0.35?[0.92,0.94,1]:bv<0.8?[1,0.96,0.86]:bv<1.4?[1,0.84,0.66]:[1,0.72,0.58]; }
function buildSky(){         /* tracés et étoiles, refaits quand l'orientation change */
  var d=sky.data; if(!d) return;
  var fig=[], grid=[], ecl=[], p, i, j;
  d.lines.forEach(function(l){ l[1].forEach(function(q){ fig.push(skyArc(q)); }); });
  lineSet('skyFig',fig,[0.50,0.69,1,0.9],true);
  lineSet('skyBnd',d.bounds.map(function(b){ return skyArc(b[2]); }),[0.85,0.71,0.35,0.5],true);
  for(i=0;i<=360;i+=2){ var e=eclRaDec(i); ecl.push(Math.round(e.ra*100),Math.round(e.dec*100)); }
  lineSet('skyEcl',[skyArc(ecl)],[1,0.62,0.30,0.9],true);
  for(i=0;i<24;i++){ p=[]; for(j=-85;j<=85;j+=5) p.push(i*1500,j*100); grid.push(skyArc(p)); }
  for(j=-80;j<=80;j+=10){ if(!j) continue; p=[]; for(i=0;i<=360;i+=5) p.push(i*100,j*100); grid.push(skyArc(p)); }
  lineSet('skyGrid',grid,[0.72,0.80,1,0.24],true);
  skySelLines();
  var s=d.stars, n=s.length/4, buf=new Float32Array(n*7);
  sky.n=n; sky.pts=new Float32Array(n*3); sky.sz=new Float32Array(n); sky.rgb=[];
  for(i=0;i<n;i++){
    var v=skyV(s[i*4]/100,s[i*4+1]/100), m=s[i*4+2]/100, c=skyColor(s[i*4+3]/100), k=0.55+0.45*clamp((5.5-m)/4,0,1), sz=clamp(1.35*(6.2-m),1.4,10);
    sky.pts[i*3]=v[0]; sky.pts[i*3+1]=v[1]; sky.pts[i*3+2]=v[2]; sky.sz[i]=sz;
    sky.rgb.push('rgb('+Math.round(c[0]*k*255)+','+Math.round(c[1]*k*255)+','+Math.round(c[2]*k*255)+')');
    buf.set([v[0],v[1],v[2],sz,c[0]*k,c[1]*k,c[2]*k],i*7);
  }
  skyStars(buf);
}
function skyStars(buf){
  if(!gl) return;
  if(!buf){       /* retour du contexte WebGL : les étoiles sont refaites à partir des tableaux en mémoire */
    if(!sky.pts) return;
    buf=new Float32Array(sky.n*7);
    for(var i=0;i<sky.n;i++){ var c=sky.rgb[i].match(/\d+/g); buf.set([sky.pts[i*3],sky.pts[i*3+1],sky.pts[i*3+2],sky.sz[i],c[0]/255,c[1]/255,c[2]/255],i*7); }
  }
  if(sky.vbo) gl.deleteBuffer(sky.vbo);
  if(sky.vao) gl.deleteVertexArray(sky.vao);
  sky.vao=gl.createVertexArray(); gl.bindVertexArray(sky.vao);
  sky.vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,sky.vbo); gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
  gl.bindVertexArray(null);
}
function skySelLines(){
  var d=sky.data, a=sky.sel&&sky.sel.a; if(!d) return;
  lineSet('skySel',a?d.bounds.filter(function(b){ return b[0]===a||b[1]===a; }).map(function(b){ return skyArc(b[2]); }):[],[1,0.84,0.29,1],true);
}
function skyK(){ return clamp(1.9/cam.range,0.7,2.4); }          /* les étoiles grossissent un peu quand on s'approche */
function renderSky(){
  gl.viewport(0,0,glc.width,glc.height);
  gl.clearColor(0.031,0.047,0.106,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  gl.useProgram(pSky.p);
  gl.uniform3f(pSky.uEye,eye[0],eye[1],eye[2]); gl.uniform3f(pSky.uF,fwd[0],fwd[1],fwd[2]);
  gl.uniform3f(pSky.uR,rgt[0]*TANV*aspect,rgt[1]*TANV*aspect,rgt[2]*TANV*aspect); gl.uniform3f(pSky.uU,upv[0]*TANV,upv[1]*TANV,upv[2]*TANV);
  gl.bindVertexArray(triVao); gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(pLine.p);
  gl.uniformMatrix4fv(pLine.uVP,false,VP); gl.uniform1f(pLine.uEx,0); gl.uniform3f(pLine.uEye,eye[0],eye[1],eye[2]); gl.uniform1f(pLine.uFade,0.05*eyeD);
  function lines(name){ var s=lineSets[name]; if(!s||!s.vao) return; gl.uniform4f(pLine.uColor,s.color[0],s.color[1],s.color[2],s.color[3]); gl.bindVertexArray(s.vao); gl.drawArrays(gl.LINES,0,s.count); }
  if(opt.grid) lines('skyGrid');
  if(opt.equator) lines('equator');
  if(opt.circles) lines('skyEcl');
  if(opt.borders) lines('skyBnd');
  lines('skyFig');
  if(sky.sel) lines('skySel');
  if(sky.vao){
    gl.useProgram(pSStar.p);
    gl.uniformMatrix4fv(pSStar.uVP,false,VP); gl.uniform3f(pSStar.uEye,eye[0],eye[1],eye[2]); gl.uniform1f(pSStar.uK,DPR*skyK());
    gl.bindVertexArray(sky.vao); gl.drawArrays(gl.POINTS,0,sky.n);
  }
  gl.bindVertexArray(null);
}
function renderSkySoft(){      /* sans WebGL : la sphère est un disque teinté ; tracés, étoiles et noms vont sur la toile 2D */
  var g=sctx, cw=glc.width, ch=glc.height, n=120, pts=[], cut=false;
  g.setTransform(1,0,0,1,0,0); g.fillStyle='#080c1b'; g.fillRect(0,0,cw,ch);
  /* le contour de la sphère : le cercle où le regard l'effleure */
  var u=norm(cross(eye,Math.abs(eye[1])<0.9*eyeD?[0,1,0]:[1,0,0])), w=norm(cross(eye,u)), c0=1/(eyeD*eyeD), r0=Math.sqrt(Math.max(0,1-c0));
  for(var i=0;i<n;i++){
    var a=i/n*TAU, P=[eye[0]*c0+(u[0]*Math.cos(a)+w[0]*Math.sin(a))*r0, eye[1]*c0+(u[1]*Math.cos(a)+w[1]*Math.sin(a))*r0, eye[2]*c0+(u[2]*Math.cos(a)+w[2]*Math.sin(a))*r0];
    var x=P[0]-eye[0], y=P[1]-eye[1], z=P[2]-eye[2], zf=x*fwd[0]+y*fwd[1]+z*fwd[2];
    if(zf<=1e-6){ cut=true; break; }
    pts.push([((x*rgt[0]+y*rgt[1]+z*rgt[2])/(zf*TANV*aspect)*0.5+0.5)*cw,(0.5-(x*upv[0]+y*upv[1]+z*upv[2])/(zf*TANV)*0.5)*ch]);
  }
  g.fillStyle='#0b1430';
  if(cut){ g.fillRect(0,0,cw,ch); return; }      /* tout près de la sphère, elle remplit la vue */
  g.beginPath(); pts.forEach(function(q,k){ if(k) g.lineTo(q[0],q[1]); else g.moveTo(q[0],q[1]); }); g.closePath(); g.fill();
}
function skyLabelOf(o){ return li?o.la:o.fr; }
function drawSkyOverlay(ctx){
  var d=sky.data, i, p, k=skyK();
  if(opt.axis) drawAxis(ctx);
  if(!d) return;
  if(soft){
    for(i=0;i<sky.n;i++){
      var v=[sky.pts[i*3],sky.pts[i*3+1],sky.pts[i*3+2]]; p=project(v,0); if(!p) continue;
      ctx.fillStyle=sky.rgb[i]; ctx.beginPath(); ctx.arc(p[0],p[1],Math.max(0.7,sky.sz[i]*0.42*k),0,TAU); ctx.fill();
    }
  }
  var edge=0.10*(1-1/eyeD)+0.01;
  if(opt.sun){        /* le Soleil sur l'écliptique, à la date choisie */
    var s=sunRaDec(), sv=skyV(s.ra,s.dec); p=limb(sv)>0?project(sv,0):null;
    if(p){
      ctx.save(); ctx.fillStyle='#ffd24a'; ctx.strokeStyle='#ffd24a'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(p[0],p[1],5,0,TAU); ctx.fill();
      for(i=0;i<8;i++){ var a=i*TAU/8; ctx.beginPath(); ctx.moveTo(p[0]+Math.cos(a)*8,p[1]+Math.sin(a)*8); ctx.lineTo(p[0]+Math.cos(a)*12,p[1]+Math.sin(a)*12); ctx.stroke(); }
      ctx.restore();
      label(p,t('skySun'),'600 12px '+FONT,'#ffd24a','left',16,0);
    }
  }
  if(opt.circles||opt.equator){      /* les noms des deux grands cercles, sur le devant */
    [[opt.equator,function(l){return {ra:l,dec:0};},'skyEq'],[opt.circles,eclRaDec,'skyEcl']].forEach(function(c){
      if(!c[0]) return;
      var best=null, bl=-1;
      for(var l=0;l<360;l+=10){ var q=c[1](l), v=skyV(q.ra,q.dec), lv=limb(v); if(lv>bl){bl=lv; best=v;} }
      if(best&&bl>edge){ p=project(best,0); if(p) label(p,t(c[2]),'500 11px '+FONT,c[2]==='skyEq'?'rgba(255,214,110,0.95)':'rgba(255,170,100,0.95)','center',0,-11); }
    });
  }
  if(sky.sel){
    var sv2=skyV(sky.sel.ra,sky.sel.dec); p=limb(sv2)>edge?project(sv2,0):null;
    if(p) label(p,skyLabelOf(sky.sel).toUpperCase(),'700 13px '+FONT,'#ffd24a','center',0,0);
  }
  if(!opt.names) return;
  /* les étoiles nommées les plus brillantes, puis les constellations */
  var lim=cam.range>2?1.0:cam.range>1.2?1.7:2.6;
  d.names.forEach(function(s){
    if(s[2]/100>lim) return;
    var v=skyV(s[0]/100,s[1]/100); if(limb(v)<edge) return;
    var q=project(v,0); if(q) label(q,s[3+li],'500 11px '+FONT,'rgba(255,240,205,0.95)','left',6,0);
  });
  var big=cam.range>2.2?40:cam.range>1.4?60:88;          /* de loin, seulement les plus grandes */
  sky.cst.forEach(function(o){
    if(o===sky.sel||o.rank>big) return;
    var v=skyV(o.ra,o.dec); if(limb(v)<edge) return;
    var q=project(v,0); if(q) label(q,skyLabelOf(o).toUpperCase(),'600 11px '+FONT,'rgba(160,185,235,0.95)','center',0,0);
  });
}
function hmStr(ra){ var h=ra/15, hh=Math.floor(h+1e-9), mm=Math.round((h-hh)*60); if(mm===60){hh=(hh+1)%24; mm=0;} return li?hh+'h '+pad(mm)+'m':hh+' h '+pad(mm)+' min'; }
function skyHud(){
  var P=hover?pick(hover.x,hover.y):null, v=P?norm(P):norm(ll2v(cam.lat,cam.lon));
  if(hover&&!P){ setText('gCoord','—'); setText('gElev',''); }
  else{
    var rd=skyRaDec(v); setText('gCoord',tf('skyCoord',hmStr(rd.ra),(rd.dec<0?'−':'+')+nf(Math.abs(rd.dec),0)+'°'));
    var o=sky.data?skyAt(rd.ra,rd.dec):null; setText('gElev',o?skyLabelOf(o):'');
  }
  setText('gAlt',''); setText('gEx',soft?t('softNote'):'');
  var sc=$('gScale'); if(!sc.hidden) sc.hidden=true;
  $('gNeedle').setAttribute('transform','rotate('+(-cam.heading/DEG).toFixed(1)+' 12 12)');
  var tb=$('gTilt'), tp=String(cam.tilt>0.05); if(tb.getAttribute('aria-pressed')!==tp) tb.setAttribute('aria-pressed',tp);
}
function skyCard(o){
  var url=typeof window.TERRE_CIEL==='string'?window.TERRE_CIEL.replace('{slug}',encodeURIComponent(o.slug)).replace('{lang}',li?'en':'fr'):'';
  var nom='<b>'+esc(skyLabelOf(o))+'</b>'+(li||o.fr===o.la?'':' (<i>'+esc(o.la)+'</i>)');
  var rang=li?o.rank+(o.rank%100>=11&&o.rank%100<=13?'th':['th','st','nd','rd','th','th','th','th','th','th'][o.rank%10]):o.rank+(o.rank===1?'ʳᵉ':'ᵉ');
  return tf('skyCard',nom,nf(o.area,0),rang,MONTHS[li][o.month-1])+(url?' <a class="inline" href="'+esc(url)+'" target="_blank" rel="noopener">'+t('skyLink')+'</a>':'');
}
function skySelect(o){
  sky.sel=o||null; skySelLines();
  if(o) showMsg(skyCard(o)); else if(!busyMsg) showMsg('');
  dirty=true;
}
function skyTap(x,y){
  var P=pick(x,y); if(!P||!sky.data){ skySelect(null); return; }
  var rd=skyRaDec(norm(P)), o=skyAt(rd.ra,rd.dec);
  skySelect(o===sky.sel?null:o);
}
function skySearch(txt){
  var q=fold(txt), out=[]; if(!q||!sky.data) return out;
  var sq=' '+q;
  sky.cst.forEach(function(o){
    if(o.k===null){ setKeys(o); o.k3=keyOf(o.a); }
    var s=-1;
    [o.k,o.k2,o.k3].forEach(function(k){ var p=k.indexOf(sq), v=p===0?(k.length===sq.length?0:1):p>0?2:k.indexOf(q)>=0?3:-1; if(v>=0&&(s<0||v<s)) s=v; });
    if(s>=0) out.push([s*100+o.rank/100,o]);
  });
  out.sort(function(a,b){ return a[0]-b[0]; });
  return out.slice(0,8).map(function(x){ return x[1]; });
}
function skyChoose(o){
  skySelect(o);
  flyTo({lat:o.dec,lon:skyLon(o.ra),range:clamp(Math.sqrt(o.area)/22,0.6,2.6)});
  qIn.value=o.n[li]; closeSearch(); if(coarse) qIn.blur();
}
/* Les éléments marqués .t-only ne servent qu'à la Terre, ceux marqués .c-only qu'au ciel. */
var phFr=$('gq').getAttribute('placeholder');
function skyTexts(){ qIn.placeholder=sky.on?t('skyPh'):li?Site.EN.gPh:phFr; }
function setSky(on,quiet){
  if(on===sky.on) return;
  sky.on=on;
  if(on){ if(measure.on) setMeasure(false); pin=null; tourMsg=null; closeSearch(); qIn.value=''; showMsg(''); loadSky(); }
  else{ sky.sel=null; closeSearch(); qIn.value=''; showMsg(''); }
  stage.classList.toggle('sky',on); $('view-globe').classList.toggle('sky',on);
  $('gSky').setAttribute('aria-pressed',String(on));
  if(on&&sky.state===1){ showKey('skyLoading'); busyMsg=true; }
  skyTexts(); hud={}; dirty=true;
  if(!quiet){ prefs.globe.sky=on; savePrefs(); }
}
function setOrient(old){
  sky.old=old; prefs.globe.skyOld=old; savePrefs();
  document.querySelectorAll('#gOrient button').forEach(function(b){ b.setAttribute('aria-pressed',String((b.getAttribute('data-orient')==='old')===old)); });
  /* la vue reste sur le même coin du ciel : la longitude du point visé change de signe */
  cam.lon=wrap180(-cam.lon); cam.heading=-cam.heading;
  buildSky(); dirty=true;
}
/* Une adresse comme #globe-fr-ciel ou #globe-fr-ciel-ori (« sky » en anglais, abréviation de l'UAI) ouvre le globe
   céleste, centré sur la constellation demandée ; un lien du guide des constellations y mène. Sans ces mots,
   l'adresse ne change rien au mode en cours. */
function skyGoto(a){
  if(!sky.data){ sky.want=a; return; }
  var o=null; sky.cst.forEach(function(c){ if(c.a.toLowerCase()===a) o=c; });
  if(o) skyChoose(o);
}
function skyFromHash(){
  var parts=(location.hash||'').slice(1).toLowerCase().split('-'), i=parts.indexOf('ciel'); if(i<0) i=parts.indexOf('sky');
  if(i<0||Site.view!=='globe') return;
  if(!sky.on) setSky(true);
  var a=parts.filter(function(p,k){ return k!==i&&/^[a-z]{3}$/.test(p)&&p!=='day'; })[0];
  if(a) skyGoto(a);
}
window.addEventListener('hashchange',function(){ if(inited) skyFromHash(); });
$('gSky').addEventListener('click',function(){ setSky(!sky.on); });
document.querySelectorAll('#gOrient button').forEach(function(b){ b.addEventListener('click',function(){ var o=b.getAttribute('data-orient')==='old'; if(o!==sky.old) setOrient(o); }); });

/* ---------- barre d'état ---------- */
var hud={};
function setText(id,s){ if(hud[id]!==s){hud[id]=s; $(id).textContent=s;} }
function updateHud(){
  if(sky.on){ skyHud(); return; }
  var P=hover?pick(hover.x,hover.y):null, g=P?v2ll(P):{lat:cam.lat,lon:cam.lon};
  if(hover&&!P){ setText('gCoord','—'); setText('gElev',''); }
  else{
    setText('gCoord',coordStr(g.lat,g.lon));
    if(tz.on){}
    else if(cont.on){ var ck=P||!hover?contAt(g.lat,g.lon):0, cp=ck?paysAt(g.lat,g.lon):-1, cn=ck?(MODELS[cont.model][ck]?contName(MODELS[cont.model][ck]):CONT[ck].n[li]):'', pn=cp>=0?paysList[cp][1+li]:''; setText('gElev',cn+(pn&&pn!==cn?' · '+pn:'')); }
    else if(pop.on){ var hc=P||!hover?paysAt(g.lat,g.lon):-1, hv=hc>=0&&popData?valAt(paysList[hc][0],pop.ind,pop.year):null; setText('gElev',hc<0?'':paysList[hc][1+li]+(hv===null?'':' · '+valStr(pop.ind,hv))); }
    else if(!M.elev) setText('gElev','');
    else if(elev){var e=elevAt(g.lat,g.lon); setText('gElev',e>=0?tf('elev',nf(Math.round(e/10)*10,0)):tf('depth',nf(Math.round(-e/10)*10,0)));}
  }
  var km=(eyeD-1)*RKM; setText('gAlt',tf('eye',nf(km>=1000?Math.round(km/10)*10:Math.round(km),0)));
  setText('gEx',soft?t('softNote'):opt.ex>1&&M.elev&&elev?tf('ex',opt.ex):'');
  var sc=$('gScale');
  if(cam.range>1.3||cam.tilt>0.9){ if(!sc.hidden) sc.hidden=true; }
  else{
    var kmpp=cam.range*2*TANV/H*RKM, raw=kmpp*110, pw=Math.pow(10,Math.floor(Math.log10(raw))), nice=raw/pw>=5?5*pw:raw/pw>=2?2*pw:pw;
    if(sc.hidden) sc.hidden=false;
    $('gScaleBar').style.width=Math.round(nice/kmpp)+'px'; setText('gScaleTxt',nf(nice,0)+' km');
  }
  if(tz.on){
    var fh=tzLive(); if(hud.fLive!==fh){hud.fLive=fh; $('fLive').innerHTML=fh;}
    var zo=P||!hover?tzAt(g.lat,g.lon):null;
    setText('gElev',zo===null?'':offStr(zo)+' · '+clockStr(localAt(zo).h));
  }
  if(lesson.on){
    var sp=sunPos(), html;
    if(pin){
      var al=Math.asin(clamp(dot(pin.v,ll2v(sp.lat,sp.lon)),-1,1))/DEG;
      html=tf(al>=0?'jUp':al>-6?'jTw':'jDown','\u0001',nf(Math.abs(al),0)).replace('\u0001',esc(pin.n));
    } else html=tf('jNoon',lonStr(sp.lon),lonStr(wrap180(sp.lon+180)));
    if(hud.jLive!==html){hud.jLive=html; $('jLive').innerHTML=html;}
    var jdBox=$('jDayBox');
    if(pin){
      var dm=Math.round(dayHours(pin.lat,sp.lat)*60);
      var dt2=dm>=1440?tf('jDayAll','\u0001'):dm<=0?tf('jDayNone','\u0001'):tf('jDayLen','\u0001',durStr(dm/60),durStr((1440-dm)/60));
      dt2=dt2.replace('\u0001',esc(pin.n));
      if(hud.jDay!==dt2){
        hud.jDay=dt2; $('jDayTxt').innerHTML=dt2; jdBox.hidden=false;
        var jdA=(720-dm/2)/14.4, jdB=(720+dm/2)/14.4;     /* jour centré sur midi, en % des 24 heures */
        $('jDayBar').style.background='linear-gradient(to right,var(--night-fill) 0 '+jdA+'%,var(--sun-fill) '+jdA+'% '+jdB+'%,var(--night-fill) '+jdB+'% 100%)';
      }
    } else if(!jdBox.hidden){ jdBox.hidden=true; hud.jDay=null; }
  }
  $('gNeedle').setAttribute('transform','rotate('+(-cam.heading/DEG).toFixed(1)+' 12 12)');
  var tb=$('gTilt'), tp=String(cam.tilt>0.05); if(tb.getAttribute('aria-pressed')!==tp) tb.setAttribute('aria-pressed',tp);
}

/* ---------- gestes ---------- */
var ptrs=new Map(), drag=null, pinch=null, lastClick=0, handlers={};
function xy(ev){var r=glc.getBoundingClientRect(); return {x:ev.clientX-r.left,y:ev.clientY-r.top};}
function panBy(dx,dy){      /* déplacement en pixels quand le pointeur n'est plus sur le globe */
  var k=cam.range*2*TANV/H/DEG, ch=Math.cos(cam.heading), sh=Math.sin(cam.heading);
  var e=-(dx*ch-dy*sh)*k, n=(dx*sh+dy*ch)*k;
  cam.lat=clamp(cam.lat+n,-90,90); cam.lon+=e/Math.max(0.15,Math.cos(cam.lat*DEG));
}
glc.addEventListener('pointerdown',handlers.pointerdown=function(ev){
  var p=xy(ev); glc.focus({preventScroll:true});
  try{glc.setPointerCapture(ev.pointerId);}catch(e){}
  ptrs.set(ev.pointerId,p); stopMotion(); closePanels();
  if(ev.pointerType!=='mouse'&&hover){ hover=null; dirty=true; }       /* l'endroit désigné par un appui précédent */
  if(ptrs.size===1){
    clampCam(); updateCam();
    drag={orbit:ev.button===2||ev.shiftKey||ev.ctrlKey, x0:p.x,y0:p.y,lx:p.x,ly:p.y, P:pick(p.x,p.y), moved:false};
    glc.classList.add('drag');
  } else if(ptrs.size===2){
    var a=[]; ptrs.forEach(function(q){a.push(q);});
    var cx=(a[0].x+a[1].x)/2, cy=(a[0].y+a[1].y)/2;
    clampCam(); updateCam();
    pinch={d:Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)||1, a:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x), cx:cx, cy:cy,
           range:cam.range, heading:cam.heading, tilt:cam.tilt, P:pick(cx,cy)};
    drag=null;
  }
});
glc.addEventListener('pointermove',handlers.pointermove=function(ev){
  var p=xy(ev);
  if(!ptrs.has(ev.pointerId)){ if(ev.pointerType==='mouse'){hover=p; dirty=true;} return; }
  ptrs.set(ev.pointerId,p);
  if(pinch&&ptrs.size>=2){
    var a=[]; ptrs.forEach(function(q){a.push(q);});
    var d=Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)||1, an=Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x), cy=(a[0].y+a[1].y)/2;
    var da=an-pinch.a; da=Math.atan2(Math.sin(da),Math.cos(da));
    cam.range=pinch.range*pinch.d/d; cam.heading=pinch.heading-da; cam.tilt=pinch.tilt+(pinch.cy-cy)*0.006;
    if(pinch.P) grabTo(pinch.P,pinch.cx,pinch.cy);
    dirty=true; return;
  }
  if(!drag) return;
  var dx=p.x-drag.lx, dy=p.y-drag.ly; drag.lx=p.x; drag.ly=p.y;
  if(!drag.moved&&Math.hypot(p.x-drag.x0,p.y-drag.y0)<4) return;
  drag.moved=true;
  if(drag.orbit){ cam.heading-=dx*0.006; cam.tilt-=dy*0.006; }
  else if(!(drag.P&&grabTo(drag.P,p.x,p.y))) panBy(dx,dy);
  if(ev.pointerType==='mouse') hover=p;
  dirty=true;
});
function endPtr(ev){
  var had=ptrs.has(ev.pointerId); ptrs.delete(ev.pointerId);
  if(pinch&&ptrs.size<2){ pinch=null; drag=null; ptrs.clear(); }
  if(drag&&had&&ptrs.size===0){
    var p=xy(ev), moved=drag.moved, orbit=drag.orbit; drag=null; glc.classList.remove('drag');
    if(!moved&&!orbit&&ev.type==='pointerup'){
      var now=performance.now();
      if(measure.on) addMeasure(p.x,p.y);
      else if(now-lastClick<350){ zoomBy(0.45,p.x,p.y); now=0; }
      else if(sky.on) skyTap(p.x,p.y);
      else if(pop.on) popTap(p.x,p.y);
      else if(cont.on){ contTap(p.x,p.y); if(ev.pointerType!=='mouse'){ hover=p; dirty=true; } }       /* au doigt, l'appui désigne aussi le point lu dans la barre */
      else if(tz.on&&ev.pointerType!=='mouse'){ hover=p; dirty=true; }       /* écran tactile : l'appui tient lieu de survol */
      lastClick=now;
    }
  }
  if(ptrs.size===0) glc.classList.remove('drag');
}
handlers.pointerup=handlers.pointercancel=endPtr;
glc.addEventListener('pointerup',endPtr); glc.addEventListener('pointercancel',endPtr);
glc.addEventListener('pointerleave',handlers.pointerleave=function(ev){ if(hover&&ev.pointerType==='mouse'){hover=null; dirty=true;} });       /* au doigt, l'endroit touché reste désigné */
glc.addEventListener('contextmenu',handlers.contextmenu=function(ev){ev.preventDefault();});
glc.addEventListener('wheel',handlers.wheel=function(ev){
  ev.preventDefault();
  var p=xy(ev), d=ev.deltaY*(ev.deltaMode===1?32:ev.deltaMode===2?400:1);
  if(ev.ctrlKey) d*=6;                                  /* pincement sur pavé tactile */
  zoomBy(Math.exp(clamp(d,-240,240)*0.0022),p.x,p.y);
},{passive:false});
glc.addEventListener('keydown',handlers.keydown=function(ev){
  var k=ev.key, s=H*0.12, used=true;
  if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown'){
    stopMotion();
    var dx=k==='ArrowLeft'?1:k==='ArrowRight'?-1:0, dy=k==='ArrowUp'?1:k==='ArrowDown'?-1:0;
    if(ev.shiftKey){ cam.heading+=dx*0.12; cam.tilt+=dy*0.1; } else panBy(dx*s,dy*s);
  }
  else if(k==='+'||k==='=') zoomBy(0.6);
  else if(k==='-'||k==='_') zoomBy(1/0.6);
  else if(k==='n'||k==='N') flyTo({lat:cam.lat,lon:cam.lon,heading:0,tilt:0});
  else if(k==='Home') goHome();
  else if(k==='Escape'&&measure.on) setMeasure(false);
  else if((k==='Enter'||k===' ')&&measure.on) addMeasure(W/2,H/2);       /* le point au centre de la vue, sous la croix */
  else used=false;
  if(used){ev.preventDefault(); dirty=true;}
});

/* ---------- mesure ---------- */
function kbdMeasure(){       /* le globe a-t-il le focus du clavier ? Les consignes et la croix en dépendent */
  try{ return glc.matches(':focus-visible'); }catch(e){ return document.activeElement===glc; }
}
function measureMsg(){
  var n=measure.pts.length, k=kbdMeasure()?'k':'';
  if(n<2){showMsg(t((n?'m1':'m0')+k)); return;}
  var km=0; for(var i=0;i+1<n;i++) km+=Math.acos(clamp(dot(measure.pts[i].v,measure.pts[i+1].v),-1,1))*RKM;
  showMsg(tf('mD'+k,nf(km,km<100?1:0),n>2?tf('mSeg',n-1):''));
}
function addMeasure(x,y){
  var P=pick(x,y); if(!P) return;
  var g=v2ll(P); measure.pts.push({v:norm(P),lat:g.lat,lon:g.lon}); measureMsg(); dirty=true;
}
function setMeasure(on){
  measure.on=on; measure.pts=[]; tourMsg=null;
  $('gMeasure').setAttribute('aria-pressed',String(on)); glc.classList.toggle('measure',on);
  if(on) measureMsg(); else showMsg('');
  dirty=true;
}

/* ---------- recherche ---------- */
var qIn=$('gq'), qPop=$('gqPop'), qList=$('gqList'), qHead=$('gqHead'), qItems=[], qAct=-1;
function parseCoords(s){
  s=s.trim().toLowerCase().replace(/[−–]/g,'-').replace(/º/g,'°');
  var m=/^(-?\d+(?:\.\d+)?)\s*°?\s*([ns])?\s*[\s,;]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([eow])?$/.exec(s)
      ||/^(-?\d+(?:,\d+)?)\s*°?\s*([ns])?\s*[\s;]\s*(-?\d+(?:,\d+)?)\s*°?\s*([eow])?$/.exec(s);
  if(!m) return null;
  var lat=parseFloat(m[1].replace(',','.')), lon=parseFloat(m[3].replace(',','.'));
  if(m[2]==='s') lat=-Math.abs(lat); if(m[4]==='o'||m[4]==='w') lon=-Math.abs(lon);
  if(Math.abs(lat)>90||Math.abs(lon)>180) return null;
  return {lat:lat,lon:lon};
}
function search(txt){
  if(sky.on) return skySearch(txt);
  var out=[], c=parseCoords(txt);
  if(c) return [{coords:true,lat:c.lat,lon:c.lon,n:[coordStr(c.lat,c.lon),coordStr(c.lat,c.lon)]}];
  var q=fold(txt); if(!q||!places) return out;
  needPlaces(14);
  var sq=' '+q, sub=q.length>=3;
  function one(k){        /* 0 : nom exact, 1 : début du nom, 2 : début d'un mot, 3 : milieu d'un mot, -1 : rien */
    var p=k.indexOf(sq);
    return p===0?(k.length===sq.length?0:1):p>0?2:sub&&k.indexOf(q)>=0?3:-1;
  }
  function score(o){
    if(o.k===null) setKeys(o);        /* clé pas encore préparée */
    var a=one(o.k), b; if(o.k2===o.k||a===0) return a;
    b=one(o.k2); return a<0?b:b<0?a:Math.min(a,b);
  }
  places.countries.forEach(function(o){var s=score(o); if(s>=0) out.push([s*100+o.rank-4,o]);});
  for(var ci=0, cn=places.ends[M.rank], cs=places.cities; ci<cn; ci++){ var o=cs[ci], sc=score(o); if(sc>=0) out.push([sc*100+o.rank-(o.cap?2:0)-Math.min(3,o.pop/3000),o]); }
  out.sort(function(x,y){return x[0]-y[0]});
  return out.slice(0,8).map(function(x){return x[1]});
}
function later(fn,ms){          /* fn après une pause de ms ; .flush() l'exécute tout de suite s'il est en attente, .cancel() l'annule */
  var id=0;
  function d(){ clearTimeout(id); id=setTimeout(function(){id=0; fn();},ms||120); }
  d.flush=function(){ if(id){ clearTimeout(id); id=0; fn(); } };
  d.cancel=function(){ clearTimeout(id); id=0; };
  return d;
}
function kindOf(o){return o.type===5?t('cstKind'):o.coords?t('coords'):o.type===0?t('country'):o.cap?t('capital'):t('city');}
function renderSearch(){
  var txt=qIn.value.trim();
  qItems=txt?search(txt):[]; qAct=qItems.length?0:-1;
  var h='';
  qItems.forEach(function(o,i){
    var sub='';
    if(o.type===1&&places){       /* ville : province ou État, puis pays */
      var ad=o.ai>=0&&places.admins[o.ai], an=ad?(li&&ad[1]?ad[1]:ad[0]):'', cn=o.ci>=0?places.countries[o.ci].n[li]:'';
      sub=an&&an!==cn?(cn?an+', '+cn:an):cn;
    }
    if(o.type===5&&!li&&o.la!==o.fr) sub=o.la;
    h+='<li role="option" id="gq-'+i+'" data-i="'+i+'" aria-selected="'+(i===qAct)+'" class="'+(i===qAct?'act':'')+'"><span class="n">'+esc(o.n[li])+(sub?' <span class="c">'+esc(sub)+'</span>':'')+'</span><span class="l">'+kindOf(o)+'</span></li>';
  });
  qList.innerHTML=h; qList.hidden=!qItems.length;
  var none=txt&&!qItems.length&&(places||placesFail); qHead.textContent=none?t(places?'none':'noPlaces'):''; qHead.hidden=!none;
  var open=!!txt&&(qItems.length>0||none);
  qPop.hidden=!open; qIn.setAttribute('aria-expanded',String(open));
  if(qAct>=0) qIn.setAttribute('aria-activedescendant','gq-'+qAct); else qIn.removeAttribute('aria-activedescendant');
}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function setAct(i){
  var old=qList.querySelector('.act'); if(old){old.classList.remove('act'); old.setAttribute('aria-selected','false');}
  qAct=i; var el=qList.children[i]; if(!el) return;
  el.classList.add('act'); el.setAttribute('aria-selected','true'); qIn.setAttribute('aria-activedescendant',el.id);
}
function closeSearch(){qPop.hidden=true; qIn.setAttribute('aria-expanded','false'); qIn.removeAttribute('aria-activedescendant');}
function choosePlace(o){
  if(o.type===5){ skyChoose(o); return; }
  var range=o.coords?0.25:o.type===0?clamp(o.span*DEG*1.9,0.08,1.7):(o.rank<=2?0.14:0.1);
  pin={v:ll2v(o.lat,o.lon),lat:o.lat,lon:o.lon,n:o.n[li],src:o};
  tourMsg=null; if(!measure.on) showMsg('');
  flyTo({lat:o.lat,lon:o.lon,range:range});
  qIn.value=o.n[li]; closeSearch(); if(coarse) qIn.blur();
}
var qLater=later(renderSearch);
qIn.addEventListener('input',qLater);
qIn.addEventListener('focus',function(){ $('gPanel').hidden=true; $('gLayers').setAttribute('aria-expanded','false'); if(qIn.value.trim()) renderSearch(); });
qIn.addEventListener('keydown',function(ev){
  qLater.flush();
  var k=ev.key, n=qItems.length;
  if((k==='ArrowDown'||k==='ArrowUp')&&n){ ev.preventDefault(); if(qPop.hidden) renderSearch(); else setAct(k==='ArrowDown'?(qAct+1)%n:(qAct+n-1)%n); }
  else if(k==='Enter'){ ev.preventDefault(); if(qPop.hidden) renderSearch(); if(qAct>=0&&qItems[qAct]) choosePlace(qItems[qAct]); }
  else if(k==='Escape'){ if(!qPop.hidden){ev.preventDefault(); closeSearch();} else if(qIn.value){ev.preventDefault(); qIn.value=''; pin=null; dirty=true;} }
});
qIn.addEventListener('blur',function(){qLater.cancel(); setTimeout(closeSearch,0);});
qPop.addEventListener('mousedown',function(ev){ev.preventDefault();});
qList.addEventListener('click',function(ev){var el=ev.target.closest('li'); if(el) choosePlace(qItems[+el.getAttribute('data-i')]);});
function closePanels(){ closeSearch(); }

/* ---------- commandes ---------- */
function goHome(){ pin=null; tourMsg=null; if(!measure.on) showMsg(''); flyTo({lat:clamp(cam.lat,-35,45),lon:cam.lon,range:homeRange()}); }
$('gLayers').addEventListener('click',function(){
  var p=$('gPanel'); p.hidden=!p.hidden; this.setAttribute('aria-expanded',String(!p.hidden)); if(!p.hidden) closeSearch();
});
$('gNorth').addEventListener('click',function(){ if(lesson.on&&lesson.ecl) setEcl(false); flyTo({lat:cam.lat,lon:cam.lon,heading:0,tilt:cam.tilt});});
$('gIn').addEventListener('click',function(){zoomBy(0.55);});
$('gOut').addEventListener('click',function(){zoomBy(1/0.55);});
$('gTilt').addEventListener('click',function(){
  var up=cam.tilt>0.05;
  flyTo({lat:cam.lat,lon:cam.lon,heading:cam.heading,tilt:up?0:58*DEG,range:up?cam.range:Math.min(cam.range,1.5)});
});
$('gHome').addEventListener('click',goHome);
$('gMeasure').addEventListener('click',function(ev){
  setMeasure(!measure.on);
  if(measure.on&&ev.detail===0){ glc.focus(); measureMsg(); }       /* bouton actionné au clavier : la suite se passe sur le globe */
});
glc.addEventListener('focus',function(){ if(measure.on){ measureMsg(); dirty=true; } });
glc.addEventListener('blur',function(){ if(measure.on){ measureMsg(); dirty=true; } });
$('gFull').addEventListener('click',function(){
  try{
    if(document.fullscreenElement) document.exitFullscreen();
    else{var p=stage.requestFullscreen&&stage.requestFullscreen(); if(p&&p.catch) p.catch(function(){});}
  }catch(e){}
});
/* Une même option peut avoir une case dans les calques du globe et une autre dans la leçon : elles restent d'accord. */
function setOpt(name,val){
  opt[name]=val;
  document.querySelectorAll('[data-opt="'+name+'"]').forEach(function(el){el.checked=val;});
  if(name==='sun') $('gSunBox').hidden=!val;
  dirty=true;
}
document.querySelectorAll('[data-opt]').forEach(function(el){
  el.addEventListener('change',function(){
    var name=el.getAttribute('data-opt');
    setOpt(name,el.checked); lesson.auto[name]=false;          /* un choix fait à la main n'est plus défait par les étapes */
    if(name==='sun'){ if(!el.checked) sunSt.playing=false; syncSun(); }
    savePrefs();
  });
});
$('gRelief').addEventListener('input',function(){opt.ex=+this.value; $('gReliefOut').textContent='× '+opt.ex; dirty=true; savePrefs();});
$('gDay').addEventListener('input',function(){sunSt.day=+this.value; syncSun(); dirty=true;});
$('gHour').addEventListener('input',function(){sunSt.hour=Math.min(+this.value,23.999); sunSt.playing=false; syncSun(); dirty=true;});
$('gNow').addEventListener('click',function(){sunSt.playing=false; setNow(); syncSun(); dirty=true;});
$('gSpin').addEventListener('click',function(){sunSt.playing=!sunSt.playing; syncSun(); dirty=true;});

var toursEl=$('gTours');
function renderTours(){
  toursEl.innerHTML=TOURS.map(function(x,i){return '<button type="button" data-tour="'+i+'">'+x[5+li]+'</button>';}).join('');
}
toursEl.addEventListener('click',function(ev){
  var b=ev.target.closest('button'); if(!b) return;
  var x=TOURS[+b.getAttribute('data-tour')];
  if(measure.on) setMeasure(false);
  pin=null; tourMsg=x; showMsg(x[7+li]);
  flyTo({lat:x[0],lon:x[1],range:x[2],tilt:x[3]*DEG,heading:x[4]*DEG});
  var r=stage.getBoundingClientRect(); if(r.top<0||r.bottom>window.innerHeight+80) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
});

/* ---------- leçon « Fuseaux horaires » ---------- */
function dayName(shift){ return dateStr(((sunSt.day+shift)%365+365)%365); }
function tzLive(){
  var i=tz.step, sp=sunPos();
  if(i===0) return tf('fLive1',lonStr(sp.lon));
  if(i===1) return tf('fLive2','<b>'+clockStr(sunSt.hour)+'</b>');
  if(i===2) return tz.note>=0?esc(TZX[tz.note][5+li]):t('fLive3');
  if(!tzPx) return t(tzFails?'fTzErr':'fNoTz');
  if(i===3){
    var oa=tzAt(tz.a.lat,tz.a.lon), ob=tzAt(tz.b.lat,tz.b.lon), la=localAt(oa), lb=localAt(ob);
    function one(c,o,l,col){ return '<i style="background:'+col+'"></i>'+tf('fCity','\u0001',clockStr(l.h)+(l.shift>0?', '+t('nextDay'):l.shift<0?', '+t('prevDay'):''),offStr(o)).replace('\u0001',esc(c.n[li])); }
    var d=ob-oa, cmp=d===0?t('fSame'):d>0?tf('fAhead',esc(tz.b.n[li]),durStr(d),esc(tz.a.n[li])):tf('fAhead',esc(tz.a.n[li]),durStr(-d),esc(tz.b.n[li]));
    return one(tz.a,oa,la,'#ffc83c')+'<br>'+one(tz.b,ob,lb,'#5aaaff')+'<br>'+cmp;
  }
  var parts=[];
  [-1,0,1].forEach(function(sh){
    var any=false; for(var o=-12;o<=14;o+=0.25){ if(Math.floor((sunSt.hour+o)/24)===sh){any=true; break;} }
    if(any) parts.push('<i style="background:rgb('+dcol(sh).join(',')+')"></i><b>'+dayName(sh)+'</b>');
  });
  return tf(parts.length>2?'fDate3':'fDateTxt',parts.join(parts.length>2?', ':t('hAnd')));
}
function tzPins(){
  return [{v:ll2v(tz.a.lat,tz.a.lon),lat:tz.a.lat,lon:tz.a.lon,n:tz.a.n[li],color:'#ffc83c'},{v:ll2v(tz.b.lat,tz.b.lon),lat:tz.b.lat,lon:tz.b.lon,n:tz.b.n[li],color:'#5aaaff'}];
}
function renderF(){
  $('fCases').innerHTML=TZX.map(function(c,i){return '<button type="button" data-case="'+i+'" aria-pressed="'+(tz.step===2&&tz.note===i)+'">'+c[li]+'</button>';}).join('');
  document.querySelectorAll('#fSteps li').forEach(function(el){
    var on=+el.getAttribute('data-step')===tz.step; el.classList.toggle('on',on);
    if(on) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
  });
  if(tz.a){ if(document.activeElement!==$('fqA')) $('fqA').value=tz.a.n[li]; if(document.activeElement!==$('fqB')) $('fqB').value=tz.b.n[li]; }
  if(tz.on&&tz.step===3) pins=tzPins();
}
function applyTz(i,keepView){
  tz.step=i; stopMotion(); if(measure.on) setMeasure(false); tourMsg=null; showMsg(''); pin=null;
  setOpt('sun',i<=1||i===4); ['grid','equator','circles','axis'].forEach(function(k){setOpt(k,false);}); setOpt('borders',true); setOpt('names',true);
  pins=i===3?tzPins():[]; if(i!==2) tz.note=-1;
  if(!keepView){
    resize(); cam.heading=0; cam.tilt=0; cam.range=homeRange(); cam.lat=15;
    if(i<=1) cam.lon=sunPos().lon;
    else if(i===3){ var a=ll2v(tz.a.lat,tz.a.lon), b=ll2v(tz.b.lat,tz.b.lon), m=[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
      if(Math.hypot(m[0],m[1],m[2])>0.2){ var g=v2ll(norm(m)); cam.lat=clamp(g.lat,-50,50); cam.lon=g.lon; } else cam.lon=tz.a.lon; }
    else if(i===4){ cam.lon=180; cam.lat=5; }
  }
  sunSt.playing=(i<=1||i===4)&&!reduce;
  hud={}; syncSun(); renderF(); dirty=true; savePrefs();
}
$('fSteps').addEventListener('click',function(ev){
  var li0=ev.target.closest('li[data-step]'), b=ev.target.closest('button'); if(!li0||!b) return;
  if(b.hasAttribute('data-case')){
    var c=TZX[+b.getAttribute('data-case')]; tz.note=+b.getAttribute('data-case');
    applyTz(2,true); flyTo({lat:c[2],lon:c[3],range:c[4]});
  } else applyTz(+li0.getAttribute('data-step'));
  var r=stage.getBoundingClientRect(); if(r.bottom<120||r.top>window.innerHeight-120) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
});
$('fPlay').addEventListener('click',function(){sunSt.playing=!sunSt.playing; syncSun(); dirty=true;});
$('fHour').addEventListener('input',function(){sunSt.hour=Math.min(+this.value,23.999); sunSt.playing=false; hud={}; syncSun(); dirty=true;});
$('fNow').addEventListener('click',function(){sunSt.playing=false; setNow(); hud={}; syncSun(); dirty=true;});
/* Champ de ville avec propositions : entrée, liste, et la fonction appelée quand une ville est choisie. */
function cityCombo(id,choose){
  var inp=$(id), pop=$(id+'Pop'), list=$(id+'List'), head=$(id+'Head'), items=[], act=-1;
  function close(){pop.hidden=true; inp.setAttribute('aria-expanded','false'); inp.removeAttribute('aria-activedescendant');}
  function render(){
    var txt=inp.value.trim();
    items=txt?search(txt).filter(function(o){return o.coords||o.type===1;}):[]; act=items.length?0:-1;
    list.innerHTML=items.map(function(o,i){
      var sub='';
      if(o.type===1&&places){ var ad=o.ai>=0&&places.admins[o.ai], an=ad?(li&&ad[1]?ad[1]:ad[0]):'', cn=o.ci>=0?places.countries[o.ci].n[li]:''; sub=an&&an!==cn?(cn?an+', '+cn:an):cn; }
      return '<li role="option" id="'+id+'-'+i+'" data-i="'+i+'" aria-selected="'+(i===act)+'" class="'+(i===act?'act':'')+'"><span class="n">'+esc(o.n[li])+(sub?' <span class="c">'+esc(sub)+'</span>':'')+'</span></li>';
    }).join('');
    list.hidden=!items.length;
    var none=txt&&!items.length&&(places||placesFail); head.textContent=none?t(places?'none':'noPlaces'):''; head.hidden=!none;
    var open=!!txt&&(items.length>0||none); pop.hidden=!open; inp.setAttribute('aria-expanded',String(open));
    if(act>=0) inp.setAttribute('aria-activedescendant',id+'-'+act); else inp.removeAttribute('aria-activedescendant');
  }
  function pick(o){ inp.value=o.n[li]; close(); if(coarse) inp.blur(); choose({lat:o.lat,lon:o.lon,n:o.n}); }
  var renderLater=later(render);
  inp.addEventListener('input',renderLater);
  inp.addEventListener('focus',function(){setTimeout(function(){ if(document.activeElement===inp) inp.select(); },0);});
  inp.addEventListener('keydown',function(ev){
    renderLater.flush();
    var k=ev.key, n=items.length;
    if((k==='ArrowDown'||k==='ArrowUp')&&n){
      ev.preventDefault(); if(pop.hidden){render(); return;}
      var old=list.querySelector('.act'); if(old){old.classList.remove('act'); old.setAttribute('aria-selected','false');}
      act=k==='ArrowDown'?(act+1)%n:(act+n-1)%n;
      var el=list.children[act]; el.classList.add('act'); el.setAttribute('aria-selected','true'); inp.setAttribute('aria-activedescendant',el.id);
    }
    else if(k==='Enter'){ ev.preventDefault(); if(pop.hidden) render(); if(act>=0&&items[act]) pick(items[act]); }
    else if(k==='Escape'&&!pop.hidden){ ev.preventDefault(); close(); }
  });
  inp.addEventListener('blur',function(){renderLater.cancel(); setTimeout(function(){close(); renderF();},0);});
  pop.addEventListener('mousedown',function(ev){ev.preventDefault();});
  list.addEventListener('click',function(ev){var el=ev.target.closest('li'); if(el) pick(items[+el.getAttribute('data-i')]);});
}
cityCombo('fqA',function(c){tz.a=c; applyTz(3);});
cityCombo('fqB',function(c){tz.b=c; applyTz(3);});
function enterTz(){
  savePrefs();
  $('fStage').appendChild(stage);
  tz.saved={cam:{lat:cam.lat,lon:cam.lon,range:cam.range,heading:cam.heading,tilt:cam.tilt},pin:pin,day:sunSt.day,hour:sunSt.hour};
  tz.on=true; tz.n=1; tz.step=prefs.tz.step; tz.a=prefs.tz.a; tz.b=prefs.tz.b; tz.note=-1;
  $('gPanel').hidden=true; $('gLayers').setAttribute('aria-expanded','false');
  setNow(); speed=1; loadTz();
  applyTz(tz.step);
}
function leaveTz(){
  var sv=tz.saved; savePrefs();
  tz.on=false; pins=[]; sunSt.playing=false;
  $('gSlot').appendChild(stage);
  SHOWN.forEach(function(k){setOpt(k,prefs.globe[k]);}); setOpt('sun',prefs.globe.sun); setOpt('tz',prefs.globe.tz);
  if(sv){ cam.lat=sv.cam.lat; cam.lon=sv.cam.lon; cam.range=sv.cam.range; cam.heading=sv.cam.heading; cam.tilt=sv.cam.tilt; pin=sv.pin; sunSt.day=sv.day; sunSt.hour=sv.hour; }
  stopMotion(); hud={}; syncSun(); dirty=true;
}

/* ---------- vue « Population » ----------
   data/pays.png : chaque pixel vaut 1 + le rang du pays dans data/pays.json (0 : mer). La palette de 256 couleurs des
   fuseaux sert ici à colorier chaque pays selon sa valeur de l'année.
   data/population.json est une copie de export/terre.json du dépôt pib-mondial. À chaque chargement, la page demande
   aussi ce fichier à GitHub et prend le plus récent des deux ; là où la requête échoue (hors ligne, par exemple),
   la copie embarquée sert seule. */
var PW=0, PH=0, paysPx=null, paysTex=null, paysState=0, paysList=[], paysIdx={};
var popData=null, popSrc='', popVer=0, popState=0;
/* Indicateurs d'Our World in Data : data/indicateurs.json, écrit par tools/update_indicators.py. Observés seulement,
   sans projection ni fourchette. Ajouter un indicateur : sa clé dans RAMP, CUTS, XFMT et les textes pInd…, pLeg…, pNote…,
   un bouton dans index.html, la clé dans le contrôle des préférences. La densité suit le même chemin, sans être un
   indicateur d'Our World in Data : voir areaOf. */
var xData=null, xState=0;
function isX(ind){ return ind==='fert'||ind==='life'||ind==='co2'||ind==='urban'; }
function xOf(ind){ return xData&&xData.indicateurs[ind]||null; }
/* Densité : la population de data/population.json (projections et fourchettes comprises) divisée par la superficie des
   terres, que data/indicateurs.json apporte (« superficies ») ; elle attend donc ce fichier, comme les indicateurs. */
function areaOf(code){ var s=xData&&xData.superficies, a=s?(code==='*'?s.monde:s.pays[code]):null; return typeof a==='number'&&a>0?a:null; }
function needX(ind){ return isX(ind)||ind==='dens'; }
function hasInd(ind){ return isX(ind)?!!xOf(ind):ind==='dens'?!!(xData&&xData.superficies):true; }
function densStr(v){ return nf(v,v<1?2:v<10?1:0); }
function decOf(v){ var a=Math.abs(v); return Math.abs(a-Math.round(a))<1e-9?0:Math.abs(a*10-Math.round(a*10))<1e-9?1:2; }
var XFMT={       /* val : valeur seule ; unit : ce qui suit dans une phrase ; tick : étiquette courte */
  fert:{val:function(v){return nf(v,2);}, unit:'pUFert', tick:function(v){return nf(v,decOf(v));}},
  life:{val:function(v){return nf(v,1)+' '+t('pUYears');}, unit:'', tick:function(v){return nf(v,decOf(v));}},
  co2:{val:function(v){return nf(v,v<10?2:1)+' t';}, unit:'pUCo2', tick:function(v){return nf(v,decOf(v))+' t';}},
  urban:{val:function(v){return nf(v,1)+(li?'%':' %');}, unit:'pUUrban', tick:function(v){return nf(v,decOf(v))+(li?'%':' %');}}
};
var LEG={pop:'pLegPop',growth:'pLegGrowth',dens:'pLegDens',gdp:'pLegGdp',fert:'pLegFert',life:'pLegLife',co2:'pLegCo2',urban:'pLegUrban'};
var NOTE={dens:'pNoteDens',fert:'pNoteFert',life:'pNoteLife',co2:'pNoteCo2',urban:'pNoteUrban'};
var POP_URL='https://raw.githubusercontent.com/fbastin/pib-mondial/main/export/terre.json', POP_LS='terre-population';
/* Sept classes par indicateur. Population et PIB : une seule teinte, du clair au foncé. Croissance : bleu quand la
   population baisse, gris quand elle est stable, orange quand elle augmente. */
var RAMP={pop:[[253,233,207],[251,207,154],[248,174,98],[238,138,52],[212,102,26],[168,71,14],[116,48,10]],
          gdp:[[227,238,251],[189,214,243],[143,184,232],[94,150,216],[58,116,192],[35,84,154],[21,58,112]],
          growth:[[44,95,176],[134,174,230],[184,188,198],[246,198,141],[238,154,74],[207,106,28],[143,61,8]],
          dens:[[254,235,226],[252,197,192],[250,159,181],[247,104,161],[221,52,151],[174,1,126],[122,1,119]],
          fert:[[242,240,247],[218,218,235],[188,189,220],[158,154,200],[128,125,186],[106,81,163],[74,20,134]],
          life:[[237,248,233],[199,233,192],[161,217,155],[116,196,118],[65,171,93],[35,139,69],[0,90,50]],
          co2:[[254,229,217],[252,187,161],[252,146,114],[251,106,74],[239,59,44],[203,24,29],[153,0,13]],
          urban:[[229,245,241],[191,230,220],[143,211,196],[91,188,171],[47,158,143],[21,122,110],[11,84,76]]};
var CUTS={pop:[1e3,5e3,2e4,5e4,1e5,5e5], gdp:[2e3,5e3,1e4,2e4,4e4,8e4], growth:[-1,-0.25,0.25,1,2,3],      /* population en milliers */
          dens:[10,25,50,100,200,500],
          fert:[1.5,2.1,3,4,5,6], life:[45,55,65,70,75,80], co2:[0.2,1,2,5,10,15], urban:[20,35,50,60,70,80]};
function classOf(ind,v){ var c=CUTS[ind], k=0; while(k<c.length&&v>=c[k]) k++; return k; }
function popMeta(){ return isX(pop.ind)&&xOf(pop.ind)||(pop.ind==='gdp'?popData.pib:popData.population); }
function curYear(){ var m=popMeta(); return clamp(new Date().getFullYear(),m.debut,m.fin); }
function valAt(code,ind,y){        /* valeur d'un pays ('*' : le monde) pour une année, ou null */
  var f, a, i;
  if(isX(ind)){ f=xOf(ind); if(!f) return null; a=code==='*'?f.monde:f.pays[code]; i=y-f.debut; return a&&i>=0&&a[i]!=null?a[i]:null; }
  f=code==='*'?popData.monde:popData.pays[code]; if(!f) return null;
  if(ind==='gdp'){ a=f.pib; i=y-popData.pib.debut; return a&&i>=0&&a[i]!=null?a[i]:null; }
  a=f.pop; i=y-popData.population.debut; if(!a||i<0||a[i]==null) return null;
  if(ind==='pop') return a[i];
  if(ind==='dens'){ f=areaOf(code); return f?a[i]*1000/f:null; }
  if(i===0) i=1;
  return a[i]!=null&&a[i-1]?(a[i]/a[i-1]-1)*100:null;
}
function bandAt(code,ind,y){       /* fourchette à 80 % [bas, haut], ou null */
  var f=popData.pays[code]; if(!f||ind==='growth'||isX(ind)) return null;
  var m=ind==='gdp'?popData.pib:popData.population, lo=ind==='gdp'?f.pib_bas:f.pop_bas, hi=ind==='gdp'?f.pib_haut:f.pop_haut;
  if(!lo||!hi||m.fourchette_des==null) return null;
  var i=y-m.fourchette_des, s=ind==='dens'?areaOf(code)/1000:1;       /* densité : milliers d'habitants par km² ramenés aux habitants */
  return i>=0&&s&&lo[i]!=null&&hi[i]!=null&&hi[i]>lo[i]?[lo[i]/s,hi[i]/s]:null;
}
function paysAt(lat,lon){          /* rang du pays en ce point, ou -1 */
  if(!paysPx) return -1;
  var x=Math.min(PW-1,Math.max(0,((lon+180)/360*PW)|0)), y=Math.min(PH-1,Math.max(0,((90-lat)/180*PH)|0));
  return paysPx[y*PW+x]-1;
}
function popStr(k){                /* population, donnée en milliers */
  var n=k*1000;
  if(n>=1e9) return nf(n/1e9,2)+' '+t(n>=1.995e9?'pBn2':'pBn');
  if(n>=1e6) return nf(n/1e6,n>=1e7?1:2)+' '+t(n>=1.995e6?'pMn2':'pMn');
  return nf(n>=1e4?Math.round(n/1000)*1000:Math.round(n/100)*100,0);
}
function valStr(ind,v,bare){
  if(isX(ind)){ var F=XFMT[ind]; return F.val(v)+(bare||!F.unit?'':' '+t(F.unit)); }
  if(ind==='pop') return popStr(v)+(bare?'':' '+t(v>=1000?'pInhOf':'pInh'));
  if(ind==='dens') return densStr(v)+(bare?'':' '+t('pUDens'));
  if(ind==='gdp'){ var r=nf(v>=1000?Math.round(v/100)*100:Math.round(v/10)*10,0); return li?'$'+r:r+' $'; }
  var s=(v<0?'−':'+')+nf(Math.abs(v),2)+(li?'%':' %'); return bare?s:s+' '+t('pPerYear');
}
function tickStr(ind,v){           /* étiquette courte : légende et axe */
  if(isX(ind)) return XFMT[ind].tick(v);
  if(v===0&&ind!=='growth') return '0';
  if(ind==='dens') return densStr(v);
  if(ind==='growth') return (v<0?'−':v>0?'+':'')+nf(Math.abs(v),Math.abs(v)%1?(Math.abs(v*10)%1?2:1):0)+(li?'%':' %');
  if(ind==='gdp') return v>=1000?nf(v/1000,(v/1000)%1?1:0)+' '+t('pK'):nf(v,0);
  if(v>=1e6) return nf(v/1e6,(v/1e6)%1?1:0)+' '+t('pMd');
  if(v>=1e3) return nf(v/1e3,(v/1e3)%1?1:0)+' '+t('pM');
  return nf(v,0)+' '+t('pK');
}
function okPop(d){            /* le fichier a-t-il bien la forme attendue ? Tout ce que la vue lit est vérifié, car une copie adoptée est gardée par le navigateur */
  function int(x){ return typeof x==='number'&&isFinite(x)&&Math.floor(x)===x; }
  function span(m){ return !!m&&int(m.debut)&&int(m.fin)&&int(m.observe_jusqua)&&int(m.fourchette_des)&&m.debut<=m.observe_jusqua&&m.observe_jusqua<=m.fin&&m.debut<=m.fourchette_des&&m.fourchette_des<=m.fin&&m.fin-m.debut<1000; }
  function serie(a,max,exact){       /* suite de nombres (ou de trous) d'au plus max valeurs */
    if(!Array.isArray(a)||a.length>max||(exact&&a.length!==max)) return false;
    for(var i=0;i<a.length;i++) if(a[i]!==null&&!(typeof a[i]==='number'&&isFinite(a[i])&&a[i]>=0)) return false;
    return true;
  }
  function opt(a,max){ return a===undefined||serie(a,max); }
  if(!d||d.format!==1||typeof d.version!=='string'||isNaN(Date.parse(d.version))||!span(d.population)||!span(d.pib)) return false;
  var P=d.population, G=d.pib, nP=P.fin-P.debut+1, nG=G.fin-G.debut+1, fP=P.fin-P.fourchette_des+1, fG=G.fin-G.fourchette_des+1, k, f, n=0;
  if(!d.monde||!serie(d.monde.pop,nP,true)||!d.pays||typeof d.pays!=='object'||Array.isArray(d.pays)) return false;
  for(k in d.pays){
    f=d.pays[k]; n++;
    if(!f||typeof f!=='object'||!serie(f.pop,nP)||!opt(f.pib,nG)||!opt(f.pop_bas,fP)||!opt(f.pop_haut,fP)||!opt(f.pib_bas,fG)||!opt(f.pib_haut,fG)||(f.nom!==undefined&&typeof f.nom!=='string')) return false;
  }
  return n>=100;       /* un fichier tronqué à quelques pays n'est pas une mise à jour */
}
function usePop(d,src){            /* adopte ces données si elles sont valides et plus récentes que celles en place */
  if(!okPop(d)||(popData&&Date.parse(d.version)<=Date.parse(popData.version))) return false;
  popData=d; popSrc=src; popVer++; pal.key='';
  if(pop.on){ fixYear(); fillCountries(); renderP(); hud={}; dirty=true; }
  return true;
}
function loadPop(){
  if(popState) return;
  popState=1;
  fetch('data/population.json').then(function(r){return r.json();}).then(function(d){usePop(d,'local');}).catch(function(){}).then(function(){
    try{ var kept=JSON.parse(localStorage.getItem(POP_LS)||'null'); if(kept&&!okPop(kept)) localStorage.removeItem(POP_LS); else usePop(kept,'remote'); }catch(e){ try{localStorage.removeItem(POP_LS);}catch(e2){} }
    if(!popData){ popState=3; renderP(); }
    return fetch(POP_URL,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
      if(usePop(d,'remote')) try{ localStorage.setItem(POP_LS,JSON.stringify(d)); }catch(e){}
    });
  }).catch(function(){});
}
function okX(d){             /* forme de data/indicateurs.json ; un indicateur mal formé est écarté, les autres servent */
  if(!d||d.format!==1||!d.indicateurs||typeof d.indicateurs!=='object') return false;
  function serie(a,n){ if(!Array.isArray(a)||a.length!==n) return false; for(var i=0;i<n;i++) if(a[i]!==null&&!(typeof a[i]==='number'&&isFinite(a[i]))) return false; return true; }
  var any=false;
  var a=d.superficies, ka;
  if(a){       /* superficies : des nombres positifs, sinon la densité reste inactive */
    var bon=!!a.pays&&typeof a.pays==='object'&&typeof a.monde==='number'&&a.monde>0;
    for(ka in a.pays) if(bon&&!(typeof a.pays[ka]==='number'&&a.pays[ka]>0)) bon=false;
    if(bon) any=true; else delete d.superficies;
  }
  for(var k in d.indicateurs){
    var f=d.indicateurs[k], ok=isX(k)&&!!f&&typeof f.debut==='number'&&typeof f.fin==='number'&&f.fin>f.debut&&f.fin-f.debut<1000&&!!f.pays&&typeof f.pays==='object', n, c;
    if(ok){ n=f.fin-f.debut+1; ok=serie(f.monde,n); for(c in f.pays) if(ok&&!serie(f.pays[c],n)) ok=false; }
    if(ok){ f.observe_jusqua=f.fin; any=true; } else delete d.indicateurs[k];
  }
  return any;
}
function loadX(){
  if(xState) return;
  xState=1;
  fetch('data/indicateurs.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
    if(!okX(d)) throw 0;
    xData=d; xState=2; pal.key='';
    if(pop.on){ if(pop.want&&hasInd(pop.want)){ setInd(pop.want); } pop.want=''; renderP(); hud={}; dirty=true; }
  }).catch(function(){ xState=3; pop.want=''; if(pop.on) renderP(); });
}
function loadPays(){
  if(paysState||!inited||!(gl||soft)) return;
  paysState=1; ensurePal();
  Promise.all([fetch('data/pays.json').then(function(r){return r.json();}), loadBitmap('data/pays.png')]).then(function(res){
    var bmp=res[1], w=bmp.width, h=bmp.height, d=pixelsOf(bmp), a=new Uint8Array(w*h), i;
    for(i=0;i<w*h;i++) a[i]=d[i]&255;
    paysList=res[0]; paysIdx={};
    paysList.forEach(function(r,k){ if(paysIdx[r[0]]===undefined||r[5]>paysList[paysIdx[r[0]]][5]) paysIdx[r[0]]=k; });
    PW=w; PH=h; paysPx=a; if(gl) paysTex=lumTex(a,w,h);
    paysState=2; pal.key=''; if(cont.on) ensureCont(); fillCountries(); renderP(); hud={}; dirty=true;
  }).catch(function(){ paysState=0; paysFails++; if(cont.on) renderC(); });
}
function dateLong(dt){ return li?MONTHS[1][dt.getMonth()]+' '+dt.getDate()+', '+dt.getFullYear():dt.getDate()+(dt.getDate()>1?'':'er')+' '+MONTHS[0][dt.getMonth()]+' '+dt.getFullYear(); }
function fixYear(){ if(!popData) return; var m=popMeta(); pop.year=pop.today?curYear():clamp(pop.year,m.debut,m.fin); }
function paysName(code){ var k=paysIdx[code]; return k!==undefined?paysList[k][1+li]:(popData&&popData.pays[code]&&popData.pays[code].nom)||code; }
function fillCountries(){          /* liste des pays qui ont des données, dans l'ordre alphabétique de la langue */
  var sel=$('pCountry'); if(!popData||paysState!==2) return;
  var codes=Object.keys(paysIdx).filter(function(c){return popData.pays[c];});
  codes.sort(function(a,b){return paysName(a).localeCompare(paysName(b),li?'en':'fr');});
  sel.innerHTML='<option value="">'+esc(t('pWorld'))+'</option>'+codes.map(function(c){return '<option value="'+c+'">'+esc(paysName(c))+'</option>';}).join('');
  if(pop.iso&&!popData.pays[pop.iso]) pop.iso='';
  sel.value=pop.iso;
}
function popKind(y){               /* observé, estimé ou projeté */
  var m=popMeta();
  if(y<=m.observe_jusqua) return t('pObs');
  if(isX(pop.ind)) return t('pObs');
  if(pop.ind==='gdp') return t(y<=m.horizon_fmi?'pImf':'pProj');
  return t(y<=new Date().getFullYear()?'pEst':'pProj');
}
/* La courbe du pays choisi (ou du monde) : observé en trait plein, projection en tirets, fourchette en aplat. */
var chart=null;
function niceStep(x){ var p=Math.pow(10,Math.floor(Math.log10(x))), r=x/p; return (r>=5?5:r>=2?2:1)*p; }
function chartP(){
  var box=$('pChart'), key=$('pKey'), code=pop.iso||(pop.ind==='gdp'?'':'*'), m=popMeta(), ind=pop.ind;
  chart=null;
  if(!code){ box.innerHTML=''; key.innerHTML=''; $('pHover').textContent=''; return; }
  var y0=m.debut+(ind==='growth'?1:0), y1=m.fin, vals=[], lo=[], hi=[], y, v, b, vmin=0, vmax=0, any=false, hasBand=false;
  for(y=y0;y<=y1;y++){
    v=valAt(code,ind,y); b=v===null?null:bandAt(code,ind,y); vals.push(v); lo.push(b?b[0]:null); hi.push(b?b[1]:null);
    if(v!==null){ any=true; vmax=Math.max(vmax,v,b?b[1]:v); vmin=Math.min(vmin,v); } if(b) hasBand=true;
  }
  if(!any){ box.innerHTML=''; key.innerHTML=''; $('pHover').textContent=''; return; }
  if(vmax===vmin) vmax=vmin+1;
  var Wc=360, Hc=190, L=46, R=12, T=10, B=24, st=niceStep((vmax-vmin)/3.2), top=Math.ceil(vmax/st-1e-9)*st, bot=Math.floor(vmin/st+1e-9)*st;
  function X(yr){return L+(yr-y0)/(y1-y0)*(Wc-L-R);} function Y(val){return T+(top-val)/(top-bot)*(Hc-T-B);}
  var h='<svg viewBox="0 0 '+Wc+' '+Hc+'" role="img" aria-label="'+esc(tf('pChartAria',code==='*'?t('pWorld'):paysName(code),t(LEG[ind]),y0,y1))+'">', g;
  for(g=bot;g<=top+st*1e-6;g+=st){ h+='<line class="grid" x1="'+L+'" x2="'+(Wc-R)+'" y1="'+Y(g).toFixed(1)+'" y2="'+Y(g).toFixed(1)+'"/><text x="'+(L-6)+'" y="'+(Y(g)+3.5).toFixed(1)+'" text-anchor="end">'+tickStr(ind,Math.abs(g)<st*1e-6?0:g)+'</text>'; }
  [y0,2000,y1].forEach(function(yr,i){ if(yr>y0+15&&yr<y1-15||i!==1) h+='<text x="'+X(yr).toFixed(1)+'" y="'+(Hc-7)+'" text-anchor="'+(i===0?'start':i===2?'end':'middle')+'">'+yr+'</text>'; });
  function path(from,to,arr){ var d='', pen=false; for(var yr=from;yr<=to;yr++){ var q=arr[yr-y0]; if(q===null||q===undefined){pen=false; continue;} d+=(pen?'L':'M')+X(yr).toFixed(1)+' '+Y(q).toFixed(1); pen=true; } return d; }
  if(hasBand){
    var up='', dn='', first=true;
    for(y=y0;y<=y1;y++) if(hi[y-y0]!==null){
      if(first&&y>y0&&vals[y-y0-1]!==null){ up+='M'+X(y-1).toFixed(1)+' '+Y(vals[y-y0-1]).toFixed(1); first=false; }
      up+=(first?'M':'L')+X(y).toFixed(1)+' '+Y(hi[y-y0]).toFixed(1); first=false; dn='L'+X(y).toFixed(1)+' '+Y(lo[y-y0]).toFixed(1)+dn;
    }
    h+='<path class="band" d="'+up+dn+'Z"/>';
  }
  var cut=clamp(m.observe_jusqua,y0,y1);
  h+='<path class="obs" d="'+path(y0,cut,vals)+'"/>';
  if(cut<y1) h+='<path class="proj" d="'+path(cut,y1,vals)+'"/>';
  h+='<line class="hov" id="pHovLine" y1="'+T+'" y2="'+(Hc-B)+'" x1="0" x2="0" visibility="hidden"/>';
  v=vals[pop.year-y0];
  if(pop.year>=y0){ h+='<line class="yr" x1="'+X(pop.year).toFixed(1)+'" x2="'+X(pop.year).toFixed(1)+'" y1="'+T+'" y2="'+(Hc-B)+'"/>'; if(v!==null&&v!==undefined) h+='<circle class="dot" cx="'+X(pop.year).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="4.5"/>'; }
  box.innerHTML=h+'</svg>';
  key.innerHTML='<span><i></i>'+t('pKeyObs')+'</span>'+(cut<y1?'<span><i class="d"></i>'+t('pKeyProj')+'</span>':'')+(hasBand?'<span><i class="b"></i>'+t('pKeyBand')+'</span>':'');
  chart={code:code,ind:ind,y0:y0,y1:y1,L:L,R:R,W:Wc,vals:vals,lo:lo,hi:hi,X:X};
  if(!$('pHover').textContent) $('pHover').textContent=t('pHoverHint');
}
function chartYear(ev){            /* année sous le pointeur */
  var svg=$('pChart').firstChild; if(!chart||!svg) return null;
  var r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*chart.W;
  return clamp(Math.round(chart.y0+(x-chart.L)/(chart.W-chart.L-chart.R)*(chart.y1-chart.y0)),chart.y0,chart.y1);
}
(function(){
  var box=$('pChart'), down=false;
  function hoverAt(ev){
    var y=chartYear(ev), ln=$('pHovLine'); if(y===null) return;
    var v=chart.vals[y-chart.y0], lo=chart.lo[y-chart.y0], hi=chart.hi[y-chart.y0];
    if(ln){ ln.setAttribute('x1',chart.X(y)); ln.setAttribute('x2',chart.X(y)); ln.setAttribute('visibility','visible'); }
    $('pHover').textContent=y+(li?': ':' : ')+(v===null?'—':valStr(chart.ind,v,true)+(lo!==null?' ('+valStr(chart.ind,lo,true)+' – '+valStr(chart.ind,hi,true)+')':''));
  }
  function setAt(ev){ var y=chartYear(ev); if(y===null) return; pop.year=y; pop.today=false; pop.playing=false; renderP(); hoverAt(ev); hud={}; dirty=true; savePrefs(); }
  box.addEventListener('pointerdown',function(ev){ if(!chart) return; down=true; try{box.setPointerCapture(ev.pointerId);}catch(e){} setAt(ev); });
  box.addEventListener('pointermove',function(ev){ if(!chart) return; if(down) setAt(ev); else hoverAt(ev); });
  box.addEventListener('pointerup',function(){down=false;}); box.addEventListener('pointercancel',function(){down=false;});
  box.addEventListener('pointerleave',function(){ if(down) return; var ln=$('pHovLine'); if(ln) ln.setAttribute('visibility','hidden'); $('pHover').textContent=chart?t('pHoverHint'):''; });
})();
function renderP(){
  document.querySelectorAll('#pInd button').forEach(function(b){
    var k=b.getAttribute('data-ind'); b.setAttribute('aria-pressed',String(k===pop.ind)); b.disabled=!hasInd(k);
  });
  document.querySelectorAll('#pSteps li').forEach(function(el){
    var on=+el.getAttribute('data-step')===pop.step; el.classList.toggle('on',on);
    if(on) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
  });
  $('pPlay').textContent=t(pop.playing?'pPause':'pPlay');
  $('pLive').setAttribute('aria-live',pop.playing?'off':'polite');       /* pendant le défilement, un lecteur d'écran n'annonce pas chaque année */
  if(!popData){ $('pLive').textContent=t(popState===3?'pNoData':'pLoading'); return; }
  var m=popMeta(), ind=pop.ind, sl=$('pSlider'), y=pop.year, c=CUTS[ind], w, v, b;
  sl.min=m.debut; sl.max=m.fin; sl.value=y; sl.setAttribute('aria-valuetext',y+', '+popKind(y));
  $('pYear').textContent=y; $('pKind').textContent=popKind(y);
  $('pLegend').innerHTML='<span>'+t(LEG[ind])+'</span><div class="bar">'+RAMP[ind].map(function(q){return '<i style="background:rgb('+q.join(',')+')"></i>';}).join('')+'</div>'+
    '<div class="ticks">'+RAMP[ind].map(function(q,i){return '<span>'+(i<c.length?tickStr(ind,c[i]):'')+'</span>';}).join('')+'</div><span class="nd"><i></i>'+t('pNd')+'</span>';
  w=ind==='gdp'?null:valAt('*',ind,y);
  $('pWorld').innerHTML=w===null?'':tf('pWorldTxt',y,valStr(ind,w));
  $('pNote').hidden=!NOTE[ind]; $('pNote').textContent=NOTE[ind]?t(NOTE[ind]):'';
  if($('pCountry').value!==pop.iso) $('pCountry').value=pop.iso;
  if(!pop.iso) $('pLive').textContent=t(ind==='gdp'?'pPick':'pPickW');
  else{
    v=valAt(pop.iso,ind,y); b=v===null?null:bandAt(pop.iso,ind,y);
    $('pLive').innerHTML=v===null?tf('pNone',esc(paysName(pop.iso)),y):tf('pVal',esc(paysName(pop.iso)),y,valStr(ind,v),y>m.observe_jusqua?' ('+popKind(y)+')':'')+(b?tf('pBand',valStr(ind,b[0],true),valStr(ind,b[1],true)):'')+
      (ind==='dens'&&areaOf(pop.iso)?tf('pArea',nf(areaOf(pop.iso),areaOf(pop.iso)%1?2:0)):'');       /* au km² près, sauf Monaco (2,08 km²) */
  }
  chartP();
  if(isX(ind)){ var xi=xOf(ind), xd=new Date(/^\d{4}-\d\d-\d\d$/.test(xi.maj||'')?xi.maj+'T12:00':xi.maj||xData.version);       /* date seule : midi, pour ne pas reculer d'un jour selon le fuseau */ $('pData').textContent=tf('pDataX',xi.source||'Our World in Data',isNaN(xd)?'—':dateLong(xd)); }
  else $('pData').textContent=tf(popSrc==='remote'?'pDataRemote':'pDataLocal',dateLong(new Date(popData.version)))+
    (ind==='dens'&&xData&&xData.superficies?tf('pDataArea',xData.superficies.source||'FAO',xData.superficies.annee||'—'):'');
  if(pop.on){ var k=pop.iso?paysIdx[pop.iso]:undefined; pins=k===undefined?[]:[{v:ll2v(paysList[k][3],paysList[k][4]),lat:paysList[k][3],lon:paysList[k][4],n:paysList[k][1+li],color:'#ffffff'}]; }
}
function setInd(ind){ if(!hasInd(ind)) ind='pop'; pop.ind=ind; fixYear(); pal.key=''; }
function popTap(x,y){              /* un clic sur le globe choisit le pays */
  var P=pick(x,y); if(!P||!popData) return;
  var g=v2ll(P), k=paysAt(g.lat,g.lon), code=k>=0?paysList[k][0]:'';
  pop.iso=code&&popData.pays[code]?code:''; renderP(); dirty=true; savePrefs();
}
function applyPop(i){
  var now;
  pop.step=i; pop.playing=false; pop.acc=0; stopMotion();
  setInd(i===1?'growth':i===3?'gdp':'pop'); now=curYear();
  resize(); cam.heading=0; cam.tilt=0; cam.range=homeRange();
  if(i===0){ pop.today=false; pop.year=reduce?now:popMeta().debut; pop.stop=now; pop.playing=!reduce; cam.lat=25; cam.lon=65; }
  else if(i===1){ pop.today=true; pop.year=now; cam.lat=12; cam.lon=25; }
  else if(i===2){ pop.today=false; pop.year=popMeta().fin; if(popData.pays.NGA) pop.iso='NGA'; cam.lat=9; cam.lon=8; }
  else { pop.today=true; pop.year=now; cam.lat=25; cam.lon=10; }
  renderP(); hud={}; dirty=true; savePrefs();
}
$('pSteps').addEventListener('click',function(ev){
  var li0=ev.target.closest('li[data-step]'), b=ev.target.closest('button'); if(!li0||!b||!popData) return;
  applyPop(+li0.getAttribute('data-step'));
  var r=stage.getBoundingClientRect(); if(r.bottom<120||r.top>window.innerHeight-120) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
});
$('pInd').addEventListener('click',function(ev){
  var b=ev.target.closest('button[data-ind]'); if(!b||b.disabled||!popData) return;
  pop.step=-1; pop.playing=false; setInd(b.getAttribute('data-ind')); renderP(); hud={}; dirty=true; savePrefs();
});
$('pPlay').addEventListener('click',function(){
  if(!popData) return;
  var m=popMeta();
  if(pop.playing) pop.playing=false;
  else{ if(pop.year>=m.fin) pop.year=m.debut; pop.today=false; pop.stop=m.fin; pop.acc=0; pop.playing=true; }
  renderP(); hud={}; dirty=true;
});
$('pSlider').addEventListener('input',function(){ if(!popData) return; pop.year=+this.value; pop.today=false; pop.playing=false; renderP(); hud={}; dirty=true; savePrefs(); });
$('pNow').addEventListener('click',function(){ if(!popData) return; pop.today=true; pop.playing=false; fixYear(); renderP(); hud={}; dirty=true; savePrefs(); });
$('pCountry').addEventListener('change',function(){
  pop.iso=this.value; renderP(); dirty=true; savePrefs();
  var k=paysIdx[pop.iso]; if(k!==undefined) flyTo({lat:paysList[k][3],lon:paysList[k][4],range:Math.max(cam.range,clamp(paysList[k][5]/22,0.9,2.6))});
});
function enterPop(){
  savePrefs();
  $('pStage').appendChild(stage);
  pop.saved={cam:{lat:cam.lat,lon:cam.lon,range:cam.range,heading:cam.heading,tilt:cam.tilt},pin:pin};
  pop.on=true; pop.step=-1; pop.playing=false; pop.acc=0;
  pop.ind=prefs.pop.ind; pop.today=!prefs.pop.year; pop.year=prefs.pop.year; pop.iso=prefs.pop.iso;
  pop.want=''; if(needX(pop.ind)&&!hasInd(pop.ind)){ pop.want=xState===3?'':pop.ind; pop.ind='pop'; }       /* indicateur mémorisé pas encore chargé : on y revient à son arrivée */
  $('gPanel').hidden=true; $('gLayers').setAttribute('aria-expanded','false');
  stopMotion(); if(measure.on) setMeasure(false); tourMsg=null; showMsg(''); pin=null; sunSt.playing=false;
  setOpt('sun',false); ['grid','equator','circles','axis'].forEach(function(k){setOpt(k,false);}); setOpt('borders',true); setOpt('names',true);
  resize(); cam.heading=0; cam.tilt=0; cam.range=homeRange(); cam.lat=20; cam.lon=15;
  loadPays(); loadPop(); loadX(); fixYear(); fillCountries(); renderP(); hud={}; dirty=true;
}
function leavePop(){
  var sv=pop.saved; savePrefs();
  pop.on=false; pop.playing=false; pins=[];
  $('gSlot').appendChild(stage);
  SHOWN.forEach(function(k){setOpt(k,prefs.globe[k]);}); setOpt('sun',prefs.globe.sun); setOpt('tz',prefs.globe.tz);
  if(sv){ cam.lat=sv.cam.lat; cam.lon=sv.cam.lon; cam.range=sv.cam.range; cam.heading=sv.cam.heading; cam.tilt=sv.cam.tilt; pin=sv.pin; }
  stopMotion(); hud={}; syncSun(); dirty=true;
}

/* ---------- leçon « Continents » ----------
   La carte des continents est tirée de data/pays.png : chaque pays reçoit son continent, et quelques-uns sont coupés
   selon la position du pixel. La limite entre l'Europe et l'Asie coupe la Russie et le Kazakhstan (monts et fleuve
   Oural), le Bosphore et les Dardanelles coupent la Turquie, le canal de Suez coupe l'Égypte ; les terres lointaines
   de la France, des Pays-Bas, de l'Espagne, du Portugal, des États-Unis, du Chili et de l'Indonésie vont au continent
   où elles se trouvent. Les continents sont numérotés du plus grand au plus petit ; superficies en millions de km²,
   habitants en 2025 (Nations unies, arrondis), lab : place du nom, v : vue [latitude, longitude, distance]. */
var CONT=[null,
  {n:['Asie','Asia'],km:44.6,hab:4.8e9,c:[255,176,59],lab:[47,90],v:[35,95,1.9]},
  {n:['Afrique','Africa'],km:30.4,hab:1.5e9,c:[235,94,85],lab:[8,22],v:[2,18,1.7]},
  {n:['Amérique du Nord','North America'],km:24.7,hab:6.1e8,c:[240,220,70],lab:[47,-102],v:[45,-98,1.8]},
  {n:['Amérique du Sud','South America'],km:17.8,hab:4.4e8,c:[80,200,120],lab:[-12,-58],v:[-20,-60,1.6]},
  {n:['Antarctique','Antarctica'],km:14.2,hab:0,c:[140,225,250],lab:[-82,60],v:[-85,30,2.0]},
  {n:['Europe','Europe'],km:10.2,hab:7.5e8,c:[180,120,240],lab:[50,16],v:[52,18,1.1]},
  {n:['Océanie','Oceania'],km:8.5,hab:4.6e7,c:[255,120,200],lab:[-24,134],v:[-20,150,1.6]}];
var LAND=CONT.reduce(function(s,c){return c?s+c.km:s;},0);
/* Les découpages : pour chaque continent ci-dessus, celui dont il prend la couleur (0 : pas compté). */
var MODELS={'7':[0,1,2,3,4,5,6,7],'6':[0,1,2,3,3,5,6,7],'5':[0,1,2,3,3,0,6,7],'eu':[0,1,2,3,4,5,1,7]};
var MERGED={3:{n:['Amérique','America'],lab:[12,-86],v:[8,-80,2.6]},1:{n:['Eurasie','Eurasia'],lab:[55,70],v:[48,65,2.6]}};
var CONT_ISO=['',
  'AFG ARE ARM AZE BGD BHR BRN BTN CHN CYP GEO HKG IDN IND IOT IRN IRQ ISR JOR JPN KAZ KGZ KHM KOR KWT LAO LBN LKA MAC MDV MMR MNG MYS NPL OMN PAK PHL PRK PSE QAT RUS SAU SGP SYR THA TJK TKM TLS TUR TWN UZB VNM YEM',
  'AGO ATF BDI BEN BFA BWA CAF CIV CMR COD COG COM CPV DJI DZA EGY ERI ESH ETH GAB GHA GIN GMB GNB GNQ KEN LBR LBY LSO MAR MDG MLI MOZ MRT MUS MWI NAM NER NGA RWA SDN SEN SHN SLE SOM SSD STP SWZ SYC TCD TGO TUN TZA UGA ZAF ZMB ZWE',
  'ABW AIA ATG BHS BLM BLZ BMU BRB CAN CRI CUB CUW CYM DMA DOM GRD GRL GTM HND HTI JAM KNA LCA MAF MEX MSR NIC PAN PRI SLV SPM SXM TCA TTO USA VCT VGB VIR',
  'ARG BOL BRA CHL COL ECU FLK GUY PER PRY SGS SUR URY VEN',
  'ATA',
  'ALA ALB AND AUT BEL BGR BIH BLR CHE CZE DEU DNK ESP EST FIN FRA FRO GBR GGY GRC HRV HUN IMN IRL ISL ITA JEY LIE LTU LUX LVA MCO MDA MKD MLT MNE NLD NOR POL PRT ROU SMR SRB SVK SVN SWE UKR VAT XKX',
  'ASM AUS COK FJI FSM GUM HMD KIR MHL MNP NCL NFK NIU NRU NZL PCN PLW PNG PYF SLB TON TUV VUT WLF WSM'];
var CONT_OF={};
CONT_ISO.forEach(function(s,k){ if(s) s.split(' ').forEach(function(c){CONT_OF[c]=k;}); });
/* Polygones [latitude, longitude]. EUR_RU : la Russie et le Kazakhstan d'Europe, à l'ouest des monts Oural et au nord
   du fleuve Oural. THRACE : la Turquie d'Europe, au nord-ouest des Dardanelles, de la mer de Marmara et du Bosphore.
   SINAI : l'Égypte d'Asie, à l'est du canal de Suez et du golfe de Suez. */
var EUR_RU=[[90,75],[77.5,71],[72,66],[68.5,66.2],[67,65],[65,60.1],[63.5,59.3],[61.5,59.3],[59.6,59.1],[56.8,60.1],[55.2,59.7],[54.4,59.4],
  [53.4,59.05],[52,58.8],[51.2,58.6],[51.75,55.1],[51.5,53.4],[51.2,51.4],[49.5,51.6],[48.5,51.8],[47.1,51.9],[46.8,51.9],[40,51.9],[40,10],[90,10]];
var THRACE=[[42.6,25.5],[40.5,25.5],[39.9,26.1],[40.45,26.75],[40.75,27.5],[40.85,28.5],[41,29],[41.22,29.13],[42.6,29.13]];
var SINAI=[[31.4,32.3],[30.6,32.32],[30.25,32.45],[29.95,32.56],[29,32.88],[28.3,33.35],[27.65,34.05],[27.6,34.4],[29.6,35.2],[31.6,34.5]];
function inPoly(P,la,lo){
  var c=false;
  for(var i=0,j=P.length-1;i<P.length;j=i++){ var a=P[i], b=P[j]; if((a[0]>la)!==(b[0]>la)&&lo<(b[1]-a[1])*(la-a[0])/(b[0]-a[0])+a[1]) c=!c; }
  return c;
}
var CONT_RULE={
  RUS:function(la,lo){ return lo>10&&lo<80&&inPoly(EUR_RU,la,lo)?6:1; },
  KAZ:function(la,lo){ return la>46.6&&inPoly(EUR_RU,la,lo)?6:1; },
  TUR:function(la,lo){ return inPoly(THRACE,la,lo)?6:1; },
  EGY:function(la,lo){ return inPoly(SINAI,la,lo)?1:2; },
  FRA:function(la,lo){ return lo<-30?(la<9?4:3):lo>30?2:6; },         /* Guyane ; Antilles ; La Réunion et Mayotte */
  NLD:function(la,lo){ return lo<-30?3:6; },                           /* Bonaire, Saint-Eustache et Saba */
  ESP:function(la){ return la<35.95?2:6; },                             /* Canaries, Ceuta et Melilla */
  PRT:function(la){ return la<34?2:6; },                                /* Madère */
  USA:function(la,lo){ return lo<-140&&la<30||lo>0&&la<50?7:3; },       /* Hawaï et les îles du Pacifique */
  CHL:function(la,lo){ return lo<-100?7:4; },                           /* île de Pâques */
  IDN:function(la,lo){ return lo>130.9?7:1; }                           /* moitié ouest de la Nouvelle-Guinée */
};
/* La limite entre l'Europe et l'Asie, tracée à l'étape 3 : de la mer de Kara aux Dardanelles, par l'Oural, la mer
   Caspienne, les crêtes du Caucase, la mer Noire, le Bosphore et la mer de Marmara. */
var EA_LINE=[[68.5,66.2],[67,65],[65,60.1],[63.5,59.3],[61.5,59.3],[59.6,59.1],[56.8,60.1],[55.2,59.7],[54.4,59.4],[53.4,59.05],[52,58.8],
  [51.2,58.6],[51.75,55.1],[51.5,53.4],[51.2,51.4],[49.5,51.6],[48.5,51.8],[47.1,51.9],[46.8,51.9],[41.5,49.1],[41.22,47.86],[41.7,46.6],
  [42.58,45.32],[42.7,44.52],[43,43.6],[43.35,42.44],[43.55,41.2],[43.95,39.9],[44.4,38.7],[44.85,37.4],[41.22,29.13],[41,29],[40.85,28.5],
  [40.75,27.5],[40.45,26.75],[39.95,26.15]];
/* Lieux de l'étape 3 : [nom fr, nom en, latitude, longitude, distance, phrase fr, phrase en] */
var CPLACES=[
  ["Oural","Urals",59,60,1.1,"Les monts Oural, puis le fleuve Oural, séparent la Russie d'Europe de la Russie d'Asie. Plus des trois quarts des Russes vivent du côté européen.","The Ural Mountains, then the Ural River, separate European Russia from Asian Russia. More than three quarters of Russians live on the European side."],
  ["Caucase","Caucasus",42.6,44.5,0.5,"Plus au sud, la limite traverse la mer Caspienne, puis suit les crêtes du Caucase. La Géorgie, l'Arménie et l'Azerbaïdjan sont rangés ici en Asie, mais on les compte parfois en Europe.","Further south, the boundary crosses the Caspian Sea, then follows the crests of the Caucasus. Georgia, Armenia and Azerbaijan are placed in Asia here, but they are sometimes counted in Europe."],
  ["Bosphore","Bosphorus",41.08,29.03,0.18,"À Istanbul, le détroit du Bosphore coupe la ville en deux : une rive en Europe, l'autre en Asie. Moins d'un kilomètre sépare les deux continents à l'endroit le plus étroit.","In Istanbul, the Bosphorus strait cuts the city in two: one shore in Europe, the other in Asia. Less than a kilometre separates the two continents at the narrowest point."],
  ["Suez","Suez",30.3,32.5,0.3,"L'isthme de Suez, en Égypte, relie l'Afrique à l'Asie. Le canal de Suez le traverse depuis 1869 : à l'est, la péninsule du Sinaï est en Asie.","The Isthmus of Suez, in Egypt, joins Africa to Asia. The Suez Canal has crossed it since 1869: to the east, the Sinai Peninsula is in Asia."],
  ["Panama","Panama",8.6,-79,0.35,"L'isthme de Panama relie l'Amérique du Nord à l'Amérique du Sud. Le canal de Panama le traverse depuis 1914. La limite entre les deux continents suit la frontière entre le Panama et la Colombie.","The Isthmus of Panama joins North America to South America. The Panama Canal has crossed it since 1914. The boundary between the two continents follows the border between Panama and Colombia."]];
var contPx=null, contTex=null, paysFails=0, contLab={}, cKeyFor='', cChipsFor=-1, cLiveTxt='';
function buildCont(){          /* un octet par pixel de data/pays.png : 0 pour la mer, sinon le numéro du continent */
  var n=paysList.length, base=new Uint8Array(n+2), rule=new Array(n+2), a=new Uint8Array(PW*PH), x, y, k, o, la;
  for(k=0;k<n;k++){ base[k+1]=CONT_OF[paysList[k][0]]||0; rule[k+1]=CONT_RULE[paysList[k][0]]||null; }
  for(y=0;y<PH;y++){
    la=90-(y+0.5)/PH*180; o=y*PW;
    for(x=0;x<PW;x++){ k=paysPx[o+x]; if(k&&k<=n) a[o+x]=rule[k]?rule[k](la,(x+0.5)/PW*360-180):base[k]; }
  }
  return a;
}
function ensureCont(){
  if(contPx||paysState!==2) return;
  contPx=buildCont(); if(gl) contTex=lumTex(contPx,PW,PH);
  pal.key=''; renderC(); hud={}; dirty=true;
}
function contAt(lat,lon){      /* numéro du continent en ce point, 0 en mer ou tant que la carte n'est pas prête */
  if(!contPx) return 0;
  var x=Math.min(PW-1,Math.max(0,((lon+180)/360*PW)|0)), y=Math.min(PH-1,Math.max(0,((90-lat)/180*PH)|0));
  return contPx[y*PW+x];
}
function contParts(dk){ var m=MODELS[cont.model], r=[]; for(var i=1;i<=7;i++) if(m[i]===dk) r.push(i); return r; }
function contOne(dk){ return contParts(dk).length>1?MERGED[dk]:CONT[dk]; }      /* nom, place du nom et vue d'un continent du découpage */
function contName(dk){ return contOne(dk).n[li]; }
function contSum(dk,f){ return contParts(dk).reduce(function(s,i){return s+CONT[i][f];},0); }
function habStr(x){ return x>=1e9?tf(x>=2e9?'habBns':'habBn',nf(Math.round(x/1e8)/10,1)):tf('habMn',nf(Math.round(x/1e6),0)); }
function contLive(){
  if(!contPx) return t(paysFails&&!paysState?'cNoMap':'cLoading');
  if(cont.sel){ var km=contSum(cont.sel,'km'); return tf(cont.sel===5?'cCardAnt':'cCard',esc(contName(cont.sel)),nf(km,1),nf(Math.round(km/LAND*100),0),habStr(contSum(cont.sel,'hab'))); }
  if(cont.step===2) return cont.place>=0?esc(CPLACES[cont.place][5+li]):t('cLive3');
  if(cont.step===3) return t('cModel'+cont.model);
  return t(cont.step===4?'cLive5':cont.step===1?'cLive2':'cLive1');
}
function contLabels(){         /* les noms écrits sur le globe, un par continent du découpage */
  if(contLab[cont.model]) return contLab[cont.model];
  var m=MODELS[cont.model], seen={}, out=[];
  for(var i=1;i<=7;i++){ var dk=m[i]; if(!dk||seen[dk]) continue; seen[dk]=1; var o=contOne(dk); out.push({n:o.n,lat:o.lab[0],lon:o.lab[1],v:ll2v(o.lab[0],o.lab[1]),type:4}); }
  return contLab[cont.model]=out;
}
function renderC(){
  var m=MODELS[cont.model], seen={}, html='', i, dk;
  if(cKeyFor!==cont.model+li){        /* la légende change avec le découpage : un bouton par continent */
    cKeyFor=cont.model+li;
    for(i=1;i<=7;i++){ dk=m[i]; if(!dk||seen[dk]) continue; seen[dk]=1;
      html+='<button type="button" data-c="'+dk+'"><i style="background:rgb('+CONT[dk].c.join(',')+')"></i>'+esc(contName(dk))+'</button>'; }
    $('cKey').innerHTML=html;
  }
  if(cChipsFor!==li){
    cChipsFor=li;
    $('cPlaces').innerHTML=CPLACES.map(function(c,k){return '<button type="button" data-place="'+k+'">'+c[li]+'</button>';}).join('');
    $('cModels').innerHTML=['7','6','5','eu'].map(function(k){return '<button type="button" data-model="'+k+'">'+t('cBtn'+k)+'</button>';}).join('');
  }
  document.querySelectorAll('#cKey button').forEach(function(b){ b.setAttribute('aria-pressed',String(+b.getAttribute('data-c')===cont.sel)); });
  document.querySelectorAll('#cPlaces button').forEach(function(b){ b.setAttribute('aria-pressed',String(cont.step===2&&+b.getAttribute('data-place')===cont.place)); });
  document.querySelectorAll('#cModels button').forEach(function(b){ b.setAttribute('aria-pressed',String(b.getAttribute('data-model')===cont.model)); });
  document.querySelectorAll('#cSteps li').forEach(function(el){
    var on=+el.getAttribute('data-step')===cont.step; el.classList.toggle('on',on);
    if(on) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
  });
  var txt=contLive(); if(txt!==cLiveTxt){ cLiveTxt=txt; $('cLive').innerHTML=txt; }
}
function contView(v,how){
  if(how==='fly') flyTo({lat:v[0],lon:v[1],range:v[2]});
  else{ stopMotion(); cam.lat=v[0]; cam.lon=v[1]; cam.range=v[2]; cam.heading=0; cam.tilt=0; }
}
/* how : 'set' place la caméra d'un coup, 'fly' l'y amène, 'keep' la laisse où elle est */
function applyCont(i,how){
  cont.step=i; cont.place=-1; cont.sel=i===1?1:0;
  if(i!==3) cont.model='7';
  if(measure.on) setMeasure(false); tourMsg=null; showMsg(''); pin=null;
  resize(); var home=homeRange();
  if(how!=='keep') contView(i===1?CONT[1].v:i===2?[49,45,1.7]:i===3?[20,-25,home]:i===4?[-5,-20,home]:[20,10,home],how);
  renderC(); hud={}; dirty=true; savePrefs();
}
function contSel(dk,fly){
  cont.sel=dk; if(dk&&fly) contView(contOne(dk).v,'fly');
  renderC(); hud={}; dirty=true;
}
function contTap(x,y){           /* un clic sur le globe choisit le continent ; en mer, plus aucun */
  var P=pick(x,y), g=P?v2ll(P):null, k=g?contAt(g.lat,g.lon):0;
  contSel(k?MODELS[cont.model][k]:0,false);
}
$('cKey').addEventListener('click',function(ev){
  var b=ev.target.closest('button[data-c]'); if(!b) return;
  var dk=+b.getAttribute('data-c'); contSel(cont.sel===dk?0:dk,cont.sel!==dk);
});
$('cSteps').addEventListener('click',function(ev){
  var li0=ev.target.closest('li[data-step]'), b=ev.target.closest('button'); if(!li0||!b) return;
  if(b.hasAttribute('data-place')){
    var c=CPLACES[+b.getAttribute('data-place')];
    if(cont.step!==2) applyCont(2,'keep');
    cont.place=+b.getAttribute('data-place'); cont.sel=0; contView([c[2],c[3],c[4]],'fly'); renderC(); dirty=true;
  } else if(b.hasAttribute('data-model')){
    if(cont.step!==3) applyCont(3,'keep');
    cont.model=b.getAttribute('data-model'); cont.sel=0; renderC(); hud={}; dirty=true; savePrefs();
  } else applyCont(+li0.getAttribute('data-step'),'fly');
  var r=stage.getBoundingClientRect(); if(r.bottom<120||r.top>window.innerHeight-120) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
});
function enterCont(){
  var st=prefs.cont.step, md=prefs.cont.model;
  savePrefs();
  $('cStage').appendChild(stage);
  cont.saved={cam:{lat:cam.lat,lon:cam.lon,range:cam.range,heading:cam.heading,tilt:cam.tilt},pin:pin};
  cont.on=true;
  $('gPanel').hidden=true; $('gLayers').setAttribute('aria-expanded','false');
  stopMotion(); sunSt.playing=false;
  setOpt('sun',false); ['grid','equator','circles','axis'].forEach(function(k){setOpt(k,false);}); setOpt('borders',true); setOpt('names',true);
  loadPays(); ensureCont();
  applyCont(st,'set'); if(st===3){ cont.model=md; renderC(); savePrefs(); }
}
function leaveCont(){
  var sv=cont.saved; savePrefs();
  cont.on=false; cont.sel=0;
  $('gSlot').appendChild(stage);
  SHOWN.forEach(function(k){setOpt(k,prefs.globe[k]);}); setOpt('sun',prefs.globe.sun); setOpt('tz',prefs.globe.tz);
  if(sv){ cam.lat=sv.cam.lat; cam.lon=sv.cam.lon; cam.range=sv.cam.range; cam.heading=sv.cam.heading; cam.tilt=sv.cam.tilt; pin=sv.pin; }
  stopMotion(); hud={}; syncSun(); dirty=true;
}

/* ---------- niveau de détail ---------- */
function showMode(){
  document.querySelectorAll('#gMode button').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-mode')===mode));});
  $('gModeTxt').textContent=t(M.txt);
  $('gRelief').closest('.row').hidden=soft||!M.elev;
}
function setMode(m,chosen){
  mode=m; M=MODES[m]; if(chosen) modeChosen=true;
  showMode();
  if(inited&&(gl||soft)){
    if(M.elev&&!elevState) loadElev(); else { elevVer++; rebuildLines(); }       /* le relief apparaît ou s'aplatit */
    needSmall(); W=0; dirty=true;                                                 /* W=0 : la toile est redimensionnée à la netteté du mode */
  }
  if(chosen) savePrefs();
}
$('gMode').addEventListener('click',function(ev){var b=ev.target.closest('button'); if(b) setMode(b.getAttribute('data-mode'),true);});

/* ---------- leçon « Jour et nuit » ---------- */
function jCity(){
  var c=JCITIES[Math.max(0,lesson.city)], o=lesson.city<0&&lesson.place?lesson.place:{lat:c[2],lon:c[3],n:[c[0],c[1]]};
  return {v:ll2v(o.lat,o.lon),lat:o.lat,lon:o.lon,n:o.n[li],src:{n:o.n}};
}
function renderJ(){
  $('jCities').innerHTML=JCITIES.map(function(c,i){return '<button type="button" data-jcity="'+i+'" aria-pressed="'+(i===lesson.city&&lesson.step===2)+'">'+c[li]+'</button>';}).join('');
  document.querySelectorAll('#jSteps li').forEach(function(el){
    var on=+el.getAttribute('data-step')===lesson.step; el.classList.toggle('on',on);
    if(on) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
  });
}
function applyStep(i){
  lesson.step=i; stopMotion(); if(measure.on) setMeasure(false); tourMsg=null; showMsg('');
  /* Chaque étape allume ce qu'elle commente et éteint ce qu'une étape précédente avait allumé, sans toucher aux choix de l'utilisateur. */
  var need={grid:i===3,equator:i===4,circles:i===4};
  setOpt('sun',true);
  for(var k in need){
    if(need[k]&&!opt[k]){ setOpt(k,true); lesson.auto[k]=true; }
    else if(!need[k]&&lesson.auto[k]){ setOpt(k,false); lesson.auto[k]=false; }
  }
  if(i===4&&lesson.day!==null) sunSt.day=lesson.day;        /* les autres étapes gardent la date choisie */
  pin=i===2?jCity():(i===4?(pin||jCity()):null);      /* l'étape 5 compare la durée du jour : elle suit une ville, la première par défaut */
  var sl=sunPos().lon;
  resize(); cam.heading=0; cam.tilt=0;
  cam.range=Math.max(1.6/Math.sin(FOV/2*0.97),1.1/Math.sin(Math.atan(TANV*aspect)))-1;     /* la Terre et son axe tiennent dans le cadre */
  if(i===3){ lesson.follow=null; cam.lat=15; cam.lon=sl-25; }
  else{
    lesson.follow=i===4?-90:-75;
    lesson.elev=i===2&&pin.lat<-15?-0.16:0.16;                 /* hauteur de la caméra au-dessus du plan de l'orbite */
    cam.lat=i===2?clamp(pin.lat*0.55,-30,30):i===4?clamp(sunPos().lat*1.1,-25,25):12;
    cam.lon=wrap180(sl+lesson.follow);
  }
  sunSt.playing=i>0&&!reduce;
  if(i===4&&lesson.day!==null) lesson.today=false;
  syncSun(); renderJ(); dirty=true; savePrefs();
}
$('jSteps').addEventListener('click',function(ev){
  var li0=ev.target.closest('li[data-step]'); if(!li0) return;
  var b=ev.target.closest('button'); if(!b) return;
  var st=+li0.getAttribute('data-step');
  if(b.hasAttribute('data-jcity')){ lesson.city=+b.getAttribute('data-jcity'); st=2; jq.value=''; }
  lesson.day=b.hasAttribute('data-jday')?+b.getAttribute('data-jday'):(st===4&&b.classList.contains('go')&&lesson.step!==4?171:null);
  if(lesson.day!==null) st=4;
  applyStep(st);
  var r=stage.getBoundingClientRect(); if(r.bottom<120||r.top>window.innerHeight-120) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
});
$('jPlay').addEventListener('click',function(){sunSt.playing=!sunSt.playing; syncSun(); dirty=true;});
function setEcl(on){
  lesson.ecl=on;
  if(lesson.follow!==null){
    if(on){ var B=eclBasis(), U=ll2v(cam.lat,cam.lon); lesson.follow=Math.atan2(dot(U,B.P),dot(U,B.S))/DEG; lesson.elev=clamp(Math.asin(clamp(dot(U,B.Ne),-1,1)),-1.3,1.3); }
    else lesson.follow=wrap180(cam.lon-sunPos().lon);
  }
  if(!on) cam.heading=0;
  dirty=true;
}
/* Inclinaison de l'axe : elle change la course du Soleil, donc la limite du jour et la durée du jour, et la vue suit le plan de l'orbite pour la montrer. */
function tiltStr(v){ return nf(v,v%1?1:0)+'°'; }      /* 0°, 23,4°, 90° */
function setTilt(v,user){
  v=clamp(Math.round(v*10)/10,0,90); if(Math.abs(v-EPS0)<0.06) v=EPS0;
  lesson.tilt=v;
  var s=$('jTilt'), o=tiltStr(v);
  if(Math.abs(+s.value-v)>0.05) s.value=v;
  s.setAttribute('aria-valuetext',o); $('jTiltOut').textContent=o;
  document.querySelectorAll('[data-jtilt]').forEach(function(b){ b.setAttribute('aria-pressed',String(Math.abs(+b.getAttribute('data-jtilt')-v)<0.06)); });
  if(!lesson.on) return;
  syncCircles();
  if(user&&!lesson.ecl){ setEcl(true); savePrefs(); }
  hud={}; dirty=true;
}
$('jTilt').addEventListener('input',function(){setTilt(+this.value,true);});
document.querySelectorAll('[data-jtilt]').forEach(function(b){ b.addEventListener('click',function(){setTilt(+b.getAttribute('data-jtilt'),true);}); });
/* champ « ville à suivre » de l'étape 3 */
var jq=$('jq'), jqPop=$('jqPop'), jqList=$('jqList'), jqHead=$('jqHead'), jqItems=[], jqAct=-1;
function jqClose(){jqPop.hidden=true; jq.setAttribute('aria-expanded','false'); jq.removeAttribute('aria-activedescendant');}
function jqRender(){
  var txt=jq.value.trim();
  jqItems=txt?search(txt).filter(function(o){return o.coords||o.type===1;}):[]; jqAct=jqItems.length?0:-1;
  jqList.innerHTML=jqItems.map(function(o,i){
    var sub='';
    if(o.type===1&&places){ var ad=o.ai>=0&&places.admins[o.ai], an=ad?(li&&ad[1]?ad[1]:ad[0]):'', cn=o.ci>=0?places.countries[o.ci].n[li]:''; sub=an&&an!==cn?(cn?an+', '+cn:an):cn; }
    return '<li role="option" id="jq-'+i+'" data-i="'+i+'" aria-selected="'+(i===jqAct)+'" class="'+(i===jqAct?'act':'')+'"><span class="n">'+esc(o.n[li])+(sub?' <span class="c">'+esc(sub)+'</span>':'')+'</span></li>';
  }).join('');
  jqList.hidden=!jqItems.length;
  var none=txt&&!jqItems.length&&(places||placesFail); jqHead.textContent=none?t(places?'none':'noPlaces'):''; jqHead.hidden=!none;
  var open=!!txt&&(jqItems.length>0||none); jqPop.hidden=!open; jq.setAttribute('aria-expanded',String(open));
  if(jqAct>=0) jq.setAttribute('aria-activedescendant','jq-'+jqAct); else jq.removeAttribute('aria-activedescendant');
}
function jqChoose(o){
  lesson.city=-1; lesson.place={lat:o.lat,lon:o.lon,n:o.n};
  jq.value=o.n[li]; jqClose(); if(coarse) jq.blur();
  lesson.day=null; applyStep(2);
  var r=stage.getBoundingClientRect(); if(r.bottom<120||r.top>window.innerHeight-120) stage.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
}
var jqLater=later(jqRender);
jq.addEventListener('input',jqLater);
jq.addEventListener('keydown',function(ev){
  jqLater.flush();
  var k=ev.key, n=jqItems.length;
  if((k==='ArrowDown'||k==='ArrowUp')&&n){
    ev.preventDefault(); if(jqPop.hidden){jqRender(); return;}
    var old=jqList.querySelector('.act'); if(old){old.classList.remove('act'); old.setAttribute('aria-selected','false');}
    jqAct=k==='ArrowDown'?(jqAct+1)%n:(jqAct+n-1)%n;
    var el=jqList.children[jqAct]; el.classList.add('act'); el.setAttribute('aria-selected','true'); jq.setAttribute('aria-activedescendant',el.id);
  }
  else if(k==='Enter'){ ev.preventDefault(); if(jqPop.hidden) jqRender(); if(jqAct>=0&&jqItems[jqAct]) jqChoose(jqItems[jqAct]); }
  else if(k==='Escape'&&!jqPop.hidden){ ev.preventDefault(); jqClose(); }
});
jq.addEventListener('blur',function(){jqLater.cancel(); setTimeout(jqClose,0);});
jqPop.addEventListener('mousedown',function(ev){ev.preventDefault();});
jqList.addEventListener('click',function(ev){var el=ev.target.closest('li'); if(el) jqChoose(jqItems[+el.getAttribute('data-i')]);});
$('jDay').addEventListener('input',function(){sunSt.day=+this.value; lesson.today=false; syncSun(); dirty=true; savePrefs();});
$('jToday').addEventListener('click',function(){var h=sunSt.hour; setNow(); sunSt.hour=h; lesson.today=true; syncSun(); dirty=true; savePrefs();});
$('jSpeed').addEventListener('input',function(){speed=SPEEDS[+this.value]; syncSun(); savePrefs();});
function enterLesson(){
  savePrefs();                                      /* réglages du globe, tels qu'on les quitte */
  $('jStage').appendChild(stage);
  lesson.saved={cam:{lat:cam.lat,lon:cam.lon,range:cam.range,heading:cam.heading,tilt:cam.tilt},pin:pin,day:sunSt.day,hour:sunSt.hour};
  lesson.on=true; lesson.auto={}; $('gPanel').hidden=true; $('gLayers').setAttribute('aria-expanded','false');
  var L=prefs.lesson;                               /* la leçon reprend là où on l'avait laissée */
  lesson.step=L.step; lesson.city=L.city; lesson.place=L.place; lesson.day=null;
  setNow(); lesson.today=L.day===null; if(!lesson.today) sunSt.day=L.day;
  speed=SPEEDS[L.speed]; $('jSpeed').value=L.speed;
  lesson.ecl=L.ecl; setTilt(lesson.tilt);
  $('jq').value=lesson.city<0&&lesson.place?lesson.place.n[li]:'';
  SHOWN.forEach(function(k){setOpt(k,L.show[k]);}); setOpt('tz',false);
  applyStep(lesson.step);
}
function leaveLesson(){
  var sv=lesson.saved; savePrefs();
  lesson.on=false; lesson.follow=null; sunSt.playing=false; speed=1; syncCircles();
  $('gSlot').appendChild(stage);
  SHOWN.forEach(function(k){setOpt(k,prefs.globe[k]);}); setOpt('sun',prefs.globe.sun); setOpt('tz',prefs.globe.tz);
  if(sv){ cam.lat=sv.cam.lat; cam.lon=sv.cam.lon; cam.range=sv.cam.range; cam.heading=sv.cam.heading; cam.tilt=sv.cam.tilt; pin=sv.pin; sunSt.day=sv.day; sunSt.hour=sv.hour; }
  stopMotion(); syncSun(); dirty=true;
}
/* au chargement : le niveau de détail choisi, sinon « standard » sur écran tactile et « complet » ailleurs */
if(prefs.globe.mode){ mode=prefs.globe.mode; modeChosen=true; } else mode=coarse?'std':'full';
M=MODES[mode];
/* les calques du globe tels qu'on les avait laissés */
SHOWN.forEach(function(k){setOpt(k,prefs.globe[k]);}); setOpt('sun',prefs.globe.sun); setOpt('tz',prefs.globe.tz);
tz.a=prefs.tz.a; tz.b=prefs.tz.b;
opt.ex=prefs.globe.ex; $('gRelief').value=opt.ex; $('gReliefOut').textContent='× '+opt.ex;
sky.old=prefs.globe.skyOld;
document.querySelectorAll('#gOrient button').forEach(function(b){ b.setAttribute('aria-pressed',String((b.getAttribute('data-orient')==='old')===sky.old)); });

/* ---------- langue et vue ---------- */
Site.onLang(function(l){
  li=l==='en'?1:0; hud={}; widths.clear();
  $('pHover').textContent='';
  renderTours(); syncSun(); renderJ(); renderF(); showMode(); fillCountries(); renderP(); renderC();
  if(pin&&pin.src){ if(qIn.value===pin.src.n[1-li]) qIn.value=pin.src.n[li]; pin.n=pin.src.n[li]; }
  if(measure.on) measureMsg(); else if(tourMsg) showMsg(tourMsg[7+li]);
  else if(msgKey){ var mb=busyMsg; showKey(msgKey,msgEl.classList.contains('bad')); busyMsg=mb; }
  skyTexts(); if(sky.on&&sky.sel) showMsg(skyCard(sky.sel));
  if(!qPop.hidden) renderSearch();
  dirty=true;
});
Site.onView(function(v){
  if(v!=='globe'&&sky.on) setSky(false,true);       /* les leçons montrent la Terre ; le choix est retrouvé au retour */
  var here=v==='globe'||v==='continents'||v==='jour'||v==='fuseaux'||v==='population';
  if(here&&!inited) init();
  if(v==='globe'&&prefs.globe.sky&&!sky.on) setSky(true,true);
  if(v==='globe') skyFromHash();
  if(v!=='jour'&&lesson.on) leaveLesson();
  if(v!=='fuseaux'&&tz.on) leaveTz();
  if(v!=='population'&&pop.on) leavePop();
  if(v!=='continents'&&cont.on) leaveCont();
  if(v==='jour'&&!lesson.on) enterLesson();
  if(v==='fuseaux'&&!tz.on) enterTz();
  if(v==='population'&&!pop.on) enterPop();
  if(v==='continents'&&!cont.on) enterCont();
  if(here){ hud={}; dirty=true; }
});

/* ---------- démarrage ---------- */
function setupGL(){       /* programmes et objets fixes ; refait après une perte du contexte WebGL */
  pTile=program(VS_TILE,FS_TILE,['aDir','aElev','aUV'],['uVP','uEx','uTex','uNight','uTz','uPal','uSun','uSunOn','uNightOn','uTzOn']);
  pLine=program(VS_LINE,FS_LINE,['aDir','aElev'],['uVP','uEx','uEye','uColor','uFade']);
  pAtmo=program(VS_ATMO,FS_ATMO,['aP'],['uEye','uR','uU','uF','uSun','uSunOn']);
  pStar=program(VS_STAR,FS_STAR,['aP'],['uVP','uSize']);
  pSky=program(VS_ATMO,FS_SKY,['aP'],['uEye','uR','uU','uF']);
  pSStar=program(VS_SSTAR,FS_SSTAR,['aP','aC'],['uVP','uEye','uK']);
  aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  var s=20240611, st=new Float32Array(STARS*4);
  function rnd(){s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;}
  for(var i=0;i<STARS;i++){var z=rnd()*2-1, a=rnd()*TAU, r=Math.sqrt(1-z*z), b=rnd(); st[i*4]=r*Math.cos(a); st[i*4+1]=z; st[i*4+2]=r*Math.sin(a); st[i*4+3]=b*b*b;}
  starVao=gl.createVertexArray(); gl.bindVertexArray(starVao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,st,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
  triVao=gl.createVertexArray(); gl.bindVertexArray(triVao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0); gl.bindVertexArray(null);
}
function loadNight(){
  var gen=glGen;
  loadBitmap('tiles/night.jpg').then(function(bmp){
    if(soft){ NW=bmp.width; NH=bmp.height; nightPx=pixelsOf(bmp); } else if(gen===glGen) nightTex=makeTex(bmp,true,false);
    dirty=true;
  }).catch(function(){});
}
/* Perte du contexte WebGL (onglet mis en arrière-plan sur mobile, pilote graphique relancé…) : tout ce qui vivait sur la
   carte graphique est détruit. On l'oublie, puis au retour du contexte on recrée les objets fixes et les textures dont
   les données sont en mémoire ; les tuiles et l'image de nuit sont redemandées (le navigateur les a en cache). */
function glLost(){
  gl=null; glGen++;
  tiles.clear(); usedBytes=0; ibos={};
  for(var k in lineSets){ lineSets[k].vao=lineSets[k].vbo=null; }
  sky.vao=sky.vbo=null;
  nightTex=tzTexReal=tzTexIdeal=paysTex=contTex=palTex=null; palKey=''; pal.key='';
  showKey('lost',true);
}
function glBack(){
  gl=glCtx;
  try{ setupGL(); }catch(e){ gl=null; return; }
  rebuildLines(); skyStars();
  if(tzState||paysState) ensurePal();
  if(tzState) tzTexIdeal=lumTex(tzIdeal,2048,1);
  if(tzPx) tzTexReal=lumTex(tzPx,TZW,TZH);
  if(paysPx) paysTex=lumTex(paysPx,PW,PH);
  if(contPx) contTex=lumTex(contPx,PW,PH);
  loadNight();
  showKey('loading'); busyMsg=true; stage.setAttribute('aria-busy','true'); hud={}; dirty=true;
}
function init(){
  inited=true;
  setNow(); sunSt.hour=Math.floor(sunSt.hour*4)/4;
  gl=glCtx=getGL();
  if(gl) try{ setupGL(); }catch(e){ gl=null; }
  if(!gl){        /* pas de WebGL utilisable : rendu par le processeur, sur une toile neuve (l'ancienne a pu garder un contexte 3D) */
    var c2=glc.cloneNode(false); glc.parentNode.replaceChild(c2,glc);
    ['pointerdown','pointermove','pointerup','pointercancel','pointerleave','contextmenu','keydown'].forEach(function(n){c2.addEventListener(n,handlers[n]);});
    c2.addEventListener('wheel',handlers.wheel,{passive:false});
    glc=c2; sctx=glc.getContext('2d');
    if(!sctx){showKey('noGL',true); return;}
    soft=true; opt.ex=0;
    if(!modeChosen&&mode==='full'){ mode='std'; M=MODES.std; }       /* sans carte graphique, on part moins chargé */
    showMode();
  }
  if(gl){
    glc.addEventListener('webglcontextlost',function(ev){ ev.preventDefault(); glLost(); });
    glc.addEventListener('webglcontextrestored',glBack);
  }

  showKey('loading'); busyMsg=true;
  resize(); cam.range=homeRange(); placeFromUrl();
  buildGraticule();
  fetch('tiles/levels.json').then(function(r){return r.json()}).then(function(m){ if(m&&m.length&&m[0].cols) meta=m; }).catch(function(){}).then(function(){dirty=true;});
  if(M.elev) loadElev();
  fetch('data/lines.json').then(function(r){return r.json()}).then(function(d){
    lineSet('coast',d.coast,[1,1,1,0.5]); lineSet('lakes',d.lakes,[1,1,1,0.4]); lineSet('borders',d.borders,[1,0.93,0.72,0.8]); dirty=true;
  }).catch(function(){});
  loadPlaces();
  loadNight();
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){widths.clear(); dirty=true;});
  if(window.ResizeObserver) new ResizeObserver(function(){dirty=true;}).observe(stage);
  window.addEventListener('resize',function(){dirty=true;});
  syncSun();
  lastT=performance.now(); requestAnimationFrame(frame);
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(0.1,(now-lastT)/1000); lastT=now;
  if(!(gl||soft)||(Site.view!=='globe'&&Site.view!=='continents'&&Site.view!=='jour'&&Site.view!=='fuseaux'&&Site.view!=='population')) return;
  step(dt);
  if(resize()) dirty=true;
  if(!dirty){
    if(soft&&refineAt&&now>refineAt){ refineAt=0; renderSoft(true); }       /* à l'arrêt : image à pleine définition */
    return;
  }
  dirty=false;
  clampCam(); updateCam();
  if(soft){ renderSoft(false); refineAt=now+280; } else render();
  drawOverlay(); updateHud();
}
/* Montre un lieu : un repère nommé, et la caméra qui y vole. o : {lat, lon, n:[fr, en], range} ; un nom vide laisse le
   repère anonyme (pour une question) ; null l'enlève. range : distance de la caméra en rayons terrestres (0,5 par défaut). */
function place(o){
  if(!o){ pin=null; dirty=true; return; }
  var n=o.n||['',''], same=pin&&pin.lat===o.lat&&pin.lon===o.lon;
  pin={v:ll2v(o.lat,o.lon),lat:o.lat,lon:o.lon,n:n[li],src:{n:n,type:1}}; dirty=true;
  if(!same||o.range!==undefined) flyTo({lat:o.lat,lon:o.lon,range:o.range===undefined?0.5:o.range});
}
/* ?place=48.87,2.33&name=Paris (ou name=Londres|London) : la page s'ouvre sur ce lieu. */
function placeFromUrl(){
  var q=new URLSearchParams(location.search), a=(q.get('place')||'').split(',').map(Number);
  if(a.length<2||!isFinite(a[0])||!isFinite(a[1])||Math.abs(a[0])>90||Math.abs(a[1])>180) return;
  var n=(q.get('name')||'').slice(0,120).split('|');
  place({lat:a[0],lon:a[1],n:[n[0],n[1]||n[0]],range:a[2]>0?a[2]:0.5});
}
window.EarthGlobe={cam:cam,opt:opt,flyTo:flyTo,place:place,redraw:function(){dirty=true;},
  pixel:function(lat,lon){return project(ll2v(lat,lon),0);},
  continent:function(lat,lon){return contAt(lat,lon);},
  sky:function(){return {on:sky.on,old:sky.old,state:sky.state,sel:sky.sel?sky.sel.a:null};},
  skyPixel:function(a){var o=sky.by[a]; return o?project(skyV(o.ra,o.dec),0):null;},
  stats:function(){return {soft:soft,tiles:soft?softTiles.size:tiles.size,loading:loading+softLoading,mb:Math.round((usedBytes+softBytes)/1048576),level:gl||soft?wantedLevel():-1,cost:Math.round(softCost)};}};
})();
