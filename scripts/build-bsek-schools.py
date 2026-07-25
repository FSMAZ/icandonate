"""Parse BSEK TSV dump -> prisma/data/bsek-schools.json (+ missing localities)."""
from __future__ import annotations

import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "prisma/data/bsek-korangi-raw.txt"
AREAS_PATH = ROOT / "prisma/data/karachi-areas.json"
OUT = ROOT / "prisma/data/bsek-schools.json"

NEW_AREAS = [
    {"name": "Qayyumabad", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Bhittai Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Mehran Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Allahwala Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Chakra Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Darus Salam Society", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Lucknow Society", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Gulshan-e-Hali", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Bagh-e-Korangi", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Christian Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Labour Square", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Gulshan-e-Millat", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Kashmir Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Noorani Basti", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Rahimabad", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Zia Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Gulzar Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Hazrat Bilal Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Usman Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Pak Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Mansehra Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
]


def clean_name(title: str, code: str) -> str:
    t = title or ""
    t = re.sub(r"^\s*[BG]\d{5}\s+", "", t, flags=re.I)
    if code:
        t = re.sub(r"^\s*" + re.escape(code) + r"\s+", "", t, flags=re.I)
    t = re.sub(r"\s+", " ", t).strip(" -")
    return (t or code or "Unknown School")[:120]


def map_area(address: str, area_col: str, area_by_name: dict) -> str:
    text = f"{address} {area_col}".upper()
    text = (
        text.replace("KORANGI NO.", "KORANGI NO ")
        .replace("KORANGI#", "KORANGI NO ")
        .replace("KORANGI-", "KORANGI NO ")
        .replace("KORANGI'", "KORANGI ")
    )
    rules = [
        (r"\bLANDHI\b", "Landhi"),
        (r"IBRAHIM\s*HYD", "Ibrahim Hyderi"),
        (r"QAY{1,2}UMABAD|QAIYUMABAD", "Qayyumabad"),
        (r"BHITTA?I\s*COLONY|BHITTA?IABAD", "Bhittai Colony"),
        (r"MEHRAN\s*TOWN", "Mehran Town"),
        (r"ALLAH\s*WALA|ALLAHWALA", "Allahwala Town"),
        (r"CHAKRA", "Chakra Colony"),
        (r"DARUS?\s*SALAM", "Darus Salam Society"),
        (r"LUCKNOW", "Lucknow Society"),
        (r"GULSHAN[\-\s]*E[\-\s]*HALI|GULISTAN[\-\s]*E[\-\s]*HALI", "Gulshan-e-Hali"),
        (r"BAGH[\-\s]*E[\-\s]*KORANGI", "Bagh-e-Korangi"),
        (r"CHRISTIAN\s*TOWN|CHIRISTIAN", "Christian Town"),
        (r"LABOU?R\s*SQUARE", "Labour Square"),
        (r"GULSHAN[\-\s]*E[\-\s]*MILL?AT", "Gulshan-e-Millat"),
        (r"KASHMIR\s*COLONY", "Kashmir Colony"),
        (r"NOORANI\s*BASTI", "Noorani Basti"),
        (r"RAHIMABAD", "Rahimabad"),
        (r"ZIA\s*COLONY", "Zia Colony"),
        (r"GULZAR\s*COLONY", "Gulzar Colony"),
        (r"HAZRAT\s*BILAL|BILAL\s*COLONY", "Hazrat Bilal Colony"),
        (r"USMAN\s*TOWN", "Usman Town"),
        (r"PAK\s*TOWN", "Pak Town"),
        (r"MANSEHRA", "Mansehra Colony"),
        (r"AWAMI\s*COLONY", "Awami Colony"),
        (r"NASIR\s*COLONY|NISAR\s*COLONY", "Nasir Colony"),
        (r"AKHTER?\s*COLONY", "Akhtar Colony"),
        (r"ZAMAN\s*TOWN", "Zaman Town"),
        (r"KORANGI\s*CREEK|\bD\.?H\.?A\b|DEFENCE\s+SOCIETY|DEFENCE\s+HOUSING", "Korangi Creek"),
        (r"KORANGI\s*CROSS", "Korangi Crossing"),
        (r"KORANGI\s*INDUSTRIAL|\bK\.?I\.?A\b", "Korangi Industrial Area"),
        (
            r"KORANGI\s*(NO\s*)?2\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*2\.5|KORANGI\s*2\s*1/2|KORANGI\s*21/2|KORANGI\s*2\s*12",
            "Korangi 2.5",
        ),
        (
            r"KORANGI\s*(NO\s*)?5\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*5\.5|KORANGI\s*5\s*1/2|KORANGI\s*51/2",
            "Korangi 5.5",
        ),
        (r"KORANGI\s*(NO\s*)?3\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*3\.5|KORANGI\s*3\s*1/2", "Korangi No. 3"),
        (r"KORANGI\s*(NO\s*)?1\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*1\.5|KORANGI\s*1\s*1/2", "Korangi No. 1"),
        (r"KORANGI\s*(NO\s*)?5\b", "Korangi No. 5"),
        (r"KORANGI\s*(NO\s*)?4\b", "Korangi No. 4"),
        (r"KORANGI\s*(NO\s*)?6\b", "Korangi"),
        (r"KORANGI\s*(NO\s*)?3\b", "Korangi No. 3"),
        (r"KORANGI\s*(NO\s*)?2\b", "Korangi No. 2"),
        (r"KORANGI\s*(NO\s*)?1\b", "Korangi No. 1"),
        (r"\bKORANGI\b", "Korangi"),
    ]
    for pat, name in rules:
        if re.search(pat, text, re.I):
            if name.lower() in area_by_name:
                return area_by_name[name.lower()]["name"]
            return "Korangi"
    fallback = (area_col or "Korangi").strip()
    if fallback.lower() in area_by_name:
        return area_by_name[fallback.lower()]["name"]
    return "Korangi"


def main() -> None:
    areas = json.loads(AREAS_PATH.read_text(encoding="utf-8"))
    area_by_name = {a["name"].lower(): a for a in areas}
    added = 0
    for a in NEW_AREAS:
        key = a["name"].lower()
        if key not in area_by_name:
            areas.append(a)
            area_by_name[key] = a
            added += 1
    AREAS_PATH.write_text(
        json.dumps(areas, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"areas added {added}; total {len(areas)}")

    raw = RAW.read_text(encoding="utf-8")
    raw = raw[raw.find("InstituteID") :]
    header = None
    rows = []
    for ln in raw.splitlines():
        if not ln.strip():
            continue
        parts = ln.split("\t")
        if parts[0].strip() == "InstituteID":
            header = [p.strip() for p in parts]
            continue
        if not header or not parts[0].strip().isdigit():
            continue
        while len(parts) < len(header):
            parts.append("")
        d = {header[i]: parts[i].strip() for i in range(len(header))}
        if d.get("IsDeleted", "0") in ("1", "true", "True"):
            continue
        if not d.get("InstituteCode") and not d.get("InstituteTitle"):
            continue
        rows.append(d)

    schools = []
    seen: set[str] = set()
    for d in rows:
        code = (d.get("InstituteCode") or "").upper()
        if not code or code in seen:
            continue
        seen.add(code)
        title = d.get("InstituteTitle") or ""
        name = clean_name(title, code)
        address = d.get("Address") or ""
        area_name = map_area(address, d.get("Area") or "Korangi", area_by_name)
        meta = area_by_name[area_name.lower()]
        gender = (
            "Boys"
            if d.get("InstituteTypeID") == "1" or code.startswith("B")
            else "Girls"
            if d.get("InstituteTypeID") == "2" or code.startswith("G")
            else ""
        )
        # Keep B/G campuses distinct in label when both exist
        display = name
        if gender and not re.search(rf"\b{gender}\b", name, re.I):
            if gender == "Boys" and not re.search(r"\bGIRLS?\b", name, re.I):
                display = f"{name} (Boys)"
            elif gender == "Girls" and not re.search(r"\bBOYS?\b", name, re.I):
                display = f"{name} (Girls)"

        schools.append(
            {
                "externalCode": code,
                "name": display[:120],
                "type": "SCHOOL",
                "board": "Sindh Board",
                "gender": gender,
                "address": address[:200],
                "areaName": meta["name"],
                "district": meta["district"],
                "town": meta["town"],
            }
        )

    OUT.write_text(json.dumps(schools, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    by_area = collections.Counter(s["areaName"] for s in schools)
    print(f"schools {len(schools)}")
    print("by area:")
    for a, c in by_area.most_common():
        print(f"  {c:4d}  {a}")


if __name__ == "__main__":
    main()
