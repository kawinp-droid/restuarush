"""Cut the All Star sheets in art-src/allstar/ (docs/art-request-16-allstar.md) into game pictures.

  python scripts/cut-allstar.py

Sheets: allstar-A..J (.png, .jpg or .jpeg). Cuts only the sheets that are there, so the sets can
arrive one at a time; a missing picture keeps falling back to the normal contest art in the game
(src/core/contest/cast.ts). Writes public/assets/<key>.webp and adds the keys to src/rasterArt.json.
Reuses cut-contest.py's sizing and cell cutting.
"""
import glob
import importlib.util
import json
import os

from PIL import Image, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


cut = load('cut_art', 'cut-art.py')
contest = load('cut_contest', 'cut-contest.py')

SRC = os.path.join(cut.SRC, 'allstar')
CHEFS = ['fr', 'jp', 'th']
CAST = ['as_player', 'as_tm1', 'as_tm2', 'as_tm3', 'as_tm4']
# All Star's own menu, in sheet order (src/core/contest/menu.ts AS_PARTS / AS_DISHES)
PARTS = [
    'bisque', 'cognac_cream', 'puff_lid', 'duxelles', 'beef_fillet', 'truffle_jus',
    'glazed_carrot', 'chervil', 'fondant_cake', 'tuile', 'raspberries', 'edible_flower',
    'otoro', 'yuzu_daikon', 'yuzu_soy', 'garlic_rice', 'wagyu_a5', 'wasabi_butter',
    'shishito', 'kinome', 'mochi', 'kuromitsu', 'kinako_crumble', 'sakura_petal',
    'cucumber_flower', 'khao_tang', 'na_tang', 'riceberry', 'river_prawn', 'tamarind_glaze',
    'grilled_lime', 'thai_basil', 'bua_loy', 'young_coconut', 'pandan_coconut_milk', 'jasmine_flower',
]
DISHES = ['lobster_bisque', 'beef_wellington', 'chocolate_fondant',
          'otoro_carpaccio', 'wagyu_garlic_rice', 'kinako_mochi',
          'khao_tang_na_tang', 'river_prawn_tamarind', 'bua_loy_coconut']

# sheet letter -> (columns, rows, keys row by row)
GRIDS = {
    'B': (3, 3, [f'as_chef_{c}_{m}' for c in CHEFS for m in ('walk', 'idle', 'angry')]),
    'I': (6, 6, [f'comp_{p}' for p in PARTS]),
    'J': (3, 3, [f'dish_{d}' for d in DISHES]),
}
# one row of items split at the green gaps
ROWS = {
    'C': CAST,
    'D': [f'{k}_intro' for k in CAST],
    'G': ['as_trophy', 'as_champion_frame', 'avatar_allstar_champion', 'as_badge'],
    'H': [f'{k}_cook' for k in CAST],
}
# set F as drawn: the two big player poses on the left, the judges 3x2 on the right (clap row, point row)
F_LEFT = ['as_player_trophy', 'as_player_shock']
F_RIGHT = [['as_chef_fr_clap', 'as_chef_jp_clap', 'as_chef_th_clap'], ['as_chef_fr_point', 'as_chef_jp_point', 'as_chef_th_point']]
# set E: 5 backgrounds, 3 on the top row and 2 below, divided by thick green lines
PANELS = [['as_bg_gate', 'as_bg_runway', 'as_bg_spot'], ['as_bg_judges', 'as_bg_ceremony']]
INSET = 6

BIG = ('as_chef_', 'as_player', 'as_tm')


def sheet(letter):
    found = sorted(glob.glob(os.path.join(SRC, f'allstar-{letter}.*')))
    return Image.open(found[0]).convert('RGB') if found else None


def max_side(key):
    if key.startswith(BIG):
        return 520
    if key.startswith('comp_'):
        return 240
    if key in ('as_trophy', 'as_champion_frame', 'avatar_allstar_champion'):
        return 400
    return 360


def save(key, img, manifest):
    m = max_side(key)
    s = min(1.0, m / max(img.size))
    if s < 1:
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=88, method=6)
    manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}


