"""Builds small WebP versions of the episode covers.

Run after publishing an episode or changing a cover:  python scripts/covers.py
Writes src/assets/covers/<slug>-<hash>-<width>.webp and src/lib/covers.json (cover URL -> file name and widths).
A cover that is not in covers.json still works: the site falls back to the original image.
"""
import hashlib, io, json, pathlib, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/assets/covers"
WIDTHS = (320, 640, 960, 1440)

conf = (ROOT / "wrangler.jsonc").read_text(encoding="utf-8")
url = re.search(r'"SUPABASE_URL": "([^"]+)', conf).group(1)
key = re.search(r'"SUPABASE_PUBLISHABLE_KEY": "([^"]+)', conf).group(1)


def get(u, headers=None):
    req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", **(headers or {})})
    return urllib.request.urlopen(req, timeout=30).read()


def build(ep):
    src = ep["cover_image_url"]
    raw = get(src)
    name = f"{ep['slug']}-{hashlib.sha1(raw).hexdigest()[:8]}"
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    widths = [w for w in WIDTHS if w < im.width] + ([im.width] if im.width < WIDTHS[-1] else [])
    for w in widths:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(OUT / f"{name}-{w}.webp", quality=78, method=6)
    sizes = [(OUT / f"{name}-{w}.webp").stat().st_size // 1024 for w in widths]
    print(f"{ep['slug']}: {im.width}x{im.height} {len(raw)//1024}KB -> {sizes} KB")
    return src, {"name": name, "widths": widths}


OUT.mkdir(parents=True, exist_ok=True)
eps = json.loads(get(f"{url}/rest/v1/episodes?published=eq.true&cover_image_url=not.is.null&select=slug,cover_image_url", {"apikey": key}))
with ThreadPoolExecutor(6) as pool:
    covers = dict(sorted(pool.map(build, eps), key=lambda x: x[1]["name"]))
keep = {f"{c['name']}-{w}" for c in covers.values() for w in c["widths"]}
for f in OUT.glob("*.webp"):
    if f.stem not in keep:
        f.unlink()
(ROOT / "src/lib/covers.json").write_text(json.dumps(covers, indent=2) + "\n", encoding="utf-8", newline="\n")
