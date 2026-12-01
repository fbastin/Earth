#!/usr/bin/env python3
"""Construit data/sky.json, les données du globe céleste (mode « Ciel » du globe).

    python3 tools/build_sky.py <dossier_cache> [<racine_du_dépôt>]

Télécharge dans le dossier cache, une seule fois, les sources suivantes, puis écrit data/sky.json :
  - d3-celestial (Olaf Frohn, licence BSD à trois clauses) : noms des constellations, lignes des figures,
    étoiles jusqu'à la magnitude 6 ;
  - la table de Roman (1987, CDS VI/42, par VizieR) : les frontières officielles de Delporte (1930) ;
  - le catalogue des noms d'étoiles de l'UAI (IAU-CSN, WGSN).
Rien d'autre que la bibliothèque standard de Python.

La table de Roman découpe le ciel de l'équinoxe B1875 en bandes de déclinaison : un point appartient à la première
bande qui le contient. On en tire les frontières (ramenées en J2000), les superficies, le centre de chaque
constellation et le mois où elle passe au méridien vers 21 h. La table elle-même est livrée avec la matrice de
précession J2000 → B1875 : la page s'en sert pour savoir dans quelle constellation tombe un point cliqué.
"""
import json
import math
import os
import re
import sys
import unicodedata
import urllib.request

SOURCES = {
    "constellations.json": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/constellations.json",
    "constellations.lines.json": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/constellations.lines.json",
    "stars.6.json": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json",
    "roman.tsv": "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=VI/42/data&-out.all&-out.max=1000",
    "IAU-CSN.txt": "https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt",
}
MAG_MAX = 5.5          # étoiles dessinées
MAG_NOMS = 2.6         # étoiles nommées sur le globe

# Noms français corrigés (ceux de d3-celestial ne conviennent pas toujours) et nom latin officiel de l'UAI.
FR = {'Ser': 'Serpent', 'Oph': 'Ophiuchus', 'Sct': 'Écu de Sobieski', 'Mon': 'Licorne', 'Pic': 'Peintre',
      'Men': 'Table', 'Hyi': 'Hydre mâle', 'Vul': 'Petit Renard', 'Equ': 'Petit Cheval', 'Nor': 'Règle',
      'Ret': 'Réticule', 'Cae': 'Burin', 'Aps': 'Oiseau de paradis', 'Tel': 'Télescope', 'Pyx': 'Boussole',
      'Ant': 'Machine pneumatique', 'CVn': 'Chiens de chasse', 'CrA': 'Couronne australe', 'CrB': 'Couronne boréale',
      'Eri': 'Éridan', 'Hya': 'Hydre', 'PsA': 'Poisson austral', 'TrA': 'Triangle austral', 'Vol': 'Poisson volant'}
LATIN = {'Ser': 'Serpens', 'CrA': 'Corona Australis'}
# Noms d'étoiles en français, quand ils diffèrent de l'anglais.
NOM_FR = {'Betelgeuse': 'Bételgeuse', 'Aldebaran': 'Aldébaran', 'Vega': 'Véga', 'Altair': 'Altaïr',
          'Regulus': 'Régulus', 'Antares': 'Antarès', 'Polaris': 'Polaire', 'Denebola': 'Dénébola',
          'Alpheratz': 'Alphératz', 'Saiph': 'Saïph', 'Meissa': 'Meïssa', 'Spica': 'Épi'}


def telecharger(cache):
    os.makedirs(cache, exist_ok=True)
    for nom, url in SOURCES.items():
        chemin = os.path.join(cache, nom)
        if os.path.exists(chemin) and os.path.getsize(chemin) > 0:
            continue
        print("téléchargement :", url)
        req = urllib.request.Request(url, headers={"User-Agent": "earth-build-sky"})
        with urllib.request.urlopen(req, timeout=120) as r, open(chemin + ".part", "wb") as f:
            f.write(r.read())
        os.replace(chemin + ".part", chemin)


