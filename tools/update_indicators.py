#!/usr/bin/env python3
"""Met à jour data/indicateurs.json, les indicateurs de la vue « Population » tirés d'Our World in Data.

    python3 tools/update_indicators.py [--out dossier]

`--out` désigne le dossier dont data/indicateurs.json est mis à jour (et dont data/pays.json donne les pays de la
carte) : par défaut le dépôt, sinon un site installé par tools/deploy.py.

Pour chaque indicateur, le script télécharge le fichier CSV du graphique (pays, code, année, valeur) et ses
métadonnées, garde les années à partir de 1950 et les pays de la carte (data/pays.json), et écrit le tout dans un seul
fichier. La page ne joint jamais Our World in Data : elle ne lit que cette copie. Après une mise à jour, vérifier les
licences affichées par le script (elles doivent rester ouvertes), puis mettre à jour le site installé (--out ou deploy.py).

Le fichier garde aussi la superficie des terres de chaque pays (« superficies », dernière année connue), dont la page
tire la densité de population : habitants de data/population.json divisés par cette superficie.

Ajouter un indicateur : une ligne dans INDICATEURS ici, et sa description (couleurs, seuils, textes) dans globe.js.
"""
import csv, io, json, os, sys, urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, "data", "indicateurs.json")
BASE = "https://ourworldindata.org/grapher/"
ARGS = "?v=1&csvType=full&useColumnShortNames=true"
DEBUT = 1950
FORMAT = 1
# clé dans la page : (graphique d'Our World in Data, nombre de décimales gardées)
INDICATEURS = {
    "fert": ("children-born-per-woman", 2),
    "life": ("life-expectancy", 1),
    "co2": ("co-emissions-per-capita", 2),
    "urban": ("share-of-population-urban", 1),
}
# Superficie des terres en km², sans les eaux intérieures (FAO, via la Banque mondiale) : seule la dernière valeur sert.
SUPERFICIE = "land-area-km"
# Codes propres à Our World in Data -> codes de la carte ; "*" est le monde.
CODES = {"OWID_WRL": "*", "OWID_KOS": "XKX"}
SUFFIXES = (" – with major processing by Our World in Data", " – with minor processing by Our World in Data",
            " – processed by Our World in Data")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (update_indicators.py)"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def licences(col):
    """Licences des sources d'origine, sans doublon ; liste vide si les métadonnées détaillées manquent."""
    try:
        full = json.loads(get(col["fullMetadata"]))
    except Exception:
        return []
    out = []
    for o in full.get("origins", []):
        lic = o.get("license") or {}
        item = {"producteur": o.get("producer") or "", "licence": lic.get("name") or "", "url": lic.get("url") or ""}
        if item not in out:
            out.append(item)
    return out


def telecharger(slug, carte):
    """Métadonnées du graphique et valeurs {code: {année: valeur}} des pays de la carte et du monde ("*")."""
    meta = json.loads(get(BASE + slug + ".metadata.json" + ARGS))
    if len(meta.get("columns", {})) != 1:
        sys.exit("%s : une seule colonne de valeurs attendue, %d reçues." % (slug, len(meta.get("columns", {}))))
    col = next(iter(meta["columns"].values()))
    rows = list(csv.DictReader(io.StringIO(get(BASE + slug + ".csv" + ARGS).decode("utf-8"))))
    champ = [k for k in rows[0] if k not in ("entity", "code", "year")]
    if len(champ) != 1:
        sys.exit("%s : colonnes inattendues %r." % (slug, list(rows[0])))
    series = {}
    for r in rows:
        code = CODES.get(r["code"], r["code"])
        if r[champ[0]] == "" or (code != "*" and code not in carte):
            continue
        series.setdefault(code, {})[int(r["year"])] = float(r[champ[0]])
    return meta, col, series


