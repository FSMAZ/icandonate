"""Parse private-colleges-raw.txt -> prisma/data/private-colleges.json."""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "prisma/data/private-colleges-raw.txt"
AREAS_PATH = ROOT / "prisma/data/karachi-areas.json"
OUT = ROOT / "prisma/data/private-colleges.json"

# (pattern, areaName) — most specific first
RULES = [
    (r"NORTH\s*NAZIMABAD|NORHT\s*NAZIMABAD|NAZIMABD", "North Nazimabad"),
    (r"NAZIMABAD\s*(NO\.?\s*)?(IV|4|5)\b", "Nazimabad"),
    (r"\bNAZIMABAD\b", "Nazimabad"),
    (r"NEW\s*KARACHI|NORTH\s*KARACHI", "New Karachi"),
    (r"FEDERAL\s*B|F\.?\s*B\.?\s*AREA|KARIMABAD|HUSSAINABAD|ALIYAABAD", "Federal B Area"),
    (r"\bSURJANI\b|GULSHAN\s*E\s*BILAL|TAISER\s*TOWN", "Surjani Town"),
    (r"BALDIA|SAEEDABAD|SAEEABAD|HUB\s*RIVER|HAROON\s*BAHRIA|NAVAL\s*COLONY", "Baldia Town"),
    (r"\bSITE\b|BINORIA", "SITE Area"),
    (r"KEAMARI|KEMARI|MARIPUR|MASROOR|YOUNUSABAD|GULBAI", "Keamari"),
    (r"\bLYARI\b|AGRA\s*TAJ", "Lyari"),
    (r"CLIFTON|KEHKASHAN|SHIRIN\s*JINNAH|PUNJAB\s*COLONY|GIZRI", "Clifton"),
    (r"\bDHA\b|D\.?H\.?A\.?|DEFENCE\s*HOUSING|KHAYABAN[\-\s]*E[\-\s]*(RAHAT|GHALIB|BUKHARI)|PHASE[\-\s]*V?I\b", "Clifton"),
    (r"KHARADAR|MITHADAR", "Kharadar"),
    (r"SADDAR|DAUD\s*POTA|ASKARI[\-\s]*III|DEPOT\s*LINES|FATIMA\s*JINNAH\s*ROAD|KARACHI\s*CANTT", "Saddar"),
    (r"GARDEN|BANURI|BUSINESS\s*RECORDER", "Garden East"),
    (r"PECHS|P\.?E\.?C\.?H\.?S\.?|KASHMIR\s*ROAD|TIPU\s*SULTAN|JHEEL\s*PARK|BAHADURABAD|AZAM\s*TOWN|QAYYUMABAD", "PECHS"),
    (r"SINDHI\s*MUSLIM|SMCHS", "PECHS"),
    (r"JAMSHED|JAMS?HED\s*ROAD|AMIL\s*COLONY|BRITTO|NUMAISH", "Jamshed Quarters"),
    (r"GULISTAN[\-\s]*E[\-\s]*JAUHAR|GULISTAN\s*E\s*J[AO]UHAR|GULIS[IT]AN|JOUHAR|SCHEME\s*NO\.?\s*36", "Gulistan-e-Jauhar"),
    (r"GULZAR|SCHEME\s*33|AHS[AO]NABAD|SUPARCO", "Gulzar-e-Hijri"),
    (r"GULSHAN[\-\s]*E[\-\s]*IQBAL|GULSAHN|UNIVERSITY\s*ROAD|NIPA|ABUL\s*HASAN|RASHID\s*MINHAS|\bCOD\b", "Gulshan-e-Iqbal"),
    (r"GULSHAN[\-\s]*E[\-\s]*HADEED|STEEL\s*TOWN", "Gulshan-e-Hadeed"),
    (r"GULSHAN[\-\s]*E[\-\s]*MAYMAR|GULSHAN\s*E\s*MAYMAR|BAHRIA\s*TOWN", "Surjani Town"),
    (r"SHAH\s*FAISAL|FAISAL\s*CANTT|DRIGH\s*ROAD|BASE\s*FAISAL|PAF\s*BASE\s*FAISAL", "Shah Faisal Colony"),
    (r"STADIUM\s*ROAD|KARS?AZ|DALMIA", "Karsaz"),
    (r"KORANGI\s*CREEK|KORANGI\s*CREEK", "Ibrahim Hyderi"),
    (r"KORANGI\s*(NO\.?\s*)?2\.?\s*1/2|KORANGI\s*NUMBER\s*2|KORANGI\s*2[\-\s]*1/2", "Korangi 2.5"),
    (r"KORANGI\s*CROSSING|KORANGI\s*INDUSTRIAL|KORANGI\s*TOWNSHIP|KORANGI\s*NO\.?\s*1|CHAKRA\s*GOTH|BHITAI\s*COLONY", "Korangi"),
    (r"\bKORANGI\b", "Korangi"),
    (r"\bORANGI\b|YAQOOBABAD", "Orangi Town"),
    (r"\bLANDHI\b|QUAIDABAD", "Landhi"),
    (r"BIN\s*QASIM|STEEL\s*TOWN", "Bin Qasim"),
    (r"MODEL\s*COL", "Model Colony"),
    (r"MALIR\s*CANTT", "Malir Cantt"),
    (r"MALIR\s*HALT|KALA\s*BOARD|MURAD\s*MEMON|JAFFER\s*TAYYER|SHAMSI|\bMALIR\b", "Malir"),
    (r"AIRPORT|ASF\s|PIA\s*TOWN|JINNAH\s*INTERNATIONAL", "Airport"),
    (r"GADAP|DARSANO|CONKAR|AHSANABAD", "Gadap"),
    (r"M\.?T\.?\s*KHAN|KAEC?HS|SHAHRAH[\-\s]*E[\-\s]*IRAQ|SHAHRAH[\-\s]*E[\-\s]*LIAQUAT", "Saddar"),
    (r"SHAHRAH[\-\s]*E[\-\s]*FAISAL", "PECHS"),
    (r"SUBZIMANDI|SUBZI\s*MANDI", "Federal B Area"),
]


