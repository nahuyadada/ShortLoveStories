"""Cut a long-form story render into Shorts parts (owner's rule: 1:00-1:30 each).

Usage: python3 -I tools/cut_parts.py episodes/<id>
Reads  build/story/timing.json and out/story.mp4
Writes out/part1.mp4 ... out/partN.mp4 and out/cuts.json

Rules:
- Cuts only fall at the end of a beat (never mid-sentence).
- Each part is 61-90 s. Preferred cut: the latest beat marked `cliff: true` in the spec inside the window,
  else a line ending in ? ! or …, else the beat end closest to 80 s.
- If what is left after a cut would be under 61 s, it is merged into the part before it
  (that last part may run up to about 2:30; Shorts allow 3:00).
- Every part gets the PART N pill; every part but the last gets a "PART N+1 →" end card for its last 2.2 s.
  Audio fades in/out briefly at the cut so nothing clicks.
"""
import json, os, subprocess, sys

ep = sys.argv[1].rstrip("/")
timing = json.load(open(f"{ep}/build/story/timing.json"))
src = f"{ep}/out/story.mp4"
total = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]))
MIN, MAX, TARGET = 61.0, 90.0, 80.0
_fj = f"{ep}/build/story/frame.json"
if os.path.exists(_fj) and json.load(open(_fj)).get("partLength"):  # ep.partLength: [min, max] seconds (new long format: [240, 300])
    MIN, MAX = map(float, json.load(open(_fj))["partLength"]); TARGET = MIN + (MAX - MIN) * 0.7

cands = []  # (time, score)
for sc in timing:
    for b in sc["beats"]:
        end = round(b["start"] + b["dur"], 3)
        txt = (b.get("text") or "").strip()
        score = 3 if b.get("cliff") else 2 if txt[-1:] in "?!…" else 1 if b.get("say") else 0.5
        cands.append((end, score))
cands.sort()

cuts, c = [], 0.0
while total - c > MAX:
    win = [(t, sc) for t, sc in cands if c + MIN <= t <= c + MAX]
    if not win:
        win = [(t, sc) for t, sc in cands if t > c + MIN][:1] or [(c + MAX, 0)]
    best = max(win, key=lambda x: (x[1], -abs(x[0] - (c + TARGET))))
    t = best[0]
    if total - t < MIN:      # the leftover would be too short: fold it into this last part
        break
    cuts.append(t); c = t
bounds = [0.0] + cuts + [total]
parts = [(bounds[i], bounds[i + 1]) for i in range(len(bounds) - 1)]
print("parts:", [f"{a:.1f}-{b:.1f} ({b - a:.1f}s)" for a, b in parts])

# overlays: PART pill + end card, drawn as transparent PNGs with the browser (same fonts/look as the frame)
ov_dir = f"{ep}/build/cut"; os.makedirs(ov_dir, exist_ok=True)
html = """<!doctype html><html><head><meta charset=utf-8><style>
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@800;900&display=swap');
html,body{margin:0;width:1080px;height:1920px;background:transparent;font-family:Nunito,sans-serif}
#pill{position:absolute;top:282px;left:0;width:1080px;display:flex;justify-content:center}
#pill span{font:900 34px/1 Nunito;color:#fff;background:#E0566F;border:5px solid #2A2433;border-radius:99px;padding:10px 30px 12px;box-shadow:4px 5px 0 #2A2433;letter-spacing:.06em}
#end{position:absolute;left:0;top:556px;width:1080px;height:608px;background:linear-gradient(180deg,rgba(42,36,51,0) 15%,rgba(42,36,51,.86) 70%);display:flex;align-items:center;justify-content:center}
#end span{margin-top:-40px;font:900 34px/1 Nunito;color:#fff;background:#E0566F;border:4px solid #fff;border-radius:99px;padding:12px 28px}
</style></head><body>__BODY__</body></html>"""
# striped (reference-style) frame: a white "Part N" pill under the scene instead of the pink one above it
fj = f"{ep}/build/story/frame.json"
next_card = json.load(open(fj)).get("nextCard", True) if os.path.exists(fj) else True  # ep.nextCard: false drops the "PART N+1 →" card
if os.path.exists(fj) and json.load(open(fj)).get("style") == "stripes":
    html = html.replace("</style>", "#pill{top:1210px!important}#pill span{font:800 40px/1 Nunito!important;color:#111!important;background:#fff!important;border:0!important;border-radius:99px;padding:12px 40px!important;box-shadow:0 6px 0 rgba(0,0,0,.25)!important;letter-spacing:0!important}</style>")
    pill_text = "Part {n}"
else:
    pill_text = "PART {n}"
js = []
for i in range(len(parts)):
    n = i + 1
    js.append((f"{ov_dir}/pill{n}.png", html.replace("__BODY__", f'<div id="pill"><span>{pill_text.format(n=n)}</span></div>')))
    js.append((f"{ov_dir}/end{n}.png", html.replace("__BODY__", f'<div id="end"><span>PART {n + 1} &#8594;</span></div>')))
script = "const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});" + \
    "".join(f"await p.setContent({json.dumps(h)});await p.waitForTimeout(300);await p.screenshot({{path:{json.dumps(f)},omitBackground:true}});" for f, h in js) + \
    "await b.close();})()"
open(f"{ov_dir}/draw.js", "w").write(script)
subprocess.run(["node", f"{ov_dir}/draw.js"], check=True)

cuts_meta = []
for i, (a, b) in enumerate(parts):
    n, d, last = i + 1, b - a, i == len(parts) - 1
    out = f"{ep}/out/part{n}.mp4"
    flt = f"[0:v][1:v]overlay=0:0[v1];" + (f"[v1][2:v]overlay=0:0:enable='gte(t,{d - 2.2:.3f})'[v]" if not last and next_card else "[v1]null[v]")
    afl = f"afade=t=in:d=0.25,afade=t=out:st={max(0, d - 0.45):.3f}:d=0.45" if not last else "afade=t=in:d=0.25"
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{d:.3f}", "-i", src, "-i", f"{ov_dir}/pill{n}.png", "-i", f"{ov_dir}/end{n}.png",
           "-filter_complex", flt, "-map", "[v]", "-map", "0:a", "-af", afl, "-c:v", "libx264", "-crf", "18", "-preset", "medium",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    cuts_meta.append({"part": n, "start": round(a, 3), "end": round(b, 3), "dur": round(d, 2), "file": f"part{n}.mp4"})
    print(f"part{n}: {d:.1f}s  ({a:.1f}-{b:.1f})")
json.dump(cuts_meta, open(f"{ep}/out/cuts.json", "w"), indent=1)
