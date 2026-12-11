"""Build lightweight website artwork from the retained world masters (Pillow)."""
import json
from pathlib import Path
from runpy import run_path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/world/art/site'
OUTPUT = ROOT / 'assets/images/site'
OUTPUT.mkdir(parents=True, exist_ok=True)
report = []


def encode(image, name, size, quality=82, *, lossless=False):
    image = image.copy()
    image.thumbnail(size, Image.Resampling.LANCZOS)
    destination = OUTPUT / (name + '.webp')
    image.save(destination, 'WEBP', quality=quality, lossless=lossless, method=6)
    report.append({'file': destination.name, 'size': image.size, 'bytes': destination.stat().st_size})


lobby = Image.open(SOURCE / 'rpg-island-lobby-v1.png').convert('RGB')
assert lobby.size == (4434, 2470), lobby.size
for name, crop in (
    ('rpg-island-lobby', lobby),
    ('rpg-island-lobby-portrait', lobby.crop((1520, 0, 2940, 2470))),
):
    size = (crop.width // 2, crop.height // 2)
    encode(crop.resize(size, Image.Resampling.NEAREST), name, size, 80, lossless=True)

texture = Image.open(SOURCE / 'lobby-parchment-v2.png').convert('RGB')
encode(texture.resize((384, 384), Image.Resampling.NEAREST), 'lobby-parchment-v2', (384, 384), 85)
paper = Image.open(SOURCE / 'lobby-parchment-science-v3.png')
encode(paper, 'lobby-parchment-science-v3', paper.size, lossless=True)

turn_spec = json.loads((ROOT / 'src/app/notice-turn.json').read_text(encoding='utf-8'))
atlas_name = 'lobby-science-paper-turn-v1'
atlas = Image.open(SOURCE / (atlas_name + '.png'))
assert atlas.mode == 'RGBA'
assert atlas.size == tuple(cell * count for cell, count in zip(turn_spec['notices']['science']['frameSize'], turn_spec['grid']))
encode(atlas, atlas_name, atlas.size, 100, lossless=True)

for name, dimensions, crop, limit in (
    ('lobby-board-frame-v1', (1536, 1024), (44, 56, 1493, 974), (800, 520)),
    ('lobby-title-plaque-v1', (1942, 809), (49, 197, 1893, 609), (640, 180)),
):
    master = Image.open(SOURCE / (name + '.png'))
    assert master.mode == 'RGBA' and master.size == dimensions, name
    image = master.crop(crop)
    alpha = image.getchannel('A')
    bounds = alpha.point(lambda value: 255 if value >= 8 else 0).getbbox()
    assert bounds and min(bounds[0], bounds[1], image.width - bounds[2], image.height - bounds[3]) >= 6, name
    encode(image, name, limit, 86)

wordmark = Image.open(SOURCE / 'lobby-guild-inscription-v2.png')
assert wordmark.mode == 'RGBA' and wordmark.size == (982, 110)
encode(wordmark, 'lobby-guild-inscription-v2', wordmark.size, lossless=True)

workshop_card = Image.open(SOURCE / 'workshop-activity-v1.png').convert('RGBA')
assert workshop_card.size == (1024, 1024), workshop_card.size
workshop_bounds = workshop_card.getchannel('A').getbbox()
assert workshop_bounds and min(workshop_bounds[:2]) >= 64 and max(workshop_bounds[2:]) <= 960, workshop_bounds
encode(workshop_card, 'workshop-activity-v1', (768, 768), 87)

sheet = Image.open(SOURCE / 'portal-objects-source-v2.png').convert('RGBA')
assert sheet.size == (1536, 1024), sheet.size
normalized = Image.new('RGBA', sheet.size)
for i, name in enumerate(['science', 'adventure', 'lantern', 'library', 'ledger', 'key']):
    x, y = i % 3 * 512, i // 3 * 512
    cell = sheet.crop((x, y, x + 512, y + 512))
    visible = cell.getchannel('A').point(lambda a: 255 if a >= 8 else 0).getbbox()
    assert visible and min(visible[:2]) >= 12 and max(visible[2:]) <= 500, (name, visible)
    # Keep each entire cell; one uniform scale adds a shared safe gutter, never trim silhouettes.
    master = Image.new('RGBA', (512, 512))
    master.alpha_composite(cell.resize((384, 384), Image.Resampling.LANCZOS), (64, 64))
    normalized.alpha_composite(master, (x, y))
    if name not in ('science', 'adventure', 'library'):
        continue
    output = master.resize((256, 256), Image.Resampling.LANCZOS)
    encode(output, name, (256, 256), 88)
    alpha_bounds = output.getchannel('A').getbbox()
    assert alpha_bounds and min(alpha_bounds[:2]) >= 30 and max(alpha_bounds[2:]) <= 226, (name, alpha_bounds)
    report[-1]['sourceBoundsAlpha8'] = visible
normalized.save(SOURCE / 'portal-objects-v2.png')

report.extend(run_path(str(ROOT / 'scripts/prepare-lobby-game-art.py'))['prepare']())
(SOURCE / 'display-manifest.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{len(report)} website assets: {sum(item["bytes"] for item in report):,} bytes total')
