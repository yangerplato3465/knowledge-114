"""Build the notice font: python scripts/prepare-guild-font.py Iansui-Regular.ttf."""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


def subset_font(font, text):
    options = subset.Options()
    options.name_IDs = ['*']
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)


def save_font(font, directory):
    # Name the derivative independently of the original OFL font.
    for record in font['name'].names:
        if record.nameID in (1, 3, 4, 6, 16):
            record.string = 'GuildLettering-Regular' if record.nameID == 6 else 'Guild Lettering'
    font.flavor = 'woff'
    font.save(directory / 'guild-lettering.woff')


def main():
    root = Path(__file__).resolve().parents[1]
    directory = root / 'assets/fonts/site'
    text = (root / 'src/app/App.tsx').read_text(encoding='utf-8')
    with TTFont(sys.argv[1], recalcTimestamp=False) as font:
        subset_font(font, text)
        save_font(font, directory)


if __name__ == '__main__':
    main()