def clean_name(name: str) -> str:
    n = re.sub(r"\s+", " ", (name or "").strip(" .-,"))
    n = n.replace("Inermediate", "Intermediate")
    n = n.replace("Intermdiate", "Intermediate")
    n = n.replace("Intermadiate", "Intermediate")
    n = n.replace("Intermeaiate", "Intermediate")
    n = n.replace("Intemediate", "Intermediate")
    n = n.replace("Seconday", "Secondary")
    n = n.replace("Secndary", "Secondary")
    n = n.replace("Syestem", "System")
    n = n.replace("Grammer", "Grammar")
    n = n.replace("Gardern", "Garden")
    n = n.replace("Garder", "Garden")
    n = n.replace("Rnagers", "Rangers")
    n = n.replace("Nazimabd", "Nazimabad")
    n = n.replace("Gulsahn", "Gulshan")
    n = n.replace("Gulisatan", "Gulistan")
    n = n.replace("Gulsitan", "Gulistan")
    n = n.replace("Bharia", "Bahria")
    n = n.replace("Examplar", "Exemplar")
    n = re.sub(r"\bColleg\b", "College", n, flags=re.I)
    n = re.sub(r"\s+", " ", n).strip(" .")
    return n[:140]


def map_area(name: str, address: str, area_by_name: dict) -> tuple[str, str, str]:
    text = f"{name} {address}".upper()
    for pat, area_name in RULES:
        if re.search(pat, text, re.I):
            meta = area_by_name.get(area_name.lower())
            if meta:
                town = meta["town"]
                if (town or "").strip().lower() == "karachi":
                    town = area_name
                return meta["name"], meta["district"], town
            dist, town = "Central", area_name
            low = area_name.lower()
            if any(k in low for k in ("korangi", "landhi", "shah faisal", "ibrahim", "airport")):
                dist, town = "Korangi", area_name
            elif any(k in low for k in ("malir", "model", "bin qasim", "gadap", "hadeed")):
                dist, town = "Malir", area_name
            elif any(k in low for k in ("orangi", "baldia", "site", "surjani", "manghopir")):
                dist, town = "West", area_name
            elif any(k in low for k in ("lyari", "clifton", "saddar", "garden", "kharadar", "keamari")):
                dist = "Keamari" if "keamari" in low else "South"
                town = area_name
            elif any(k in low for k in ("gulshan", "jauhar", "pechs", "jamshed", "karsaz", "gulzar")):
                dist, town = "East", area_name
            row = {"name": area_name, "district": dist, "town": town, "type": "Locality"}
            area_by_name[area_name.lower()] = row
            return area_name, dist, town
    meta = area_by_name.get("saddar") or {"name": "Saddar", "district": "South", "town": "Saddar"}
    if "saddar" not in area_by_name:
        area_by_name["saddar"] = meta
    return meta["name"], meta["district"], meta["town"]


def parse_raw(text: str) -> list[dict]:
    parts = re.split(r"\n\s*(\d+)\.\s+", "\n" + text)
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
    # Fix city mistakenly used as town
    for a in areas:
        if (a.get("town") or "").strip().lower() == "karachi":
            if a["name"].lower() in {"karachi", "aslam road ranchiore line"}:
                a["town"] = "Saddar"
                if a["name"].lower() == "karachi":
                    a["isActive"] = False
            elif "hussainabad" in a["name"].lower():
                a["town"] = "Federal B Area"
            else:
                a["town"] = a.get("district") or "Saddar"

    area_by_name = {a["name"].lower(): a for a in areas}
    extras = [
        {"name": "Airport", "district": "Malir", "town": "Airport", "type": "Locality"},
        {"name": "Gadap", "district": "Malir", "town": "Gadap", "type": "Town"},
        {"name": "Karsaz", "district": "East", "town": "Karsaz", "type": "Locality"},
        {"name": "Ibrahim Hyderi", "district": "Korangi", "town": "Landhi", "type": "Locality"},
        {"name": "Gulshan-e-Hadeed", "district": "Malir", "town": "Bin Qasim", "type": "Locality"},
    ]
    for e in extras:
        if e["name"].lower() not in area_by_name:
            areas.append(e)
            area_by_name[e["name"].lower()] = e

    parsed = parse_raw(RAW.read_text(encoding="utf-8"))
    colleges = []
    seen_names: set[str] = set()
    skipped_dups = 0

    for row in parsed:
        area_name, district, town = map_area(row["name"], row["address"], area_by_name)
        if (town or "").strip().lower() == "karachi":
            town = area_name
        if area_name.lower() not in {a["name"].lower() for a in areas}:
            areas.append(area_by_name[area_name.lower()])

        key = re.sub(r"[^a-z0-9]+", "", row["name"].lower())
        if key in seen_names:
            skipped_dups += 1
            continue
        seen_names.add(key)

        colleges.append(
            {
                "externalCode": f"PCOL-{row['n']:03d}",
                "name": row["name"],
                "type": "COLLEGE",
                "ownership": "PRIVATE",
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
    print(f"colleges {len(colleges)} (parsed {len(parsed)}, skipped dups {skipped_dups})")
    print("by area:")
    for a, n in by_area.most_common():
        print(f"  {n:3d}  {a}")


if __name__ == "__main__":
    main()
