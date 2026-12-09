"""Cut the chef-contest sheets in art-src/contest/ (docs/art-request-12) into game pictures.

  python scripts/cut-contest.py

One sheet per set. Writes public/assets/<key>.webp and adds the keys to src/rasterArt.json
(other keys there are left as they are). Uses the green-screen keying of cut-art.py.
"""
import importlib.util
import json
import os

from PIL import Image, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cut_art', os.path.join(HERE, 'cut-art.py'))
cut = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cut)

SRC = os.path.join(cut.SRC, 'contest')
CHEFS = ['fr', 'jp', 'th']
PARTS = [
    'pumpkin_puree', 'cream', 'crouton', 'mash', 'steak', 'wine_sauce',
    'asparagus', 'microgreens', 'custard', 'caramel_top', 'berries', 'mint',
    'tuna', 'avocado', 'ponzu', 'rice', 'salmon', 'miso_glaze',
    'pickles', 'shiso', 'pannacotta', 'matcha_sauce', 'red_bean', 'gold_leaf',
    'betel_leaf', 'toasted_coconut', 'miang_sauce', 'potato', 'lamb', 'massaman',
    'shallots', 'peanuts', 'sticky_rice', 'mango', 'coconut_cream', 'mung_bean',
]
DISHES = ['pumpkin_soup', 'wine_steak', 'creme_brulee', 'tuna_tartare', 'miso_salmon', 'matcha_pannacotta',
          'miang_kham', 'lamb_massaman', 'mango_sticky_rice']

# sheet -> (columns, rows, keys row by row; None = not used)
GRIDS = {
    'set-B.jpeg': (3, 3, [f'chef_{c}_{m}' for c in CHEFS for m in ('walk', 'idle', 'angry')]),
    # the pose sheet came as 7×3; the five contestants are picked from their standing poses
    'set-C-pose-sheet.jpeg': (7, 3, ['contest_player', None, None, None, None, None, None,
                                     'tm1', None, None, 'tm2', None, None, None,
                                     'tm4', 'tm3', None, None, None, None, None]),
    'set-E.jpeg': (6, 6, [f'comp_{p}' for p in PARTS]),
    'set-F.jpeg': (3, 3, [f'dish_{d}' for d in DISHES]),
    'set-I.jpeg': (4, 2, ['cut_player_trophy', 'cut_player_shock', 'cut_chef_fr_clap', 'cut_chef_jp_clap',
                          'cut_chef_th_clap', 'cut_chef_fr_point', 'cut_chef_jp_point', 'cut_chef_th_point']),
}
# sheets with one row of items split at the green gaps
ROWS = {
    'set-D.jpeg': ['station_protein', 'station_sauce', 'station_veg', 'station_pastry', 'contest_plate'],
    'set-G.jpeg': ['hat', 'trophy', 'champion_frame', 'avatar_contest_champion'],
    # docs/art-request-13
    'set-K.png': ['dish_mystery'],
    'set-L.png': ['contest_player_cook', 'tm1_cook', 'tm2_cook', 'tm3_cook', 'tm4_cook'],
}
# wide strips kept at full game width
STRIPS = {'set-J.png': 'contest_counter'}
# cutscene backgrounds: panel boxes on set-H (found from its green borders); panel 3 is a spare
PANELS = {
    'cut_bg_door': (38, 26, 939, 593),
    'cut_bg_lineup': (994, 26, 2363, 593),
    'cut_bg_stage': (1219, 634, 2363, 1082),
    'cut_bg_spotlight': (25, 1115, 1181, 1749),
    'cut_bg_ceremony': (1220, 1115, 2376, 1749),
}
INSET = 6  # px trimmed off each panel edge (green bleed)

FIGURES = ('chef_', 'tm', 'contest_player', 'cut_player', 'cut_chef')


def max_side(key):
    if key.startswith(FIGURES):
        return 520
    if key.startswith('comp_'):
        return 240
    if key in ('champion_frame', 'avatar_contest_champion', 'trophy'):
        return 400
    return 360


def solid_bbox(img):
    """Box of the solid parts, ignoring faint specks the keying leaves behind."""
    a = img.getchannel('A').point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    return a.getbbox()


def cells(rgba, cols, rows):
    w, h = rgba.size
    for r in range(rows):
        for c in range(cols):
            cell = rgba.crop((w * c // cols, h * r // rows, w * (c + 1) // cols, h * (r + 1) // rows))
            yield cell.crop(solid_bbox(cell))


def save(key, img, manifest, quality=88):
    m = max_side(key)
    s = min(1.0, m / max(img.size))
    if s < 1:
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=quality, method=6)
    manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}


def save_bg(key, img, width, manifest):
    img = img.convert('RGB')
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=84, method=6)
    manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}


def main():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    sprites = {}
    for name, (cols, rows, keys) in GRIDS.items():
        rgba = cut.key_out(Image.open(os.path.join(SRC, name)).convert('RGB'))
        for key, img in zip(keys, cells(rgba, cols, rows)):
            if key:
                sprites[key] = img
    for name, keys in ROWS.items():
        rgba = cut.key_out(Image.open(os.path.join(SRC, name)).convert('RGB'))
        items = cut.split_columns(rgba, min_gap=30, min_w=120)
        if len(items) != len(keys):
            raise SystemExit(f'{name}: found {len(items)} items, expected {len(keys)}')
        for key, img in zip(keys, items):
            sprites[key] = img.crop(solid_bbox(img))
    for key, img in sprites.items():
        save(key, img, manifest)
    for name, key in STRIPS.items():
        rgba = cut.key_out(Image.open(os.path.join(SRC, name)).convert('RGB'))
        img = rgba.crop(solid_bbox(rgba))
        img = img.resize((1920, round(img.height * 1920 / img.width)), Image.LANCZOS)
        img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=88, method=6)
        manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}

    save_bg('contest_bg', Image.open(os.path.join(SRC, 'set-A.jpeg')), 1920, manifest)
    sheet = Image.open(os.path.join(SRC, 'set-H.jpeg')).convert('RGB')
    panels = {}
    for key, (x0, y0, x1, y1) in PANELS.items():
        panels[key] = sheet.crop((x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET))
        save_bg(key, panels[key], 1300, manifest)
    # the champion's moment frozen: the ceremony stage, dimmed and soft, with the gold frame in front
    back = panels['cut_bg_ceremony'].resize((1300, round(panels['cut_bg_ceremony'].height * 1300 / panels['cut_bg_ceremony'].width)), Image.LANCZOS)
    back = ImageEnhance.Brightness(back.filter(ImageFilter.GaussianBlur(6))).enhance(0.55).convert('RGBA')
    frame = sprites['champion_frame']
    s = back.height * 0.8 / frame.height
    frame = frame.resize((round(frame.width * s), round(frame.height * s)), Image.LANCZOS)
    back.alpha_composite(frame, ((back.width - frame.width) // 2, (back.height - frame.height) // 2))
    save_bg('cut_bg_frame', back, 1300, manifest)

    with open(cut.MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    print(f'{len(sprites) + 7 + len(STRIPS)} contest pictures written')


if __name__ == '__main__':
    main()
