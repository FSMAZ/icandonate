"""
Scrape / parse HEC recognised universities -> prisma/data/hec-universities.json

Source: https://www.hec.gov.pk/english/universities/pages/recognised.aspx
Seeds Karachi-city campuses only (app city is Karachi).
"""
from __future__ import annotations

import json
import re
import ssl
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "prisma/data/hec-universities.json"
ALL_OUT = ROOT / "prisma/data/hec-universities-all.json"
AREAS_PATH = ROOT / "prisma/data/karachi-areas.json"
HTML_PATH = ROOT / "prisma/data/hec-recognised.html"
HEC_URL = "https://www.hec.gov.pk/english/universities/pages/recognised.aspx"

CAMPUS_AREA: dict[str, tuple[str, str, str]] = {
    "aga khan university": ("Karsaz", "East", "Karsaz"),
    "al-ghazali university": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "al-kawthar university, karachi": ("North Nazimabad", "Central", "North Nazimabad"),
    "bahria university": ("Defence (DHA)", "South", "Clifton"),
    "baqai medical university": ("Gadap", "Malir", "Gadap"),
    "benazir bhutto shaheed university lyari": ("Lyari", "South", "Lyari"),
    "commecs institute of business & emerging sciences": ("Gulistan-e-Jauhar", "East", "Gulistan-e-Jauhar"),
    "dadabhoy institute of higher education": ("Defence (DHA)", "South", "Clifton"),
    "dawood university of engineering & technology": ("Saddar", "South", "Saddar"),
    "dha suffa university": ("Defence (DHA)", "South", "Clifton"),
    "dow university of health sciences": ("Saddar", "South", "Saddar"),
    "emaan institute of management & sciences, karachi": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "federal urdu university of arts, sciences & technology": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "greenwich university": ("Defence (DHA)", "South", "Clifton"),
    "habib university": ("Gulistan-e-Jauhar", "East", "Gulistan-e-Jauhar"),
    "hamdard university": ("Madinat al-Hikmah", "Malir", "Malir"),
    "hands-institute of development studies, karachi": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "ilma university": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "indus university": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "indus valley school of art & architecture": ("Clifton", "South", "Clifton"),
    "institute of business administration": ("University Road", "East", "Gulshan-e-Iqbal"),
    "institute of business management": ("Korangi Creek", "Korangi", "Korangi"),
    "iqra university": ("Defence (DHA)", "South", "Clifton"),
    "jinnah sindh medical university": ("Saddar", "South", "Saddar"),
    "jinnah university for women": ("North Nazimabad", "Central", "North Nazimabad"),
    "karachi institute of economics & technology": ("Korangi Creek", "Korangi", "Korangi"),
    "karachi institute of technology and entrepreneurship (kite), karachi": ("Clifton", "South", "Clifton"),
    "karachi metropolitan university, karachi": ("Saddar", "South", "Saddar"),
    "karachi school of business and leadership": ("Defence (DHA)", "South", "Clifton"),
    "kasb institute of technology": ("Saddar", "South", "Saddar"),
    "malir university of science & technology, karachi": ("Malir", "Malir", "Malir"),
    "metropolitan university karachi": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "millennium institute of technology and entrepreneurship, karachi": ("Clifton", "South", "Clifton"),
    "muhammad ali jinnah university": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "national university of computer & emerging sciences": ("Shahrah-e-Faisal", "East", "PECHS"),
    "ned university of engineering & technology": ("University Road", "East", "Gulshan-e-Iqbal"),
    "newport institute of communications & economics": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "paf air war college institute, karachi": ("Korangi Creek", "Korangi", "Korangi"),
    "pakistan naval academy": ("Keamari", "Keamari", "Keamari"),
    "preston institute of management, science & technology": ("North Nazimabad", "Central", "North Nazimabad"),
    "preston university, karachi": ("North Nazimabad", "Central", "North Nazimabad"),
    "saifee burhani university, karachi": ("North Nazimabad", "Central", "North Nazimabad"),
    "salim habib university (former barret hodgson university), karachi": ("Korangi", "Korangi", "Korangi"),
    "shaheed benazir bhutto city university": ("Lyari", "South", "Lyari"),
    "shaheed benazir bhutto dewan university": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "shaheed zulfikar ali bhutto institute of science & technology": ("Clifton", "South", "Clifton"),
    "shaheed zulfiqar ali bhutto university of law": ("Clifton", "South", "Clifton"),
    "sindh institute of management & technology": ("North Nazimabad", "Central", "North Nazimabad"),
    "sindh institute of medical sciences": ("Saddar", "South", "Saddar"),
    "sindh madresatul islam university": ("Saddar", "South", "Saddar"),
    "sir syed university of engineering & technology": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "sohail university, karachi": ("North Nazimabad", "Central", "North Nazimabad"),
    "textile institute of pakistan": ("Korangi", "Korangi", "Korangi"),
    "the nazeer hussain university": ("SITE Area", "West", "SITE Area"),
    "the sindh institute of physical medicine and rehabilitation, karachi": ("Saddar", "South", "Saddar"),
    "uit university, karachi": ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
    "university of karachi": ("University Road", "East", "Gulshan-e-Iqbal"),
    "zia-ud-din university": ("Clifton", "South", "Clifton"),
    "zia uddin university": ("Clifton", "South", "Clifton"),
}


