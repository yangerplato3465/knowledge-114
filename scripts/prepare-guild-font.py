"""Build WOFF2 notice fonts with fonttools and brotli: python scripts/prepare-guild-font.py Iansui-Regular.ttf [AbbrFesFont.ttf]."""

import sys
from pathlib import Path
from re import findall

from fontTools import subset
from fontTools.ttLib import TTFont


def subset_font(font, text, *, keep_substitutions=True):
    options = subset.Options()
    options.name_IDs = ['*']
    if not keep_substitutions:
        options.drop_tables += ['GSUB']
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)


def save_font(font, directory, family):
    # Name the derivative independently of the original OFL font.
    for record in font['name'].names:
        if record.nameID in (1, 3, 4, 6, 16):
            record.string = family.replace(' ', '') + '-Regular' if record.nameID == 6 else family
    font.flavor = 'woff2'
    font.save(directory / (family.lower().replace(' ', '-') + '.woff2'))


def main():
    root = Path(__file__).resolve().parents[1]
    directory = root / 'assets/fonts/site'
    text = (root / 'src/app/App.tsx').read_text(encoding='utf-8')
    with TTFont(sys.argv[1], recalcTimestamp=False) as font:
        subset_font(font, text)
        save_font(font, directory, 'Guild Lettering')
    if len(sys.argv) > 2:
        titles = findall(r"name:\s*'([^']+)'|id=\"lobby-label-world\"[^>]*>([^<]+)", text)
        entries = '\n'.join((root / f'src/content/{category}Entrances.ts').read_text(encoding='utf-8')
                            for category in ('game', 'science'))
        menu = (root / 'src/app/LobbyShelf.tsx').read_text(encoding='utf-8')
        card_titles = findall(r"title:\s*'([^']+)'", entries)
        menu_labels = findall(r'[\u3400-\u9fff]+', menu)
        heading_text = ''.join([*(left + right for left, right in titles), *card_titles, *menu_labels])
        with TTFont(sys.argv[2], recalcTimestamp=False) as font:
            # Keep full navigation labels even when the upstream face defines abbreviations.
            subset_font(font, heading_text, keep_substitutions=False)
            save_font(font, directory, 'Guild Handwriting')


if __name__ == '__main__':
    main()
