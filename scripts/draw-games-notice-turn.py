"""Pack the AutoSprite ZIP export into the games notice atlas at half scale."""

import argparse
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SPEC = json.loads((ROOT / 'src/app/notice-turn.json').read_text(encoding='utf-8'))
FRAME_WIDTH, FRAME_HEIGHT = SPEC['frameSize']
FRAME_SIZE = (FRAME_WIDTH, FRAME_HEIGHT)
SOURCE_PAPER_ORIGIN = (36, 114)
SOURCE_SCALE = 2


def read_frames(export):
    with ZipFile(export) as archive:
        png, = (name for name in archive.namelist() if name.endswith('.png'))
        atlas, = (name for name in archive.namelist() if name.endswith('-atlas.json'))
        sheet = Image.open(BytesIO(archive.read(png))).convert('RGBA')
        entries = json.loads(archive.read(atlas))['frames']

    reference = None
    for index in SPEC['sourceFrames']:
        entry = entries[str(index)]
        x, y, w, h = (entry[field] for field in ('x', 'y', 'w', 'h'))
        assert (w, h) == (512, 512), entry
        frame = sheet.crop((x, y, x + w, y + h))
        # Ignore the nearly invisible fringe left by automatic background removal.
        frame.putalpha(frame.getchannel('A').point(lambda value: 0 if value < 12 else value))
        bounds = frame.getbbox()
        assert bounds, index
        left, top, right, _ = bounds
        reference = reference or (left, top, right - left)
        ref_left, ref_top, ref_width = reference
        anchor_x, anchor_y = (
            origin + (edge - source_origin) / SOURCE_SCALE
            for origin, edge, source_origin in zip(SPEC['paperOrigin'], (ref_left, ref_top), SOURCE_PAPER_ORIGIN)
        )
        # Keep the fixed upper-left anchor and undo the generator's zoom before release.
        sampling_scale = SOURCE_SCALE * max(1, (right - left) / ref_width)
        registered = frame.transform(FRAME_SIZE, Image.Transform.AFFINE, (
            sampling_scale, 0, left - anchor_x * sampling_scale,
            0, sampling_scale, top - anchor_y * sampling_scale,
        ), Image.Resampling.NEAREST)
        registered_bounds = registered.getbbox()
        assert registered_bounds and registered_bounds[2] - registered_bounds[0] <= ref_width / SOURCE_SCALE + 1, index
        yield registered


def release_frame(paper, pose):
    sx, sy = pose['scale']
    dx, dy = pose['offset']
    x, y = SPEC['paperOrigin']
    # Foreshorten the loose paper as it lifts toward the upper-left anchor.
    frame = paper.transform(paper.size, Image.Transform.AFFINE, (
        1 / sx, 0, x - (x + dx) / sx,
        0, 1 / sy, y - (y + dy) / sy,
    ), Image.Resampling.NEAREST)
    frame.putalpha(frame.getchannel('A').point(lambda alpha: round(alpha * pose['opacity'])))
    return frame


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export', type=Path, help='AutoSprite Everything ZIP export')
    source_frames = list(read_frames(parser.parse_args().export))
    release = [release_frame(source_frames[-1], pose) for pose in SPEC['release']]
    frames = [*source_frames, *release, Image.new('RGBA', FRAME_SIZE)]
    columns, rows = SPEC['grid']
    atlas = Image.new('RGBA', (columns * FRAME_WIDTH, rows * FRAME_HEIGHT))
    assert len(frames) == columns * rows
    for index, frame in enumerate(frames):
        bounds = frame.getbbox()
        if index == len(frames) - 1:
            assert bounds is None, index
        else:
            assert bounds, index
            left, top, right, bottom = bounds
            assert min(left, top, FRAME_WIDTH - right, FRAME_HEIGHT - bottom) >= SPEC['safePadding'], (index, bounds)
        row, column = divmod(index, columns)
        atlas.paste(frame, (column * FRAME_WIDTH, row * FRAME_HEIGHT))
    atlas.save(ROOT / 'docs/world/art/site/lobby-games-paper-turn-v1.png', optimize=True)


if __name__ == '__main__':
    main()
