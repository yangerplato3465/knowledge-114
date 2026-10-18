"""固定格加工；不重畫角色，不依各幀外框裁切。於專案根目錄執行。"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'docs/world/art/detective/midnight-museum'
OUT = ROOT / 'assets/images/detective/midnight-museum'
MANIFEST = ART / 'manifest.json'


def remove_key(image):
    image = image.convert('RGBA')
    pixels = []
    for r, g, b, a in image.get_flattened_data():
        # 飽和綠底與暖色／紫色／青色服裝分離；只處理帶有綠底的邊緣像素。
        spill = max(0, g - max(r, b))
        if g > 140 and spill > 45:
            opacity = max(0, min(255, round((1 - spill / 220) * 255)))
            if spill > 160:
                opacity = 0
            if opacity:
                g = min(g, max(r, b))
            a = min(a, opacity)
        pixels.append((r, g, b, a))
    image.putdata(pixels)
    # 綠幕反鋸齒邊緣只做去溢色；不改角色內部的青色衣服或綠色葉片。
    edge_alpha = image.getchannel('A').filter(ImageFilter.MinFilter(3))
    cleaned = []
    for (r, g, b, a), inner in zip(image.get_flattened_data(), edge_alpha.get_flattened_data()):
        if a and inner < 32 and g > max(r, b) + 8:
            g = max(r, b)
        cleaned.append((r, g, b, a))
    image.putdata(cleaned)
    return image


def export_sequence(key, spec):
    raw = Image.open(ROOT / spec['source']).convert('RGBA')
    assert raw.size == tuple(spec['source_size'])
    if spec.get('chroma_key'):
        raw = remove_key(raw)
    if spec.get('normalized_size'):
        raw = raw.resize(tuple(spec['normalized_size']), Image.Resampling.LANCZOS)
    cols, rows = spec['grid']
    cell_size = spec.get('runtime_cell', 512)
    sw, sh = raw.width // cols, raw.height // rows
    offset_x, offset_y = spec.get('source_offset', [0, 0])
    assert raw.width % cols == 0 and raw.height % rows == 0
    sheet = Image.new('RGBA', (cols * cell_size, rows * cell_size))
    report, frames = [], {}
    contact = Image.new('RGB', (cols * 300, rows * 300), '#313143')
    preview = []
    for index, timing in enumerate(spec['durations_ms']):
        column, row = index % cols, index // cols
        cell = raw.crop((column * sw + offset_x, row * sh + offset_y,
                         (column + 1) * sw + offset_x, (row + 1) * sh + offset_y))
        frame = Image.new('RGBA', (cell_size, cell_size))
        # 整組共用相同縮放。腳底／燈座的定位點來自人工逐幀量測，非外框自動裁切。
        scale = spec['scale']
        small = cell.resize((round(sw * scale), round(sh * scale)), Image.Resampling.LANCZOS)
        root_x, root_y = spec['source_roots'][index]
        target_x, target_y = spec['anchor_px']
        dx, dy = round(target_x - root_x * scale), round(target_y - root_y * scale)
        # 登錄點不同可移出空白區；任何有內容的像素都必須完整留在512格內。
        content = small.getchannel('A').getbbox()
        assert content and content[0] + dx >= 0 and content[1] + dy >= 0 and content[2] + dx <= cell_size and content[3] + dy <= cell_size
        frame.alpha_composite(small, (dx, dy))
        # 消除濾波造成的幾乎透明 RGB 殘點；保留正常柔邊。
        alpha = frame.getchannel('A').point(lambda value: 0 if value < 8 else value)
        frame.putalpha(alpha)
        bounds = alpha.getbbox()
        assert bounds and min(bounds[0], bounds[1], cell_size - bounds[2], cell_size - bounds[3]) >= 32, (key, index, bounds)
        sheet.alpha_composite(frame, (column * cell_size, row * cell_size))
        name = f'midnight-{key}-{index}'
        frames[name] = {'frame': {'x': column * cell_size, 'y': row * cell_size, 'w': cell_size, 'h': cell_size},
                        'rotated': False, 'trimmed': False, 'sourceSize': {'w': cell_size, 'h': cell_size},
                        'spriteSourceSize': {'x': 0, 'y': 0, 'w': cell_size, 'h': cell_size}, 'duration': timing}
        report.append({'index': index, 'alpha_bounds': bounds, 'safe_padding': min(bounds[0], bounds[1], cell_size - bounds[2], cell_size - bounds[3])})
        tile = Image.new('RGBA', (300, 300), '#313143')
        tile.alpha_composite(frame.resize((300, 300), Image.Resampling.LANCZOS))
        contact.paste(tile.convert('RGB'), (column * 300, row * 300))
        preview.append(tile.convert('RGB'))
    sheet.save(OUT / f'{key}.webp', lossless=True, method=6)
    data = {'frames': frames, 'animations': {'play': list(frames)},
            'meta': {'image': f'{key}.webp', 'size': {'w': sheet.width, 'h': sheet.height}, 'scale': '1'}}
    (OUT / f'{key}.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    # 預覽是加工檢查用，不隨網站發布，也不是第二份原稿。
    target = ROOT / '.art-output/midnight-museum'
    target.mkdir(parents=True, exist_ok=True)
    contact.save(target / f'{key}-contact.png')
    for i in range(len(preview)):
        sheet.crop((i % cols * cell_size, i // cols * cell_size, (i % cols + 1) * cell_size, (i // cols + 1) * cell_size)).save(target / f'{key}-{i}.png')
    if key != 'props':
        preview[0].save(target / f'{key}.gif', save_all=True, append_images=preview[1:], duration=spec['durations_ms'], loop=0)
    return report


def export_layers():
    """從原圖分離前景與燈罩，不重畫材質；座標保持與背景完全一致。"""
    hall = Image.open(ART / 'hall-source-v1.png').convert('RGBA')
    polygons = {
        'cabinet-front': [
            [(430, 484), (1060, 484), (1060, 510), (430, 510)],
            [(443, 383), (1049, 383), (1049, 402), (443, 402)],
            [(444, 390), (466, 390), (466, 488), (444, 488)],
            [(1028, 390), (1049, 390), (1049, 488), (1028, 488)],
        ],
        'trolley-front': [
            [(1109, 431), (1239, 455), (1358, 435), (1358, 478), (1236, 495), (1109, 470)],
        ],
    }
    for name, shapes in polygons.items():
        mask = Image.new('L', hall.size)
        draw = ImageDraw.Draw(mask)
        for polygon in shapes:
            draw.polygon(polygon, fill=255)
        layer = hall.copy(); layer.putalpha(mask)
        layer.save(OUT / f'{name}.webp', lossless=True, method=6)
    # 兩個512格使用同一原幀，燈座不動；上蓋圍繞接縫旋轉，不輪播不同形狀的燈。
    lamp = Image.open(OUT / 'lamp-tilt.webp').convert('RGBA').crop((0, 0, 512, 512))
    parts = Image.new('RGBA', (1024, 512)); metadata = {}
    for i, (name, bounds) in enumerate([('base', (0, 184, 512, 512)), ('hood', (0, 0, 512, 191))]):
        part = Image.new('RGBA', (512, 512)); part.paste(lamp.crop(bounds), bounds[:2])
        parts.alpha_composite(part, (i * 512, 0))
        metadata[name] = {'frame': {'x': i * 512, 'y': 0, 'w': 512, 'h': 512}, 'rotated': False, 'trimmed': False,
                          'sourceSize': {'w': 512, 'h': 512}, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': 512, 'h': 512}}
    parts.save(OUT / 'lamp-parts.webp', lossless=True, method=6)
    (OUT / 'lamp-parts.json').write_text(json.dumps({'frames': metadata, 'meta': {'image': 'lamp-parts.webp', 'size': {'w': 1024, 'h': 512}, 'scale': '1'}}, indent=2) + '\n')
    leaf = Image.open(ROOT / 'docs/world/art/characters/lumi/visitor-rabbit-dew-v2.png').convert('RGBA')
    mask = Image.new('L', leaf.size)
    ImageDraw.Draw(mask).polygon([(438, 545), (461, 533), (482, 532), (512, 540), (540, 557), (559, 582), (582, 614),
                                 (559, 606), (530, 595), (502, 583), (475, 579), (448, 579)], fill=255)
    # 套用原有透明度，不把葉外透明區改成實色。
    leaf.putalpha(ImageChops.multiply(leaf.getchannel('A'), mask))
    leaf.crop((422, 516, 598, 634)).save(OUT / 'dew-leaf.webp', lossless=True, method=6)


def export_cast(manifest):
    """全身圖保留完整畫布；頭像用各自的臉部取景，不共用背景偏移。"""
    metadata, review = {}, {}
    for key, spec in manifest['cast'].items():
        original = Image.open(ROOT / spec['source']).convert('RGBA')
        assert original.getchannel('A').getextrema()[0] == 0, (key, 'background must be transparent')
        image = original.resize((1024, 1024), Image.Resampling.LANCZOS)
        image.save(OUT / f'cast-{key}.webp', lossless=True, method=6)
        alpha = image.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
        bounds = alpha.getbbox()
        assert bounds and min(bounds[0], bounds[1], 1024 - bounds[2], 1024 - bounds[3]) >= 32, (key, bounds)
        # 量測腳掌接觸位置，沒有按輪廓裁切原畫，也不把透明外框當腳底。
        bottom = bounds[3]
        feet = alpha.crop((0, bottom - 10, 1024, bottom)).getbbox()
        root = [(feet[0] + feet[2]) / 2, bottom]
        if 'foot_x' in spec:
            root[0] = round(spec['foot_x'] / original.width * 1024 * 2) / 2
        metadata[key] = {'file': f'cast-{key}.webp', 'size': 1024, 'top': bounds[1], 'root': root, 'height': spec['height']}
        box = spec['portrait_box']
        assert box[2] - box[0] == box[3] - box[1] and min(box) >= 0 and box[2] <= original.width and box[3] <= original.height
        portrait = original.crop(tuple(box)).resize((512, 512), Image.Resampling.LANCZOS)
        portrait.save(OUT / f'portrait-{key}.webp', lossless=True, method=6)
        review[key] = {'source_size': original.size, 'runtime_size': image.size, 'bounds_alpha128': bounds,
                       'foot': root, 'portrait_box': box, 'portrait_size': [512, 512]}
    source = '/** 由 prepare-midnight-museum.py 從角色原圖產生；勿手改。 */\nexport const CAST_ART = ' + json.dumps(metadata, ensure_ascii=False, indent=2) + ' as const;\n'
    (ROOT / 'src/games/detective-new/art-metadata.ts').write_text(source, encoding='utf-8')
    return review


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    for key, source in manifest['backgrounds'].items():
        image = Image.open(ROOT / source).convert('RGB')
        assert image.size == (1536, 1024)
        image.save(OUT / f'{key}.webp', quality=94, method=6)
    checks = {key: export_sequence(key, spec) for key, spec in manifest['sheets'].items()}
    export_layers()
    manifest['processing']['cast_integrity'] = export_cast(manifest)
    manifest['processing']['frame_integrity'] = checks
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(checks, ensure_ascii=False))


if __name__ == '__main__':
    main()
