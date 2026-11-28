"""Download Kevin MacLeod tracks (CC BY 4.0) from incompetech.com into music/kevin-macleod/.

Usage: python3 -I tools/fetch_music.py "Track Name" ["Another Track" ...]
Only files that are real MP3 audio are kept. Attribution text is written to
music/kevin-macleod/CREDITS.json for each saved track.
"""
import json, os, subprocess, sys, urllib.parse, urllib.request

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "music", "kevin-macleod")
os.makedirs(root, exist_ok=True)
credits_path = os.path.join(root, "CREDITS.json")
credits = json.load(open(credits_path)) if os.path.exists(credits_path) else {}

for name in sys.argv[1:]:
    url = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/" + urllib.parse.quote(name) + ".mp3"
    fname = name.replace(" ", "_").replace("'", "") + ".mp3"
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            data = r.read()
    except Exception as e:
        print(f"--  {name}: {e}")
        continue
    if not (data[:3] == b"ID3" or data[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2")):
        print(f"--  {name}: not an MP3")
        continue
    path = os.path.join(root, fname)
    open(path, "wb").write(data)
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout.strip()
    credits[fname] = {
        "title": name, "artist": "Kevin MacLeod", "source": url, "license": "CC BY 4.0",
        "credit": f'"{name}" Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 License · http://creativecommons.org/licenses/by/4.0/',
        "duration": float(dur or 0),
    }
    print(f"OK  {name}  {float(dur or 0):.1f}s")
json.dump(credits, open(credits_path, "w"), indent=1)
