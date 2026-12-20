"""Rasterize the original Three.js material SVGs for Unreal's texture importer."""
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parents[4]
source = root / 'packages/renderer/src/materials/textures'
target = Path(__file__).resolve().parent / 'textures'
target.mkdir(exist_ok=True)
for name in ('grass', 'soil', 'stone'):
    src, dst = source / (name + '.svg'), target / ('web-' + name + '.png')
    if shutil.which('sips'):
        subprocess.run(['sips', '-s', 'format', 'png', str(src), '--out', str(dst)], check=True)
    else:
        import cairosvg
        cairosvg.svg2png(url=str(src), write_to=str(dst))