def entete(slug, meta, col):
    """Ce que le fichier dit de chaque série : titre, unité, source, dates de mise à jour, licences."""
    source = col.get("citationShort") or ""
    for suf in SUFFIXES:
        source = source.replace(suf, "")
    lic = licences(col)
    return {
        "graphique": BASE + slug, "titre": col.get("titleShort") or meta.get("chart", {}).get("title") or slug,
        "unite": col.get("unit") or "", "source": source, "maj": col.get("lastUpdated") or "",
        "prochaine_maj": col.get("nextUpdate") or "", "licences": lic,
    }


def afficher_licences(lic):
    for l in lic:
        print("         %s : %s" % (l["producteur"], l["licence"] or "licence non indiquée"))


def indicateur(slug, dec, carte):
    meta, col, brut = telecharger(slug, carte)
    series = {}
    for code, s in brut.items():
        for y, v in s.items():
            if y >= DEBUT:
                v = round(v, dec)
                series.setdefault(code, {})[y] = int(v) if v == int(v) else v
    if "*" not in series or len(series) < 150:
        sys.exit("%s : série du monde absente ou trop peu de pays (%d)." % (slug, len(series)))
    fin = max(max(s) for s in series.values())
    tab = {c: [s.get(y) for y in range(DEBUT, fin + 1)] for c, s in sorted(series.items())}
    out = entete(slug, meta, col)
    print("%s : %d-%d, %d pays, mise à jour du %s" % (slug, DEBUT, fin, len(tab) - 1, col.get("lastUpdated")))
    afficher_licences(out["licences"])
    out.update({"debut": DEBUT, "fin": fin, "monde": tab.pop("*"), "pays": tab})
    return out


def superficies(carte):
    """Dernière superficie connue de chaque pays, en km² : arrondie au km² au-delà de 100 km², au centième en deçà."""
    meta, col, brut = telecharger(SUPERFICIE, carte)
    dernier = {}
    for code, s in brut.items():
        ans = [y for y, v in s.items() if v > 0]
        if ans:
            dernier[code] = (max(ans), s[max(ans)])
    if "*" not in dernier or len(dernier) < 150:
        sys.exit("%s : monde absent ou trop peu de pays (%d)." % (SUPERFICIE, len(dernier)))

    def arrondi(v):
        v = round(v) if v >= 100 else round(v, 2)
        return int(v) if v == int(v) else v

    annee = max(y for y, _ in dernier.values())
    out = entete(SUPERFICIE, meta, col)
    out["unite"] = "km²"
    anciens = sorted("%s (%d)" % (c, y) for c, (y, _) in dernier.items() if y < annee)
    print("%s : %d pays, valeurs de %d%s, mise à jour du %s" % (SUPERFICIE, len(dernier) - 1, annee,
          " sauf " + ", ".join(anciens) if anciens else "", col.get("lastUpdated")))
    afficher_licences(out["licences"])
    out.update({"annee": annee, "monde": arrondi(dernier.pop("*")[1]),
                "pays": {c: arrondi(v) for c, (_, v) in sorted(dernier.items())}})
    return out


def main():
    args, root = sys.argv[1:], ROOT
    if args:
        if len(args) != 2 or args[0] != "--out":
            sys.exit("Usage : python3 tools/update_indicators.py [--out dossier]")
        root = os.path.abspath(args[1])
    dest = os.path.join(root, "data", "indicateurs.json")
    with open(os.path.join(root, "data", "pays.json"), encoding="utf-8") as f:
        carte = {r[0] for r in json.load(f)}
    out = {"format": FORMAT, "version": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
           "origine": "Our World in Data (https://ourworldindata.org), CC BY 4.0 ; chaque série reste sous la licence de ses sources",
           "indicateurs": {k: indicateur(slug, dec, carte) for k, (slug, dec) in INDICATEURS.items()},
           "superficies": superficies(carte)}
    raw = json.dumps(out, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    tmp = dest + ".part"
    with open(tmp, "wb") as f:
        f.write(raw)
    os.replace(tmp, dest)
    print("data/indicateurs.json : %d indicateurs et %d superficies, %d ko."
          % (len(out["indicateurs"]), len(out["superficies"]["pays"]), len(raw) // 1000))


if __name__ == "__main__":
    main()
