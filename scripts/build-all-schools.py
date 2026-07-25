"""Parse BSEK All Schools xlsx -> prisma/data/bsek-schools.json (+ missing localities)."""
from __future__ import annotations

import collections
import json
import re
import shutil
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
AREAS_PATH = ROOT / "prisma/data/karachi-areas.json"
OUT = ROOT / "prisma/data/bsek-schools.json"
XLSX = ROOT / "prisma/data/all-schools.xlsx"
XLSX_FALLBACKS = [
    Path(r"c:\Users\RB Computers B2\Downloads\All School  (1).xlsx"),
    Path(r"c:\Users\RB Computers B2\Downloads\All School.xlsx"),
]

# BSEK DistrictID -> (district, town, fallback area name)
DISTRICT_ID_MAP: dict[int, tuple[str, str, str]] = {
    1: ("Central", "New Karachi", "New Karachi"),
    2: ("Central", "New Karachi", "North Karachi"),
    3: ("Central", "North Nazimabad", "North Nazimabad"),
    4: ("Central", "North Nazimabad", "North Nazimabad"),
    5: ("Central", "North Nazimabad", "North Nazimabad"),
    6: ("Central", "Nazimabad", "Nazimabad"),
    7: ("Central", "Nazimabad", "Nazimabad"),
    8: ("Central", "Liaquatabad", "Liaquatabad"),
    9: ("Central", "Gulberg", "Federal B Area"),
    10: ("Central", "Gulberg", "Federal B Area"),
    11: ("East", "Jamshed", "PIB Colony"),
    12: ("East", "Gulshan", "Gulshan-e-Iqbal"),
    13: ("East", "Gulshan", "Gulshan-e-Iqbal"),
    14: ("East", "Jauhar", "Gulistan-e-Jauhar"),
    15: ("East", "Jamshed", "Jamshed Quarters"),
    16: ("East", "PECHS", "PECHS"),
    17: ("South", "Saddar", "Lines Area"),
    18: ("East", "Jamshed", "Manzoor Colony"),
    19: ("Korangi", "Shah Faisal", "Shah Faisal Colony"),
    20: ("Malir", "Malir", "Malir"),
    21: ("Malir", "Malir", "Malir"),
    22: ("Malir", "Model Colony", "Model Colony"),
    23: ("Malir", "Bin Qasim", "Bin Qasim"),
    24: ("Korangi", "Landhi", "Landhi"),
    25: ("Korangi", "Landhi", "Landhi"),
    26: ("Korangi", "Korangi", "Korangi"),
    27: ("Korangi", "Korangi", "Korangi"),
    28: ("South", "Clifton", "Clifton"),
    29: ("South", "Saddar", "Saddar"),
    30: ("South", "Lyari", "Lyari"),
    31: ("Keamari", "Keamari", "Keamari"),
    32: ("West", "Baldia", "Baldia Town"),
    33: ("West", "SITE", "SITE Area"),
    34: ("West", "Orangi", "Orangi Town"),
    35: ("West", "Orangi", "Orangi Town"),
    36: ("West", "Surjani", "Surjani Town"),
    38: ("Malir", "Malir", "Malir"),
}

