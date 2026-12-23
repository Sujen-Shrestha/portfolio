"""Bring paintings made elsewhere into the game.
Usage: python3 tools/sprites/paint.py ~/Downloads/sadak   (needs Pillow)
Looks there for menu, busted, wreck, first, middle, last and the six maps (.png, .jpg or .webp), crops each to 16:10 and saves it."""
import sys
from pathlib import Path
from PIL import Image, ImageOps

OUT = Path(__file__).parents[2] / "src/game/assets"
NAMES = {"menu": "gang", "busted": "busted", "wreck": "wreck", "first": "first", "middle": "middle", "last": "last", **{m: f"place-{m}" for m in ("pokhara", "chitwan", "prithvi", "kathmandu", "mustang", "sindhuli")}}
found = [(p, NAMES[p.stem.lower()]) for p in sorted(Path(sys.argv[1]).expanduser().iterdir()) if p.stem.lower() in NAMES and p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")]
if not found:
    sys.exit(f"No pictures named {', '.join(NAMES)} in {sys.argv[1]}")
for src, name in found:
    img = ImageOps.fit(Image.open(src).convert("RGB"), (1600, 1000), Image.LANCZOS, centering=(0.5, 0.4))
    quality = 84
    while True:
        img.save(OUT / f"{name}.webp", quality=quality, method=6)
        size = (OUT / f"{name}.webp").stat().st_size
        if size < 170_000 or quality <= 50:
            break
        quality -= 6
    print(f"{src.name} -> {name}.webp, {size // 1000} KB")

# Portraits are cut from the menu and busted pictures: which one, centre x and y, half-size, as shares of its width.
FACES = [("busted", .365, .235, .072), ("busted", .57, .195, .08), ("menu", .528, .258, .058), ("menu", .354, .178, .062), ("menu", .43, .283, .058), ("menu", .678, .208, .056), ("menu", .787, .24, .07), ("menu", .69, .307, .058), ("menu", .222, .315, .066)]
paths = {p.stem.lower(): p for p, _ in found}
if {"menu", "busted"} <= paths.keys():
    S = 176
    strip = Image.new("RGB", (S * len(FACES), S))
    for i, (pic, x, y, r) in enumerate(FACES):  # in the order Results.tsx expects
        img = Image.open(paths[pic]).convert("RGB")
        w = img.width
        strip.paste(img.crop((int((x - r) * w), int((y - r) * w), int((x + r) * w), int((y + r) * w))).resize((S, S), Image.LANCZOS), (i * S, 0))
    strip.save(OUT / "portraits.webp", quality=82, method=6)
    print("portraits.webp", (OUT / "portraits.webp").stat().st_size // 1000, "KB")
