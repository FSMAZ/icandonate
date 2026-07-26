"""Parse gov-colleges-raw.txt -> prisma/data/gov-colleges.json (area-mapped)."""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "prisma/data/gov-colleges-raw.txt"
AREAS_PATH = ROOT / "prisma/data/karachi-areas.json"
OUT = ROOT / "prisma/data/gov-colleges.json"

# (pattern, areaName) — most specific first
RULES = [
    (r"NORTH\s*NAZIMABAD|N\.?\s*NAZIABAD|BLOCK[\-\s]*[A-Z]\s*,?\s*NORTH", "North Nazimabad"),
    (r"NAZIMABAD\s*(NO\.?\s*)?3\b", "Nazimabad No. 3"),
    (r"NAZIMABAD\s*(NO\.?\s*)?1\b", "Nazimabad No. 1"),
    (r"\bNAZIMABAD\b|\bNAZIMZBAD\b", "Nazimabad"),
    (r"BUFFER\s*ZONE|BUFFERZONE", "Buffer Zone"),
    (r"NEW\s*KARACHI|NORTH\s*KARACHI", "New Karachi"),
    (r"FEDERAL\s*B|F\.?\s*B\.?\s*AREA|KARIMABAD|AZIZABAD|HUSSAINABAD", "Federal B Area"),
    (r"LIAQUATABAD", "Liaquatabad"),
    (r"\bSURJANI\b", "Surjani Town"),
    (r"BALDIA|SAEEDABAD", "Baldia Town"),
    (r"\bSITE\b|METROVILL|METROVILLE|QASBA\s*COLONY|BANARAS|BACHA\s*KHAN", "SITE Area"),
    (r"MANGHOPIR|PAK\s*COLONY|ASIFABAD", "Manghopir"),
    (r"KEAMARI|KEMARI|JUNGLE\s*SHAH|HAWKS?\s*BAY|SHAMS\s*PEER|YOUNUSABAD|MAURI", "Keamari"),
    (r"\bLYARI\b|\bLIYARI\b|KHADDA|BAGHDADI|MOOSA\s*L", "Lyari"),
    (r"CLIFTON|ZAMZAMA|GIZRI", "Clifton"),
    (r"KHARADAR|LIGHT\s*HOUSE", "Kharadar"),
    (r"SADDAR|PREEDY|NISHTER|NI?SHTER\s*ROAD|JACOB\s*LINE|LINES\s*AREA|LINSE\s*AREA", "Lines Area"),
    (r"GARDEN|ZOOLOGICAL", "Garden East"),
    (r"PECHS|KASHMIR\s*ROAD|MEHMOODABAD|CHAN[AE]SAR|GREEN\s*BELT|MANZOOR\s*COLONY|AZAM\s*BASTI", "PECHS"),
    (r"PIB\s*COLONY|P\.?I\.?B\.?", "PIB Colony"),
    (r"JAMSHED|JIGAR\s*MURAD|MUSLIMABAD|HIJRAT\s*COLONY|LASBELLA|BENGALI", "Jamshed Quarters"),
    (r"GULISTAN[\-\s]*E[\-\s]*JAUHAR|GULISTEN|GULILTAN|SAFOORA", "Gulistan-e-Jauhar"),
    (r"GULZAR[\-\s]*E[\-\s]*HIJRI|SCHEME\s*33|SACHAL|SCHAL\s*GOTH", "Gulzar-e-Hijri"),
    (r"GULSHAN[\-\s]*E[\-\s]*IQBAL|UNIVERSITY\s*ROAD|SHAIKH\s*ZAID|SAFARI|GULSHAN\s*E\s*IQBAL", "Gulshan-e-Iqbal"),
    (r"GULSHAN[\-\s]*E[\-\s]*HADEED", "Gulshan-e-Hadeed"),
    (r"GULSHAN[\-\s]*E[\-\s]*MAYMAR|GULSHAN[\-\s]*E[\-\s]*MEMAR", "Surjani Town"),
    (r"SHAH\s*FAISAL", "Shah Faisal Colony"),
    (r"STADIUM\s*ROAD|KARS?AZ", "Karsaz"),
    (r"IBRAHIM\s*HYD|KORANGI\s*KREEK|KORANGI\s*CREEK", "Ibrahim Hyderi"),
    (r"KORANGI\s*(NO\.?\s*)?2\.?5|KORANGI\s*2\s*1/2|KORANGI\-2", "Korangi 2.5"),
    (r"KORANGI\s*(NO\.?\s*)?6\b|LANDHI\s*KORANGI\s*NO\.?\s*6", "Korangi"),
    (r"KORANGI\s*(NO\.?\s*)?5\b|K\s*AREA.*KORANGI|SHARAFI\s*GOTH", "Korangi No. 5"),
    (r"KORANGI\s*(NO\.?\s*)?4\b", "Korangi No. 4"),
    (r"KORANGI\s*(NO\.?\s*)?3\b", "Korangi No. 3"),
    (r"\bKORANGI\b", "Korangi"),
    (r"\bORANGI\b", "Orangi Town"),
    (r"\bLANDHI\b", "Landhi"),
    (r"BIN\s*QASIM|RAZZAKABAD|QUIDABAD|HAJI\s*NATHO|WALI\s*MUHAMMAD", "Bin Qasim"),
    (r"MODEL\s*COL", "Model Colony"),
    (r"MALIR\s*CANTT", "Malir Cantt"),
    (r"SAUDABAD|KHOKHRAPAR|KALA\s*BOARD|SABIR\s*COLONY|MURAD\s*MEMON|\bMALIR\b", "Malir"),
    (r"GADAP|KONKAR|KATHORE|DARSANO|BHIRO|SOHRAB", "Gadap"),
    (r"SHAHEED[\-\s]*E[\-\s]*MILLAT|BUSINESS\s*RECORDER|POLO\s*GROUND|ZIAUDDIN", "Saddar"),
    (r"SINDHI\s*MUSLIM|MOOSA\s*COLONY|CITY\s*COLLEGE", "PECHS"),
    (r"ADAMJEE|D\.?J\.?\s*SINDH|BURNS\s*GARDEN|SHAHRAH[\-\s]*E[\-\s]*LIAQUAT|MADRAS", "Saddar"),
]