def fetch_html() -> str:
    if HTML_PATH.exists() and HTML_PATH.stat().st_size > 50_000:
        print(f"using cached {HTML_PATH.name}")
        return HTML_PATH.read_text(encoding="utf-8", errors="replace")
    print(f"fetching {HEC_URL}")
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(HEC_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=90, context=ctx) as r:
        html = r.read().decode("utf-8", "replace")
    HTML_PATH.write_text(html, encoding="utf-8")
    return html


def parse_html(html: str) -> list[dict]:
    """Parse SharePoint card list: data-position + City/Province/Sector attrs."""
    rows: list[dict] = []
    # Each card: <li data-position='Name' ...> ... <li City='Karachi' ... Province='Sindh' Sector='Public'
    for m in re.finditer(
        r"data-position='([^']+)'[\s\S]{0,1200}?City='([^']*)'[^>]*Discipline='([^']*)'[^>]*Sector='([^']*)'[^>]*Province='([^']*)'",
        html,
        re.I,
    ):
        name, city, discipline, sector, province = (x.strip() for x in m.groups())
        if "ADMISSIONS HAVE BEEN STOPPED" in name.upper() or "HEC-NOC SUSPENDED" in name.upper():
            continue
        rows.append(
            {
                "name": name,
                "city": city,
                "province": province,
                "sector": sector,
                "discipline": discipline,
            }
        )
    # Alternate attribute order
    if len(rows) < 50:
        rows = []
        for m in re.finditer(
            r"data-position='([^']+)'[\s\S]{0,1500}?<li\s+([^>]+)>",
            html,
            re.I,
        ):
            name = m.group(1).strip()
            attrs = m.group(2)
            def attr(key: str) -> str:
                am = re.search(rf"{key}='([^']*)'", attrs, re.I)
                return am.group(1).strip() if am else ""
            city = attr("City")
            if not city and not attr("Province"):
                continue
            if "ADMISSIONS HAVE BEEN STOPPED" in name.upper():
                continue
            rows.append(
                {
                    "name": name,
                    "city": city,
                    "province": attr("Province"),
                    "sector": attr("Sector"),
                    "discipline": attr("Discipline"),
                }
            )
    return rows


def ensure_area(areas: list, area_by_name: dict, name: str, district: str, town: str) -> None:
    if name.lower() in area_by_name:
        return
    row = {"name": name, "district": district, "town": town, "type": "Locality"}
    areas.append(row)
    area_by_name[name.lower()] = row


def main() -> None:
    html = fetch_html()
    all_rows = parse_html(html)
    print(f"parsed HEC universities: {len(all_rows)}")
    ALL_OUT.write_text(json.dumps(all_rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    areas = json.loads(AREAS_PATH.read_text(encoding="utf-8"))
    area_by_name = {a["name"].lower(): a for a in areas}
    for name, dist, town in [
        ("University Road", "East", "Gulshan-e-Iqbal"),
        ("Defence (DHA)", "South", "Clifton"),
        ("Korangi Creek", "Korangi", "Korangi"),
        ("Madinat al-Hikmah", "Malir", "Malir"),
        ("Shahrah-e-Faisal", "East", "PECHS"),
    ]:
        ensure_area(areas, area_by_name, name, dist, town)

    # City=Karachi from HEC + known Karachi campuses listed under other HQ cities
    force_keys = set(CAMPUS_AREA.keys())
    karachi_rows = [
        r
        for r in all_rows
        if r["city"].lower() == "karachi"
        or "karachi" in r["name"].lower()
        or r["name"].lower().strip() in force_keys
    ]

    # Dedupe by normalized name
    seen: set[str] = set()
    unis = []
    for row in karachi_rows:
        key = re.sub(r"[^a-z0-9]+", "", row["name"].lower())
        if key in seen:
            continue
        seen.add(key)
        area_name, district, town = CAMPUS_AREA.get(
            row["name"].lower().strip(),
            ("Gulshan-e-Iqbal", "East", "Gulshan-e-Iqbal"),
        )
        ensure_area(areas, area_by_name, area_name, district, town)
        meta = area_by_name[area_name.lower()]
        ownership = None
        sector = (row.get("sector") or "").lower()
        if sector == "public":
            ownership = "GOVERNMENT"
        elif sector == "private":
            ownership = "PRIVATE"
        unis.append(
            {
                "externalCode": f"HEC-{len(unis)+1:03d}",
                "name": row["name"],
                "type": "UNIVERSITY",
                "ownership": ownership,
                "board": "HEC",
                "address": f"HEC recognised — {row.get('city') or 'Karachi'}, {row.get('province') or 'Sindh'}",
                "areaName": meta["name"],
                "district": meta["district"],
                "town": meta["town"] if (meta.get("town") or "").lower() != "karachi" else area_name,
                "city": row.get("city") or "Karachi",
                "province": row.get("province") or "",
                "sector": row.get("sector") or "",
                "discipline": row.get("discipline") or "",
            }
        )

    for i, u in enumerate(unis, 1):
        u["externalCode"] = f"HEC-{i:03d}"

    AREAS_PATH.write_text(json.dumps(areas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OUT.write_text(json.dumps(unis, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Karachi universities seeded file: {len(unis)}")
    by_area: dict[str, int] = {}
    for u in unis:
        by_area[u["areaName"]] = by_area.get(u["areaName"], 0) + 1
    for a, n in sorted(by_area.items(), key=lambda x: -x[1]):
        print(f"  {n:3d}  {a}")


if __name__ == "__main__":
    main()
