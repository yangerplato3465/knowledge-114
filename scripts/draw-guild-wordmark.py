"""Render the Fraktur and Traditional Chinese lettering for the lobby sign."""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SIZE = (982, 110)
FRAKTUR = '𝔄𝔫𝔦𝔱𝔞'
HANZI = '老師 冒險者公會'


def lettering(text, source, points, stroke=0):
    font = ImageFont.truetype(source, points, layout_engine=ImageFont.Layout.BASIC)
    left, top, right, bottom = font.getbbox(text, stroke_width=stroke)
    mask = Image.new('L', (right - left, bottom - top))
    ImageDraw.Draw(mask).text((-left, -top), text, fill=255, font=font,
                             stroke_width=stroke, stroke_fill=255)
    return mask.crop(mask.getbbox())


def main():
    english = lettering(FRAKTUR, sys.argv[1], 118, stroke=1)
    chinese = lettering(HANZI, sys.argv[2], 104, stroke=2)
    gap = 16
    line = Image.new('L', (english.width + gap + chinese.width, max(english.height, chinese.height)))
    line.paste(english, (0, (line.height - english.height) // 2))
    line.paste(chinese, (english.width + gap, (line.height - chinese.height) // 2))
    line.thumbnail((SIZE[0] - 24, SIZE[1] - 16), Image.Resampling.LANCZOS)
    alpha = Image.new('L', SIZE)
    alpha.paste(line, ((SIZE[0] - line.width) // 2, (SIZE[1] - line.height) // 2))
    art = Image.new('RGBA', SIZE, '#000000')
    art.putalpha(alpha)
    root = Path(__file__).resolve().parents[1]
    art.save(root / 'docs/world/art/site/lobby-guild-inscription-v2.png', optimize=True)


if __name__ == '__main__':
    main()
