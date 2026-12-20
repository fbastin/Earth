#!/usr/bin/env python3
"""Les capitales des données du globe, là où Natural Earth ne suffit pas.

Natural Earth marque « Admin-0 capital alt » des villes qui ne sont pas (ou plus) capitales : capitales historiques
(Kyoto, Lagos, Rangoun, Abidjan), sièges du gouvernement ou capitales économiques (La Haye, Putrajaya, Cotonou,
Dar es Salam), villes revendiquées (Laâyoune, Tel Aviv). Il ne marque pas non plus les chefs-lieux des territoires
(Nuuk, San Juan, Papeete…). Pour les pays ci-dessous, la liste fait foi : ses villes sont capitales, les autres villes
du pays ne le sont pas. Les autres pays gardent le marquage de Natural Earth et de GeoNames. Seul le drapeau
« capitale » change : le rang d'affichage des villes reste celui de la source.

build_assets.py applique ces corrections à chaque reconstruction. Pour les appliquer aux fichiers existants sans rien
télécharger, après avoir modifié la liste :

    python3 tools/capitales.py [dossier_du_site]        (défaut : le dépôt)
"""
import json, os, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FICHIERS = ("places.json", "places-small.json", "places-tiny.json", "places-hamlets.json")

# Code du pays (celui de data/pays.json) -> noms français des capitales, tels qu'ils figurent dans les données.
CAPITALES = {
    "JPN": ["Tokyo"], "NGA": ["Abuja"], "CHL": ["Santiago"], "PHL": ["Manille"], "MMR": ["Naypyidaw"], "MAR": ["Rabat"],
    "TZA": ["Dodoma"], "ISR": ["Jérusalem"], "KAZ": ["Astana"], "NLD": ["Amsterdam"], "CIV": ["Yamoussoukro"],
    "MYS": ["Kuala Lumpur"], "BEN": ["Porto-Novo"], "KIR": ["Tarawa-Sud"],
    # plusieurs capitales, chacune avec son rôle
    "ZAF": ["Pretoria", "Le Cap", "Bloemfontein"],          # exécutif, Parlement, justice
    "BOL": ["Sucre", "La Paz"],                              # capitale constitutionnelle, siège du gouvernement
    "LKA": ["Sri Jayawardenapura", "Colombo"],               # Parlement, exécutif
    "SWZ": ["Mbabane", "Lobamba"],                           # administrative, royale et législative
    "GNQ": ["Malabo", "Ciudad de la Paz"],                   # capitale, nouvelle capitale en construction
    "ESH": [],                                               # territoire au statut contesté
    # territoires : leur chef-lieu
    "GRL": ["Nuuk"], "FRO": ["Tórshavn"], "ALA": ["Mariehamn"], "PRI": ["San Juan"], "GUM": ["Hagåtña"],
    "ASM": ["Pago Pago"], "MNP": ["Capitol Hill"], "FLK": ["Port Stanley"], "CYM": ["George Town"], "BMU": ["Hamilton"],
    "TCA": ["Cockburn Town"], "IMN": ["Douglas"], "NIU": ["Alofi"], "COK": ["Avarua"], "ABW": ["Oranjestad"],
    "CUW": ["Willemstad"], "PYF": ["Papeete"], "NCL": ["Nouméa"],
}

# Villes renommées depuis les sources : (nom français, nom anglais) -> (nom français, nom anglais).
RENOMMEES = {("Noursoultan", "Nur-Sultan"): ("Astana", "Astana")}       # de nouveau Astana depuis septembre 2022


def plier(s):
    s = unicodedata.normalize("NFD", s.lower())
    return " ".join("".join(ch for ch in s if not unicodedata.combining(ch)).replace("-", " ").split())


def corriger(codes, villes):
    """Applique RENOMMEES puis CAPITALES à des villes au format de data/places*.json, modifiées sur place.

    codes[i] est le code du pays de rang i. Renvoie la liste des changements (texte), et celle des capitales
    introuvables parmi les pays présents dans codes."""
    changes, absentes = [], []
    for v in villes:
        nouveau = RENOMMEES.get((v[0], v[1] or v[0]))
        if nouveau:
            changes.append("%s -> %s" % (v[0], nouveau[0]))
            v[0], v[1] = nouveau[0], "" if nouveau[1] == nouveau[0] else nouveau[1]
    rangs = {}
    for i, code in enumerate(codes):
        if code in CAPITALES:
            rangs.setdefault(code, set()).add(i)
    for code, noms in CAPITALES.items():
        if code not in rangs:
            continue
        du_pays = [v for v in villes if v[2] in rangs[code]]
        voulues = set()
        for nom in noms:
            cle = plier(nom)
            trouvees = [v for v in du_pays if cle in (plier(v[0]), plier(v[1] or v[0]))]
            if trouvees:
                voulues.add(id(max(trouvees, key=lambda v: v[5])))     # la plus peuplée des homonymes
            else:
                absentes.append("%s (%s)" % (nom, code))
        for v in du_pays:
            cap = 1 if id(v) in voulues else 0
            if v[7] != cap:
                changes.append("%s (%s) : %s" % (v[0], code, "capitale" if cap else "n'est plus capitale"))
                v[7] = cap
    return changes, absentes


def ordonner(villes):
    """L'ordre des fichiers : par rang, les capitales d'abord, puis par population."""
    villes.sort(key=lambda c: (c[6], -c[7], -c[5]))


def main():
    site = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT
    data = os.path.join(site, "data")
    with open(os.path.join(data, "pays.json"), encoding="utf-8") as f:
        codes = [r[0] for r in json.load(f)]
    contenus = {}
    for nom in FICHIERS:
        with open(os.path.join(data, nom), encoding="utf-8") as f:
            contenus[nom] = json.load(f)
    toutes = [v for d in contenus.values() for v in d["cities"]]
    changes, absentes = corriger(codes, toutes)
    for nom, d in contenus.items():
        ordonner(d["cities"])
        with open(os.path.join(data, nom), "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    for c in changes:
        print(" ", c)
    print("%d changement(s)" % len(changes))
    if absentes:
        sys.exit("capitales introuvables : " + ", ".join(absentes))


if __name__ == "__main__":
    main()
