"""Build the real sound-effect library from Freesound (needs the Freesound API key saved for freesound.org).

Usage: python3 -I tools/fetch_sfx.py            (fetches every sound in WANT that isn't in sfx/real yet)
       python3 -I tools/fetch_sfx.py sneeze_f   (re-fetch named ones)
Picks CC0 first (no credit needed), else CC-BY (credited). Saves sfx/real/<name>.m4a, trimmed and
loudness-levelled, and records source, author and licence in sfx/real/index.json (the builder adds the
credit lines of CC-BY sounds to the post credits automatically).
"""
import json, os, subprocess, sys, urllib.parse, urllib.request

WANT = {  # name: (query, min s, max s)
    "sneeze_f": ("sneeze woman", 0.5, 3.0),
    "sneeze_m": ("sneeze male", 0.5, 3.0),
    "knock": ("single knock wooden door", 0.1, 1.5),
    "knock3": ("door knock", 0.6, 3.0),
    "door_open": ("door open creak", 0.5, 3.5),
    "door_close": ("door close", 0.3, 2.5),
    "steps": ("footsteps indoor wood floor walking", 2.0, 8.0),
    "whoosh": ("whoosh swish fast", 0.2, 1.5),
    "facepalm": ("hand slap skin", 0.1, 1.0),
    "box": ("cardboard box handling", 0.3, 2.5),
    "wall_knock": ("wall thump", 0.2, 2.0),
    "gasp_f": ("female gasp surprise", 0.3, 1.5),
    "gasp_m": ("male gasp surprised", 0.3, 1.5),
    "guitar": ("acoustic guitar strum chord", 1.0, 5.0),
    "phone_buzz": ("phone vibrate notification", 0.3, 2.0),
    "keys": ("keys jingle", 0.5, 3.0),
    "kettle": ("kettle whistle", 1.0, 6.0),
    "pop": ("cartoon pop", 0.1, 0.8),
    "thud": ("thud", 0.2, 1.5),
    "laugh_f": ("woman laugh short giggle", 0.5, 3.0),
    "laugh_m": ("male laugh", 0.4, 3.0),
}
OUT = "sfx/real"; os.makedirs(OUT, exist_ok=True)
idx_path = f"{OUT}/index.json"
idx = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
# `name=ID` pins a specific Freesound sound for a name (after listening or reviewing the search results)
PIN = dict(a.split("=") for a in sys.argv[1:] if "=" in a)
names = [a.split("=")[0] for a in sys.argv[1:]] or [n for n in WANT if n not in idx]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "sfx-fetch/1.0"}), timeout=60) as r:
        return r.read()


for name in names:
    q, lo, hi = WANT[name]
    cands = []
    if name in PIN:
        cands = [json.loads(get(f"https://freesound.org/apiv2/sounds/{PIN[name]}/?fields=id,name,license,username,duration,previews"))]
    for lic in (() if cands else ('"Creative Commons 0"', '"Attribution"')):
        params = {"query": q, "filter": f"license:{lic} duration:[{lo} TO {hi}]", "sort": "downloads_desc",
                  "fields": "id,name,license,username,duration,num_downloads,avg_rating,previews", "page_size": 8}
        res = json.loads(get("https://freesound.org/apiv2/search/text/?" + urllib.parse.urlencode(params)))["results"]
        res = [r for r in res if not any(w in r["name"].lower() for w in ("gun", "shot", "explos", "scream"))]
        cands += sorted(res, key=lambda r: -((r.get("avg_rating") or 0) >= 3.5))
    raw, pick = f"/tmp/sfx_{name}.mp3", None
    for c in cands:   # some previews are refused by the CDN: try the next candidate
        if subprocess.run(["curl", "-sSfL", "-m", "60", "-o", raw, c["previews"]["preview-hq-mp3"]]).returncode == 0:
            pick = c; break
    if not pick:
        print(f"{name}: nothing downloadable"); continue
    dst = f"{OUT}/{name}.m4a"
    # trim leading/trailing silence, level to a consistent loudness
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
                    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,loudnorm=I=-18:TP=-1.5",
                    "-ar", "48000", "-c:a", "aac", "-b:a", "160k", dst], check=True)
    os.remove(raw)
    cc0 = "publicdomain/zero" in pick["license"]
    idx[name] = {"id": pick["id"], "title": pick["name"], "author": pick["username"], "license": "CC0" if cc0 else "CC BY",
                 "url": f"https://freesound.org/s/{pick['id']}/",
                 "credit": None if cc0 else f"\"{pick['name']}\" by {pick['username']} (freesound.org/s/{pick['id']}) · CC BY 4.0"}
    print(f"{name}: {pick['name'][:40]} by {pick['username']} [{idx[name]['license']}] {pick['duration']:.1f}s")
    json.dump(idx, open(idx_path, "w"), indent=1)
