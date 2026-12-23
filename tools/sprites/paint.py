"""Bring paintings made elsewhere into the game.
Usage: python3 tools/sprites/paint.py ~/Downloads/sadak   (needs Pillow)
Looks there for menu, pokhara, busted and wreck (.png, .jpg or .webp), crops each to 16:10 and saves it."""
import sys
from pathlib import Path
from PIL import Image, ImageOps

OUT = Path(__file__).parents[2] / "src/game/assets"
NAMES = {"menu": "gang", "pokhara": "place-pokhara", "busted": "busted", "wreck": "wreck"}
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