# ---------------------------------------------------------------- précession J2000 → B1875 (Meeus, chap. 21)
def matrice_precession():
    t = (2405889.25855 - 2451545.0) / 36525.0
    s = math.pi / 180 / 3600
    zeta = (2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3) * s
    z = (2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3) * s
    theta = (2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3) * s

    def rz(a):
        c, n = math.cos(a), math.sin(a)
        return [[c, -n, 0], [n, c, 0], [0, 0, 1]]

    def ry(a):
        c, n = math.cos(a), math.sin(a)
        return [[c, 0, -n], [0, 1, 0], [n, 0, c]]

    def mul(a, b):
        return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

    return mul(rz(z), mul(ry(theta), rz(zeta)))


P = matrice_precession()
PT = [[P[j][i] for j in range(3)] for i in range(3)]


def vec(ra, de):
    a, d = math.radians(ra), math.radians(de)
    return [math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)]


def radec(v):
    return math.degrees(math.atan2(v[1], v[0])) % 360, math.degrees(math.asin(max(-1, min(1, v[2]))))


def tourner(m, v):
    return [m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] for i in range(3)]


def vers2000(ra, de):
    return radec(tourner(PT, vec(ra, de)))


def slug(latin):
    s = unicodedata.normalize('NFKD', latin).encode('ascii', 'ignore').decode()
    return s.lower().replace(' ', '-')