def green_runs(img, axis):
    """Spans (start, end) along `axis` (0 = rows, 1 = columns) that are not green divider lines."""
    px = img.load()
    w, h = img.size
    n, m = (h, w) if axis == 0 else (w, h)
    step = max(1, m // 200)

    def is_green(i, j):
        r, g, b = px[j, i] if axis == 0 else px[i, j]
        return g > 170 and r < 120 and b < 120

    line = [sum(is_green(i, j) for j in range(0, m, step)) / len(range(0, m, step)) > 0.85 for i in range(n)]
    spans, start = [], None
    for i, g in enumerate(line + [True]):
        if not g and start is None:
            start = i
        elif g and start is not None:
            if i - start > n // 8:
                spans.append((start, i))
            start = None
    return spans


def panels(img):
    """Set E's backgrounds, found from its green divider lines: row by row, left to right."""
    out = []
    for y0, y1 in green_runs(img, 0):
        band = img.crop((0, y0, img.width, y1))
        out.append([band.crop((x0 + INSET, INSET, x1 - INSET, band.height - INSET)) for x0, x1 in green_runs(band, 1)])
    return out


def set_f(im):
    """Set F: the two player poses touch (the trophy over the other one's hair) and the judges overlap a
    little, so cut at fractions of the sheet, each at the emptiest column/row near it."""
    rgba = cut.key_out(im)
    w, h = rgba.size
    mid = round(w * 0.488)
    left = cut.split_at(rgba.crop((0, 0, mid, h)), [round(w * 0.233)])
    right = rgba.crop((mid, 0, w, h))
    ra = right.getchannel('A').point(lambda v: 255 if v > 60 else 0).resize((1, h), Image.BOX)
    g = round(h * 0.5)
    y = min(range(g - 120, g + 121), key=lambda yy: ra.getpixel((0, yy)))
    out = list(left)
    for band in (right.crop((0, 0, right.width, y)), right.crop((0, y, right.width, h))):
        out += cut.split_at(band, [round(w * 0.645) - mid, round(w * 0.81) - mid])
    return out


def main():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    done = []
    sprites = {}
    for letter, (cols, rows, keys) in GRIDS.items():
        im = sheet(letter)
        if im is None:
            continue
        for key, img in zip(keys, contest.cells(cut.key_out(im), cols, rows)):
            sprites[key] = img
    for letter, keys in ROWS.items():
        im = sheet(letter)
        if im is None:
            continue
        items = cut.split_columns(cut.key_out(im), min_gap=30, min_w=120)
        if len(items) != len(keys):
            raise SystemExit(f'allstar-{letter}: found {len(items)} items, expected {len(keys)}')
        for key, img in zip(keys, items):
            sprites[key] = img.crop(contest.solid_bbox(img))
    f = sheet('F')
    if f is not None:
        for key, img in zip(F_LEFT + [k for row in F_RIGHT for k in row], set_f(f)):
            sprites[key] = img.crop(contest.solid_bbox(img))
    for key, img in sprites.items():
        save(key, img, manifest)
        done.append(key)

    a = sheet('A')
    if a is not None:
        contest.save_bg('allstar_bg', a, 1920, manifest)
        done.append('allstar_bg')
    e = sheet('E')
    if e is not None:
        found = panels(e)
        # an extra panel row (a spare background) is fine: only the first rows are used
        found = found[:len(PANELS)]
        if [len(r) for r in found] != [len(r) for r in PANELS]:
            raise SystemExit(f'allstar-E: found panels {[len(r) for r in found]}, expected {[len(r) for r in PANELS]}')
        for keys, imgs in zip(PANELS, found):
            for key, img in zip(keys, imgs):
                contest.save_bg(key, img, 1300, manifest)
                done.append(key)
        # the champion's moment frozen: the ceremony stage dimmed, the gold frame in front (as cut_bg_frame)
        frame_src = sprites.get('as_champion_frame')
        if frame_src is None and os.path.exists(os.path.join(cut.OUT, 'as_champion_frame.webp')):
            frame_src = Image.open(os.path.join(cut.OUT, 'as_champion_frame.webp')).convert('RGBA')
        if frame_src is not None:
            cer = found[1][1]
            back = cer.resize((1300, round(cer.height * 1300 / cer.width)), Image.LANCZOS)
            back = ImageEnhance.Brightness(back.filter(ImageFilter.GaussianBlur(6))).enhance(0.55).convert('RGBA')
            s = back.height * 0.8 / frame_src.height
            fr = frame_src.resize((round(frame_src.width * s), round(frame_src.height * s)), Image.LANCZOS)
            back.alpha_composite(fr, ((back.width - fr.width) // 2, (back.height - fr.height) // 2))
            contest.save_bg('as_bg_frame', back, 1300, manifest)
            done.append('as_bg_frame')

    with open(cut.MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    print(f'{len(done)} All Star pictures written' + (f': {", ".join(done)}' if done else ' (no sheets in art-src/allstar yet)'))


if __name__ == '__main__':
    main()