def clean_name(name: str) -> str:
    n = re.sub(r"\s+", " ", (name or "").strip(" .-,"))
    n = n.replace("Grils", "Girls").replace("Gilrs", "Girls")
    n = re.sub(r"\bColleg\b", "College", n, flags=re.I)
    n = n.replace("Comperehensive", "Comprehensive")
    n = n.replace("Ubiversity", "University").replace("Scetor", "Sector")
    n = n.replace("Sectir", "Sector").replace("Secotor", "Sector")
    n = re.sub(r"\bGovt\.+", "Govt.", n, flags=re.I)
    n = re.sub(r"\s+", " ", n).strip(" .")
    return n[:120]


def map_area(name: str, address: str, area_by_name: dict) -> tuple[str, str, str]:
    text = f"{name} {address}".upper()
    for pat, area_name in RULES:
        if re.search(pat, text, re.I):
            meta = area_by_name.get(area_name.lower())
            if meta:
                return meta["name"], meta["district"], meta["town"]
            # create lightweight locality
            # infer district/town from known buckets
            dist, town = "Central", area_name
            if any(k in area_name.lower() for k in ("korangi", "landhi", "shah faisal", "ibrahim")):
                dist, town = "Korangi", "Korangi" if "korangi" in area_name.lower() else area_name
            elif any(k in area_name.lower() for k in ("malir", "model", "bin qasim", "gadap", "hadeed")):
                dist, town = "Malir", area_name
            elif any(k in area_name.lower() for k in ("orangi", "baldia", "site", "surjani", "manghopir")):
                dist, town = "West", area_name
            elif any(k in area_name.lower() for k in ("lyari", "clifton", "saddar", "garden", "kharadar", "lines", "keamari")):
                dist, town = "South" if "keamari" not in area_name.lower() else "Keamari", area_name
            elif any(k in area_name.lower() for k in ("gulshan", "jauhar", "pechs", "pib", "jamshed", "karsaz")):
                dist, town = "East", area_name
            row = {"name": area_name, "district": dist, "town": town, "type": "Locality"}
            area_by_name[area_name.lower()] = row
            return area_name, dist, town
    # fallback
    meta = area_by_name.get("saddar") or {"name": "Saddar", "district": "South", "town": "Saddar"}
    if "saddar" not in area_by_name:
        area_by_name["saddar"] = meta
    return meta["name"], meta["district"], meta["town"]


def parse_raw(text: str) -> list[dict]:
    # Split on numbered entries
    parts = re.split(r"\n\s*(\d+)\.\s+", "\n" + text)
    # parts: ['', '1', 'name\naddr', '2', ...]
    rows = []
    i = 1
    while i + 1 < len(parts):
        num = parts[i].strip()
        body = parts[i + 1].strip()
        i += 2
        lines = [ln.strip() for ln in body.splitlines() if ln.strip()]
        if not lines:
            continue
        name = clean_name(lines[0].rstrip(","))
        address = " ".join(lines[1:]) if len(lines) > 1 else ""
        address = re.sub(r"\s+", " ", address).strip()[:220]
        rows.append({"n": int(num), "name": name, "address": address})
    return rows


def main() -> None:
    areas = json.loads(AREAS_PATH.read_text(encoding="utf-8"))
    area_by_name = {a["name"].lower(): a for a in areas}
    # Ensure a few college-friendly localities exist
    extras = [
        {"name": "Gadap", "district": "Malir", "town": "Gadap", "type": "Town"},
        {"name": "Karimabad", "district": "Central", "town": "Gulberg", "type": "Locality"},
        {"name": "Karsaz", "district": "East", "town": "Karsaz", "type": "Locality"},
        {"name": "Ibrahim Hyderi", "district": "Korangi", "town": "Landhi", "type": "Locality"},
    ]
    for e in extras:
        if e["name"].lower() not in area_by_name:
            areas.append(e)
            area_by_name[e["name"].lower()] = e

    raw = RAW.read_text(encoding="utf-8")
    parsed = parse_raw(raw)
    colleges = []
    seen_names: set[str] = set()

    for row in parsed:
        area_name, district, town = map_area(row["name"], row["address"], area_by_name)
        # ensure area exists in areas list
        if area_name.lower() not in {a["name"].lower() for a in areas}:
            areas.append(area_by_name[area_name.lower()])

        key = re.sub(r"[^a-z0-9]+", "", row["name"].lower())
        if key in seen_names:
            # keep morning/evening distinct if name differs already; skip true dups
            continue
        seen_names.add(key)

        code = f"GCOL-{row['n']:03d}"
        colleges.append(
            {
                "externalCode": code,
                "name": row["name"],
                "type": "COLLEGE",
                "ownership": "GOVERNMENT",
                "board": "Sindh Board",
                "address": row["address"],
                "areaName": area_name,
                "district": district,
                "town": town,
            }
        )

    AREAS_PATH.write_text(json.dumps(areas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUT.write_text(json.dumps(colleges, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    by_area = collections.Counter(c["areaName"] for c in colleges)
    print(f"colleges {len(colleges)} (parsed {len(parsed)})")
    print("by area:")
    for a, n in by_area.most_common():
        print(f"  {n:3d}  {a}")


if __name__ == "__main__":
    main()