def construire(cache, racine):
    lire = lambda n: open(os.path.join(cache, n), encoding="utf-8").read()
    # la table de Roman
    roman = []
    for ligne in lire("roman.tsv").splitlines():
        p = ligne.split('\t')
        if len(p) == 5 and p[0].strip().isdigit():
            roman.append((float(p[1]) * 15, float(p[2]) * 15, float(p[3]), p[4].strip()))
    assert len(roman) > 300, "table de Roman incomplète"

    def cst1875(ra, de):
        ra %= 360
        for lo, hi, dlo, c in roman:
            if de >= dlo and lo <= ra < hi:
                return c
        return ''

    decs = sorted({-90.0, 90.0} | {r[2] for r in roman})
    ras = sorted({0.0, 360.0} | {r[0] for r in roman} | {r[1] for r in roman})
    nb, nr = len(decs) - 1, len(ras) - 1
    grille = [[cst1875((ras[j] + ras[j + 1]) / 2, (decs[i] + decs[i + 1]) / 2) for j in range(nr)] for i in range(nb)]

    # les constellations
    cst = {}
    for f in json.loads(lire("constellations.json"))['features']:
        a, p = f['id'], f['properties']
        if a not in cst:
            cst[a] = {'la': LATIN.get(a, p['name']), 'fr': FR.get(a, re.sub(r'[ -​ ]', ' ', p['fr']).strip())}
    assert len(cst) == 88, len(cst)

    # superficies et centres (B1875), d'après les cellules
    aire = {a: 0.0 for a in cst}
    somme = {a: [0.0, 0.0, 0.0] for a in cst}
    for i in range(nb):
        s0, s1 = math.sin(math.radians(decs[i])), math.sin(math.radians(decs[i + 1]))
        for j in range(nr):
            c = grille[i][j]
            da = math.radians(ras[j + 1] - ras[j]) * (s1 - s0)
            aire[c] += da * (180 / math.pi) ** 2
            v = vec((ras[j] + ras[j + 1]) / 2, (decs[i] + decs[i + 1]) / 2)
            for k in range(3):
                somme[c][k] += da * v[k]
    rang = {a: k + 1 for k, a in enumerate(sorted(aire, key=aire.get, reverse=True))}

    # les frontières : segments à ascension droite ou à déclinaison constante (B1875), recoupés tous les degrés
    bornes = []

    def segment(a, b, pts):
        out = []
        for ra, de in pts:
            r2, d2 = vers2000(ra, de)
            out += [round(r2 * 100), round(d2 * 100)]
        bornes.append([a, b, out])

    for i in range(nb - 1):
        j = 0
        while j < nr:
            a, b = grille[i][j], grille[i + 1][j]
            if a == b:
                j += 1
                continue
            k = j
            while k + 1 < nr and grille[i][k + 1] == a and grille[i + 1][k + 1] == b:
                k += 1
            de = decs[i + 1]
            n = max(1, math.ceil((ras[k + 1] - ras[j]) * math.cos(math.radians(de))))
            segment(a, b, [(ras[j] + (ras[k + 1] - ras[j]) * q / n, de) for q in range(n + 1)])
            j = k + 1
    for j in range(nr):
        i = 0
        while i < nb:
            a, b = grille[i][j], grille[i][(j + 1) % nr]
            if a == b:
                i += 1
                continue
            k = i
            while k + 1 < nb and grille[k + 1][j] == a and grille[k + 1][(j + 1) % nr] == b:
                k += 1
            ra = ras[j + 1] % 360
            n = max(1, math.ceil(decs[k + 1] - decs[i]))
            segment(a, b, [(ra, decs[i] + (decs[k + 1] - decs[i]) * q / n) for q in range(n + 1)])
            i = k + 1

    # les lignes des figures (J2000, en centièmes de degré)
    lignes = {}
    for f in json.loads(lire("constellations.lines.json"))['features']:
        for l in f['geometry']['coordinates']:
            lignes.setdefault(f['id'], []).append([round(x * 100) for p in l for x in (p[0] % 360, p[1])])

    # les étoiles, et les noms officiels de l'UAI pour les plus brillantes
    noms = {}
    fin = re.compile(r'\s(?:-?\d+\.\d+|_)\s+\S+\s+(\d+|_)\s+(?:\d+|_)\s+-?\d+\.\d+\s+-?\d+\.\d+\s+\d{4}-\d\d-\d\d')
    for ligne in lire("IAU-CSN.txt").splitlines():
        if ligne.startswith(('#', '$')):
            continue
        m = fin.search(ligne)
        if m and m.group(1) != '_':
            noms[int(m.group(1))] = ligne[18:36].strip() or ligne[:18].strip()
    etoiles, nommees = [], []
    for f in sorted(json.loads(lire("stars.6.json"))['features'], key=lambda f: f['properties']['mag']):
        mag = f['properties']['mag']
        if mag > MAG_MAX:
            continue
        ra, de = f['geometry']['coordinates'][0] % 360, f['geometry']['coordinates'][1]
        bv = f['properties'].get('bv')
        bv = float(bv) if bv not in ('', None) else 0.6
        etoiles += [round(ra * 100), round(de * 100), round(mag * 100), round(bv * 100)]
        nom = noms.get(int(f['id']))
        if nom and mag <= MAG_NOMS:
            nommees.append([round(ra * 100), round(de * 100), round(mag * 100), NOM_FR.get(nom, nom), nom])

    # le mois où la constellation passe au méridien vers 21 h (heure solaire locale)
    def mois(ra):
        jour = (80 + ((ra / 15 - 9) % 24) / 24 * 365.25 - 1) % 365 + 1
        fins = [31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]
        return next(k + 1 for k, f in enumerate(fins) if jour <= f)

    sortie = []
    for a in sorted(cst, key=lambda a: cst[a]['la']):
        s = somme[a]
        l = math.sqrt(sum(x * x for x in s))
        ra, de = vers2000(*radec([x / l for x in s]))
        sortie.append([a, cst[a]['la'], cst[a]['fr'], slug(cst[a]['la']), round(ra, 2), round(de, 2),
                       rang[a], round(aire[a]), mois(ra)])

    donnees = {
        "version": 1,
        "sources": "d3-celestial (Olaf Frohn, licence BSD) ; table de Roman, CDS VI/42 ; IAU-CSN (WGSN)",
        "p1875": [round(x, 12) for row in P for x in row],
        "roman": [[round(lo, 4), round(hi, 4), dlo, c] for lo, hi, dlo, c in roman],
        "cst": sortie,
        "lines": [[a, lignes[a]] for a in sorted(lignes)],
        "bounds": bornes,
        "stars": etoiles,
        "names": nommees,
    }
    dest = os.path.join(racine, "data", "sky.json")
    with open(dest, "w", encoding="utf-8") as f:
        json.dump(donnees, f, ensure_ascii=False, separators=(',', ':'))
        f.write("\n")
    print("%s : %d constellations, %d étoiles, %d noms, %d segments de frontière, %d Ko"
          % (dest, len(sortie), len(etoiles) // 4, len(nommees), len(bornes), os.path.getsize(dest) // 1024))
    return aire, rang


def main(argv):
    if len(argv) not in (2, 3):
        print(__doc__)
        return 2
    cache = argv[1]
    racine = argv[2] if len(argv) == 3 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    telecharger(cache)
    construire(cache, racine)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
