"""Rebuild the runtime menu and cloud WebP images from editable PNG masters."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "assets/source/hexland-ui"
target = root / "apps/web/public"
for name, destination in [
    ("menu-coast.png", target / "menu-coast.webp"),
    ("cumulus_loop_4x4.png", target / "clouds/cumulus_loop_4x4.webp"),
]:
    with Image.open(source / name) as image:
        image.save(destination, "WEBP", quality=90, method=6, alpha_quality=100)
    print(destination.relative_to(root), destination.stat().st_size)
