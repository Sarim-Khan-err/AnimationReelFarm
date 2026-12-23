#!/usr/bin/env python3
"""Finds free film clips with a clear licence and writes down where they come from. Needs no account and no key.

  python3 tools/fetch_footage.py search "sunrise timelapse"    lists clips from NASA and from the Internet Archive
  python3 tools/fetch_footage.py get nasa:<id> <folder>        downloads one clip into <folder>/footage/
  python3 tools/fetch_footage.py get archive:<id> <folder>

NASA: pictures and films made by NASA are free to use in most cases. Name NASA as the source, do not suggest that NASA
supports you, and leave out clips with its logo or with people. https://www.nasa.gov/nasa-brand-center/images-and-media/
Internet Archive: the script shows only clips marked CC0 or public domain. That mark comes from the person who uploaded
the clip and can be wrong. Open the page, look at who uploaded it, and leave out film scenes, TV and music.
"""
import datetime
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

FREE = ("publicdomain/zero", "publicdomain/mark")
MOST = 400_000_000  # bytes. A longer clip is not useful for a short film
AGENT = {"User-Agent": "footage-finder/1.0"}


def read(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40) as r:
        return json.load(r)


def link(url):
    """Addresses from NASA can hold spaces and start with http."""
    parts = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit(("https", parts.netloc, urllib.parse.quote(urllib.parse.unquote(parts.path)), parts.query, ""))


def search(words):
    q = urllib.parse.quote(words)
    print("NASA (public domain in most cases)")
    for item in read(f"https://images-api.nasa.gov/search?q={q}&media_type=video&page_size=12")["collection"]["items"]:
        d = item["data"][0]
        print(f"  nasa:{d['nasa_id']}  {d['title'][:80]}  ({d.get('date_created', '')[:4]})")
    print("Internet Archive (marked CC0 or public domain by the uploader)")
    query = urllib.parse.quote(f"title:({words}) AND mediatype:movies AND licenseurl:*publicdomain*")
    found = read(f"https://archive.org/advancedsearch.php?q={query}&fl[]=identifier&fl[]=title&fl[]=licenseurl&fl[]=creator&rows=15&output=json")
    for d in found.get("response", {}).get("docs", []):
        who = d.get("creator", "unknown")
        print(f"  archive:{d['identifier']}  {str(d.get('title', ''))[:70]}  by {who if isinstance(who, str) else ', '.join(who)}  {'CC0' if 'zero' in d.get('licenseurl', '') else 'public domain mark'}")


def choose_nasa(name):
    links = [link(i["href"]) for i in read(f"https://images-api.nasa.gov/asset/{urllib.parse.quote(name)}")["collection"]["items"]]
    films = [x for x in links if x.lower().endswith(".mp4")]
    for size in ("~large", "~orig", "~medium", ""):  # the original can be several gigabytes
        for film in films:
            if size in film and "~mobile" not in film and "~preview" not in film and "~small" not in film:
                return film, "NASA, public domain in most cases", f"https://images.nasa.gov/details/{urllib.parse.quote(name)}"
    sys.exit("No MP4 found for this clip.")


def choose_archive(name):
    item = read(f"https://archive.org/metadata/{urllib.parse.quote(name)}")
    licence = item["metadata"].get("licenseurl", "")
    if not any(f in licence for f in FREE):
        sys.exit(f"This clip is not marked CC0 or public domain ({licence or 'no licence given'}). Take another one.")
    films = [f for f in item["files"] if f["name"].lower().endswith((".mp4", ".mov", ".webm")) and int(f.get("size", 0)) < MOST]
    if not films:
        sys.exit("No film file of a good size in this item.")
    best = max(films, key=lambda f: (int(f.get("height") or 0), int(f.get("size", 0))))
    who = item["metadata"].get("creator", "unknown")
    return f"https://archive.org/download/{urllib.parse.quote(name)}/{urllib.parse.quote(best['name'])}", f"{licence}, uploaded by {who}", f"https://archive.org/details/{urllib.parse.quote(name)}"


def get(what, folder):
    source, _, name = what.partition(":")
    url, licence, page = {"nasa": choose_nasa, "archive": choose_archive}[source](name)
    folder = Path(folder) / "footage"
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / (re.sub(r"[^A-Za-z0-9._-]+", "-", name)[:60] + Path(urllib.parse.urlsplit(url).path).suffix.lower())
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as r, open(target, "wb") as f:
        size = int(r.headers.get("Content-Length") or 0)
        if size > MOST:
            sys.exit(f"The file has {size / 1e6:.0f} MB. Take another one.")
        done = 0
        while block := r.read(1 << 20):
            f.write(block)
            done += len(block)
            if done > MOST:
                sys.exit("The file is too big. Take another one.")
    credits = folder / "credits.md"
    if not credits.exists():
        credits.write_text("# Where the clips come from\n\n| File | Page | Licence | Taken on |\n|---|---|---|---|\n", encoding="utf-8")
    with credits.open("a", encoding="utf-8") as f:
        f.write(f"| {target.name} | {page} | {licence} | {datetime.date.today()} |\n")
    print(f"{target}  {done / 1e6:.1f} MB\nLicence: {licence}\nPage: {page}\nAdded to {credits}")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "search":
        search(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "get":
        get(sys.argv[2], sys.argv[3])
    else:
        print(__doc__)