BASE_AREAS = [
    {"name": "North Karachi", "district": "Central", "town": "New Karachi", "type": "Locality"},
    {"name": "Federal B Area", "district": "Central", "town": "Gulberg", "type": "Locality"},
    {"name": "F.B. Area", "district": "Central", "town": "Gulberg", "type": "Locality"},
    {"name": "PIB Colony", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "PECHS", "district": "East", "town": "PECHS", "type": "Locality"},
    {"name": "Jamshed Quarters", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "Bin Qasim", "district": "Malir", "town": "Bin Qasim", "type": "Town"},
    {"name": "Green Town", "district": "Malir", "town": "Malir", "type": "Locality"},
    {"name": "Saddar", "district": "South", "town": "Saddar", "type": "Town"},
    {"name": "Kharadar", "district": "South", "town": "Saddar", "type": "Locality"},
    {"name": "Mithadar", "district": "South", "town": "Saddar", "type": "Locality"},
    {"name": "Soldier Bazar", "district": "South", "town": "Saddar", "type": "Locality"},
    {"name": "Ranchore Line", "district": "South", "town": "Saddar", "type": "Locality"},
    {"name": "Garden West", "district": "South", "town": "Garden", "type": "Locality"},
    {"name": "Delhi Colony", "district": "South", "town": "Clifton", "type": "Locality"},
    {"name": "Mahmoodabad", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "Azam Basti", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "Drigh Road", "district": "East", "town": "Shahrah-e-Faisal", "type": "Locality"},
    {"name": "Malir Colony", "district": "Malir", "town": "Malir", "type": "Locality"},
    {"name": "Malir Ext. Colony", "district": "Malir", "town": "Malir", "type": "Locality"},
    {"name": "Sher Shah", "district": "Keamari", "town": "Keamari", "type": "Locality"},
    {"name": "Manghopir", "district": "West", "town": "Manghopir", "type": "Locality"},
    {"name": "Metroville", "district": "West", "town": "SITE", "type": "Locality"},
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
    {"name": "Awami Colony", "district": "Korangi", "town": "Landhi", "type": "Locality"},
    {"name": "Nasir Colony", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Akhtar Colony", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "Zaman Town", "district": "Korangi", "town": "Korangi", "type": "Locality"},
    {"name": "Azeem Pura", "district": "Korangi", "town": "Shah Faisal", "type": "Locality"},
    {"name": "Majeed Colony", "district": "Korangi", "town": "Landhi", "type": "Locality"},
    {"name": "Ittehad Town", "district": "Keamari", "town": "Keamari", "type": "Locality"},
    {"name": "Machhar Colony", "district": "Keamari", "town": "Keamari", "type": "Locality"},
    {"name": "Mauripur", "district": "Keamari", "town": "Mauripur", "type": "Locality"},
    {"name": "Gulbahar", "district": "Central", "town": "Liaquatabad", "type": "Locality"},
    {"name": "Golimar", "district": "West", "town": "SITE", "type": "Locality"},
    {"name": "Qasba Colony", "district": "West", "town": "Orangi", "type": "Locality"},
    {"name": "Muhammad Ali Society", "district": "East", "town": "Jamshed", "type": "Locality"},
    {"name": "Bahadurabad", "district": "East", "town": "Bahadurabad", "type": "Locality"},
]


def norm_key(s: str) -> str:
    s = (s or "").upper()
    s = s.replace("'", "").replace("`", "").replace(".", " ")
    s = s.replace("-", " ").replace("/", " ").replace("#", " ")
    s = re.sub(r"\s+", " ", s).strip()
    s = s.replace("GULISTAN E ", "GULISTAN-E-").replace("GULSHAN E ", "GULSHAN-E-")
    s = s.replace("BAGH E ", "BAGH-E-")
    return s


def title_area(name: str) -> str:
    name = re.sub(r"\s+", " ", (name or "").strip(" .-,"))
    name = re.sub(r"\.+$", "", name)
    if not name:
        return ""
    # Keep common acronyms
    parts = []
    for w in name.split(" "):
        up = w.upper()
        if up in {"F.B", "FB", "P.E.C.H.S", "PECHS", "P.I.B", "PIB", "DHA", "SITE", "KDA", "UC"}:
            parts.append(up.replace("F.B", "F.B.").replace("P.I.B", "P.I.B.").replace("P.E.C.H.S", "P.E.C.H.S."))
        elif re.fullmatch(r"NO\.?\d+", up):
            parts.append(up.replace("NO", "No."))
        else:
            parts.append(w.capitalize() if not w.isupper() or len(w) > 3 else w.title())
    out = " ".join(parts)
    out = (
        out.replace("Gulshan-E-", "Gulshan-e-")
        .replace("Gulistan-E-", "Gulistan-e-")
        .replace("Bagh-E-", "Bagh-e-")
        .replace("No. ", "No. ")
    )
    return out[:80]


def clean_name(title: str, code: str, col1: str = "", col2: str = "") -> str:
    for cand in (col2, col1, title):
        t = (cand or "").strip()
        if not t:
            continue
        t = re.sub(r"^\s*[BG]\d{5}\s+", "", t, flags=re.I)
        if code:
            t = re.sub(r"^\s*" + re.escape(str(code)) + r"\s+", "", t, flags=re.I)
        t = re.sub(r"\s+", " ", t).strip(" -")
        if t:
            return t[:120]
    return (code or "Unknown School")[:120]


def build_rules() -> list[tuple[str, str]]:
    """Ordered (pattern, canonical area name) — most specific first."""
    return [
        # Korangi numbered
        (r"KORANGI\s*(NO\s*)?2\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*2\.5|KORANGI\s*2\s*1/2|KORANGI\s*21/2|KORANGI\s*2\s*12|KORANGI\s*2\-1/2", "Korangi 2.5"),
        (r"KORANGI\s*(NO\s*)?5\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*5\.5|KORANGI\s*5\s*1/2|KORANGI\s*51/2|KORANGI\s*5\-1/2", "Korangi 5.5"),
        (r"KORANGI\s*(NO\s*)?3\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*3\.5", "Korangi No. 3"),
        (r"KORANGI\s*(NO\s*)?1\s*[\-./]?\s*1\s*/\s*2|KORANGI\s*1\.5", "Korangi No. 1"),
        (r"KORANGI\s*(NO\s*)?5\b", "Korangi No. 5"),
        (r"KORANGI\s*(NO\s*)?4\b", "Korangi No. 4"),
        (r"KORANGI\s*(NO\s*)?6\b", "Korangi"),
        (r"KORANGI\s*(NO\s*)?3\b", "Korangi No. 3"),
        (r"KORANGI\s*(NO\s*)?2\b", "Korangi No. 2"),
        (r"KORANGI\s*(NO\s*)?1\b", "Korangi No. 1"),
        (r"KORANGI\s*CREEK|DEFENCE\s+SOCIETY|DEFENCE\s+HOUSING|\bD\.?H\.?A\b.*KORANGI", "Korangi Creek"),
        (r"KORANGI\s*CROSS", "Korangi Crossing"),
        (r"KORANGI\s*INDUSTRIAL|\bK\.?I\.?A\b", "Korangi Industrial Area"),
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
        (r"\bLANDHI\s*(NO\s*)?1\b", "Landhi No. 1"),
        (r"\bLANDHI\s*(NO\s*)?2\b", "Landhi No. 2"),
        (r"\bLANDHI\s*(NO\s*)?3\b", "Landhi No. 3"),
        (r"\bLANDHI\s*(NO\s*)?4\b", "Landhi No. 4"),
        (r"\bLANDHI\s*(NO\s*)?5\b", "Landhi No. 5"),
        (r"\bLANDHI\s*(NO\s*)?6\b", "Landhi No. 6"),
        (r"LANDHI\s*CROSS", "Landhi Crossing"),
        (r"\bLANDHI\b", "Landhi"),
        (r"IBRAHIM\s*HYD", "Ibrahim Hyderi"),
        (r"SHAH\s*FAISAL\s*(COLONY\s*)?(NO\s*)?1\b", "Shah Faisal Colony No. 1"),
        (r"SHAH\s*FAISAL\s*(COLONY\s*)?(NO\s*)?2\b", "Shah Faisal Colony No. 2"),
        (r"SHAH\s*FAISAL\s*(COLONY\s*)?(NO\s*)?3\b", "Shah Faisal Colony No. 3"),
        (r"SHAH\s*FAISAL\s*(COLONY\s*)?(NO\s*)?4\b", "Shah Faisal Colony No. 4"),
        (r"SHAH\s*FAISAL\s*(COLONY\s*)?(NO\s*)?5\b", "Shah Faisal Colony No. 5"),
        (r"SHAH\s*FAISAL", "Shah Faisal Colony"),
        (r"AZEEM\s*PURA", "Azeem Pura"),
        (r"MAJEED\s*COLONY", "Majeed Colony"),
        (r"ITTEHAD\s*TOWN", "Ittehad Town"),
        (r"MACHHAR\s*COLONY|MACHAR\s*COLONY", "Machhar Colony"),
        (r"MAURIPUR", "Mauripur"),
        (r"GULBAHAR", "Gulbahar"),
        (r"GOLIMAR", "Golimar"),
        (r"QASBA\s*COLONY", "Qasba Colony"),
        (r"MUHAMMAD\s*ALI\s*SOCIETY|M\.?\s*A\.?\s*SOCIETY", "Muhammad Ali Society"),
        (r"BAHADURABAD", "Bahadurabad"),
        (r"GULSHAN[\-\s]*E[\-\s]*HADEED", "Gulshan-e-Hadeed"),
        (r"BIN\s*QASIM", "Bin Qasim"),
        (r"MODEL\s*COLONY", "Model Colony"),
        (r"GREEN\s*TOWN", "Green Town"),
        (r"MALIR\s*HALT", "Malir Halt"),
        (r"MALIR\s*CANTT|MALIR\s*CANTONMENT", "Malir Cantt"),
        (r"MALIR\s*(EXT\.?\s*)?COLONY", "Malir Colony"),
        (r"MALIR\s*CITY", "Malir City"),
        (r"SAUDABAD", "Saudabad"),
        (r"\bMALIR\b", "Malir"),
        (r"GULISTAN[\-\s]*E[\-\s]*JAUHAR|GULISTAN\s+JAUHAR|JAUHAR", "Gulistan-e-Jauhar"),
        (r"GULSHAN[\-\s]*E[\-\s]*IQBAL|GULSHAN\s+IQBAL|\bGULSHAN\b", "Gulshan-e-Iqbal"),
        (r"SCHEME\s*33", "Scheme 33"),
        (r"P\.?E\.?C\.?H\.?S|PECHS", "PECHS"),
        (r"MANZOOR\s*COLONY", "Manzoor Colony"),
        (r"MAHMOODABAD|MEHMOODABAD", "Mahmoodabad"),
        (r"AZAM\s*BASTI", "Azam Basti"),
        (r"P\.?I\.?B\.?\s*COLONY|PIB\s*COLONY", "PIB Colony"),
        (r"DRIGH\s*ROAD", "Drigh Road"),
        (r"FEDERAL\s*B|F\.?\s*B\.?\s*AREA|FB\s*AREA", "Federal B Area"),
        (r"BUFFER\s*ZONE", "Buffer Zone"),
        (r"NORTH\s*NAZIMABAD|NORTH\s*NAIZMABAD|NORHT\s*NAZIMABAD", "North Nazimabad"),
        (r"NAZIMABAD\s*(NO\s*)?1\b", "Nazimabad No. 1"),
        (r"NAZIMABAD\s*(NO\s*)?2\b", "Nazimabad No. 2"),
        (r"NAZIMABAD\s*(NO\s*)?3\b", "Nazimabad No. 3"),
        (r"NAZIMABAD\s*(NO\s*)?4\b", "Nazimabad No. 4"),
        (r"NAZIMABAD\s*(NO\s*)?5\b", "Nazimabad No. 5"),
        (r"\bNAZIMABAD\b", "Nazimabad"),
        (r"LIAQU?ATABAD|LIQUATABAD", "Liaquatabad"),
        (r"NORTH\s*KARACHI|N\.?\s*KARACHI", "North Karachi"),
        (r"NEW\s*KARACHI", "New Karachi"),
        (r"SURJANI", "Surjani Town"),
        (r"ORANGI", "Orangi Town"),
        (r"BALDIA", "Baldia Town"),
        (r"MANGHOPIR", "Manghopir"),
        (r"METROVILLE", "Metroville"),
        (r"\bSITE\b", "SITE Area"),
        (r"KEAMARI|KEMARI", "Keamari"),
        (r"SHER\s*SHAH", "Sher Shah"),
        (r"\bLYARI\b", "Lyari"),
        (r"BAGHDADI", "Lyari"),
        (r"KHARADAR", "Kharadar"),
        (r"MITHADAR", "Mithadar"),
        (r"RANCHORE", "Ranchore Line"),
        (r"SOLDIER\s*BAZAR", "Soldier Bazar"),
        (r"LINES\s*AREA|JACOB\s*LINES", "Lines Area"),
        (r"GARDEN\s*WEST", "Garden West"),
        (r"GARDEN\s*EAST", "Garden East"),
        (r"\bGARDEN\b", "Garden East"),
        (r"DELH?I\s*COLONY", "Delhi Colony"),
        (r"\bCLIFTON\b", "Clifton"),
        (r"\bSADDAR\b", "Saddar"),
        (r"\bKORANGI\b", "Korangi"),
    ]


RULES = [(re.compile(p, re.I), name) for p, name in build_rules()]


def is_junk_area_label(label: str) -> bool:
    n = norm_key(label)
    if not n or n in {"N/A", "#N/A", "NONE", "NULL", "KARACHI", "KARACHI PAKISTAN"}:
        return True
    if re.fullmatch(r"\d+", n):
        return True
    if len(n) < 3 or len(n) > 42:
        return True
    if "," in (label or ""):
        return True
    return False


def is_address_like(label: str) -> bool:
    """True for raw addresses / plot lines — never use as Area dropdown names."""
    n = (label or "").strip()
    if not n or is_junk_area_label(n):
        return True
    if re.search(
        r"(STREET|PLOT\s*#|NEAR\s|HOUSE\s*#|FLAT\s|CAMPUS\s|FLOOR\s|SQ\.?\s*YARD)",
        n,
        re.I,
    ):
        return True
    if re.search(r"^\d+[/\-]", n):
        return True
    if re.search(r"^[A-Z]\.?\-?\d", n, re.I):  # A-11, B.2/146
        return True
    # Trailing house/plot number (Azeem Pura 1443) but keep "No. 1"
    if re.search(r"\s+\d{3,}$", n) and not re.search(r"\bNO\.?\s*\d+$", n, re.I):
        return True
    if re.search(r"\b(RD|ROAD)\b", n, re.I) and not re.search(
        r"\b(DRIGH|SHAHRAH|MANGHOPIR)\b", n, re.I
    ):
        return True
    return False


def soft_locality(label: str) -> str:
    """Strip plot noise → clean locality candidate."""
    pretty = title_area(label)
    pretty = re.sub(r"\s+\d{3,}$", "", pretty).strip()
    pretty = re.sub(r"\s*\([^)]*\)\s*$", "", pretty).strip()
    return pretty[:80]


def is_clean_locality(name: str) -> bool:
    if not name or is_address_like(name):
        return False
    # Prefer short locality-style names
    words = name.split()
    if len(words) > 5:
        return False
    return True


def ensure_area(name: str, district: str, town: str, area_by_name: dict, areas: list) -> str:
    key = name.lower()
    if key in area_by_name:
        return area_by_name[key]["name"]
    row = {"name": name, "district": district, "town": town, "type": "Locality"}
    areas.append(row)
    area_by_name[key] = row
    return name


def map_area(
    address: str,
    area_col: str,
    district_id: int | None,
    area_by_name: dict,
    areas: list,
) -> tuple[str, str, str]:
    text = f"{address} {area_col}".upper()
    text = (
        text.replace("KORANGI NO.", "KORANGI NO ")
        .replace("KORANGI#", "KORANGI NO ")
        .replace("KORANGI-", "KORANGI NO ")
        .replace("KORANGI'", "KORANGI ")
    )

    for rx, name in RULES:
        if rx.search(text):
            meta = area_by_name.get(name.lower())
            if meta:
                return meta["name"], meta["district"], meta["town"]
            dist, town, _ = DISTRICT_ID_MAP.get(
                district_id or -1, ("Central", "Karachi", "Karachi")
            )
            ensure_area(name, dist, town, area_by_name, areas)
            meta = area_by_name[name.lower()]
            return meta["name"], meta["district"], meta["town"]

    # Clean Column 3 only (never raw addresses)
    if area_col:
        candidate = soft_locality(area_col)
        if is_clean_locality(candidate):
            nk = norm_key(candidate)
            for meta in area_by_name.values():
                if norm_key(meta["name"]) == nk:
                    return meta["name"], meta["district"], meta["town"]
            dist, town, _ = DISTRICT_ID_MAP.get(
                district_id or -1, ("Central", "Karachi", "Karachi")
            )
            ensure_area(candidate, dist, town, area_by_name, areas)
            meta = area_by_name[candidate.lower()]
            return meta["name"], meta["district"], meta["town"]

    # DistrictID fallback — professional town-level name
    if district_id in DISTRICT_ID_MAP:
        dist, town, fallback = DISTRICT_ID_MAP[district_id]
        ensure_area(fallback, dist, town, area_by_name, areas)
        meta = area_by_name[fallback.lower()]
        return meta["name"], meta["district"], meta["town"]

    ensure_area("Karachi", "Central", "Karachi", area_by_name, areas)
    meta = area_by_name["karachi"]
    return meta["name"], meta["district"], meta["town"]


def resolve_xlsx() -> Path:
    if XLSX.exists():
        return XLSX
    for fb in XLSX_FALLBACKS:
        if fb.exists():
            XLSX.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(fb, XLSX)
            print(f"copied xlsx -> {XLSX}")
            return XLSX
    raise FileNotFoundError("all-schools.xlsx not found (put file in prisma/data/)")


def main() -> None:
    raw_areas = json.loads(AREAS_PATH.read_text(encoding="utf-8"))
    # Drop address-like junk that previously leaked into the Area list
    areas = [a for a in raw_areas if not is_address_like(a.get("name", ""))]
    pruned = len(raw_areas) - len(areas)
    area_by_name = {a["name"].lower(): a for a in areas}
    added_base = 0
    for a in BASE_AREAS:
        key = a["name"].lower()
        if key not in area_by_name:
            areas.append(a)
            area_by_name[key] = a
            added_base += 1

    # Alias F.B. Area -> Federal B Area for lookup only (keep both rows if created)
    if "federal b area" in area_by_name and "f.b. area" not in area_by_name:
        area_by_name["f.b. area"] = area_by_name["federal b area"]

    xlsx = resolve_xlsx()
    wb = load_workbook(xlsx, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]
    rows_iter = ws.iter_rows(values_only=True)
    header = [str(h).strip() if h is not None else "" for h in next(rows_iter)]
    idx = {h: i for i, h in enumerate(header)}

    def cell(row, key, default=""):
        i = idx.get(key)
        if i is None or i >= len(row):
            return default
        v = row[i]
        return default if v is None else v

    schools = []
    seen_codes: set[str] = set()
    skipped_deleted = 0

    for row in rows_iter:
        if str(cell(row, "IsDeleted", "0")) in ("1", "true", "True"):
            skipped_deleted += 1
            continue
        code = str(cell(row, "InstituteCode", "") or "").strip().upper()
        if not code or code in seen_codes:
            continue
        seen_codes.add(code)

        title = str(cell(row, "InstituteTitle", "") or "")
        col1 = str(cell(row, "Column 1", "") or "")
        col2 = str(cell(row, "Column 2", "") or "")
        name = clean_name(title, code, col1, col2)
        address = str(cell(row, "Address", "") or "")[:200]
        area_col = str(cell(row, "Column 3", "") or "").strip()
        raw_did = cell(row, "DistrictID", None)
        try:
            district_id = int(raw_did) if raw_did is not None and str(raw_did).strip() != "" else None
        except (TypeError, ValueError):
            district_id = None

        type_id = str(cell(row, "InstituteTypeID", "") or "")
        gender = (
            "Boys"
            if type_id == "1" or code.startswith("B")
            else "Girls"
            if type_id == "2" or code.startswith("G")
            else ""
        )
        # One campus name — do not suffix (Boys)/(Girls); BSEK dual codes collapse later.
        display = re.sub(r"\s*\((Boys|Girls)\)\s*$", "", name, flags=re.I).strip() or name

        area_name, district, town = map_area(
            address, area_col, district_id, area_by_name, areas
        )

        schools.append(
            {
                "externalCode": code,
                "name": display[:120],
                "type": "SCHOOL",
                "board": "Sindh Board",
                "gender": gender,
                "address": address,
                "areaName": area_name,
                "district": district,
                "town": town,
            }
        )

    wb.close()

    # Collapse Boys/Girls (and other same-campus dual codes) to one row per area+name.
    def campus_key(s: dict) -> str:
        base = re.sub(r"\s*\((Boys|Girls)\)\s*$", "", s["name"], flags=re.I)
        base = re.sub(r"[^a-z0-9\s]", " ", base.lower())
        base = re.sub(r"\s+", " ", base).strip()
        return f"{s['areaName'].lower()}|{base}"

    def code_rank(code: str) -> tuple[int, str]:
        c = (code or "").upper()
        pref = 0 if c.startswith("B") else 1 if c.startswith("G") else 2
        return pref, c

    by_campus: dict[str, dict] = {}
    for s in schools:
        key = campus_key(s)
        prev = by_campus.get(key)
        if not prev or code_rank(s["externalCode"]) < code_rank(prev["externalCode"]):
            by_campus[key] = s
    before = len(schools)
    schools = sorted(by_campus.values(), key=lambda x: (x["areaName"], x["name"], x["externalCode"]))

    AREAS_PATH.write_text(
        json.dumps(areas, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    OUT.write_text(
        json.dumps(schools, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    by_area = collections.Counter(s["areaName"] for s in schools)
    by_dist = collections.Counter(s["district"] for s in schools)
    print(f"base areas added: {added_base}; total areas: {len(areas)}")
    print(f"schools: {len(schools)} (from {before}; deleted skipped: {skipped_deleted})")
    print("by district:")
    for d, c in by_dist.most_common():
        print(f"  {c:5d}  {d}")
    print("top areas:")
    for a, c in by_area.most_common(40):
        print(f"  {c:5d}  {a}")
    print(f"unique areas used: {len(by_area)}")


if __name__ == "__main__":
    main()
