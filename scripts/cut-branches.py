"""Cut the branch sheets in art-src/branches/ (v0.6.0) into game pictures.

  python scripts/cut-branches.py

Writes public/assets/<key>.webp and adds the keys to src/rasterArt.json (other keys there are left
as they are). Uses the green-screen keying of cut-art.py; the sheets are .jpeg, so the key's soft
edge absorbs the slightly-off greens. Part and dish ids follow src/core/branch/data.ts in sheet
order (tests/view/branchArt.test.ts checks they match).
"""
import importlib.util
import json
import os

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cut_art', os.path.join(HERE, 'cut-art.py'))
cut = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cut)

SRC = os.path.join(cut.SRC, 'branches')
BRANCHES = ['beach', 'kyoto', 'rooftop', 'amphawa']
MOODS = ['happy', 'wait1', 'wait2', 'angry']

PARTS = {
    'beach': ['shrimp_raw', 'grilled_shrimp', 'squid_raw', 'grilled_squid', 'seafood_sauce', 'fried_fish', 'fries', 'tartar_lemon',
              'mango', 'strawberry', 'coconut', 'cup', 'waffle_cone', 'softserve_vanilla', 'softserve_thaitea', 'sprinkles_cherry'],
    'kyoto': ['ramen_noodles', 'chashu', 'egg_half', 'nori_scallion', 'octopus_diced', 'takoyaki_balls', 'takoyaki_sauce', 'katsuobushi',
              'eel_raw', 'eel_grilled', 'rice', 'chicken_skewer_raw', 'yakitori_grilled', 'matcha_bowl', 'tea_cup', 'dango'],
    'rooftop': ['wagyu_raw', 'wagyu_seared', 'rosemary_garlic', 'asparagus', 'lobster_raw', 'lobster_baked', 'cheese_grated', 'lemon',
                'pasta', 'truffle', 'cream_sauce', 'cocktail_glass', 'red_syrup', 'blue_syrup', 'lava_cake', 'gold_berry'],
    'amphawa': ['noodles', 'pork_meatball', 'morning_glory', 'pork_cracklings', 'oysters_mussels', 'blood_cockles', 'shrimp', 'seafood_sauce',
                'pork_skewers', 'satay_sauce', 'thai_herbs', 'lod_chong', 'coconut_milk', 'scallion_corn', 'sticky_rice', 'khanom_krok'],
}
DISHES = {
    'beach': ['grilled_seafood', 'fish_chips', 'seafood_platter', 'mango_smoothie', 'strawberry_smoothie', 'coconut_shake',
              'vanilla_softserve', 'thaitea_softserve', 'tropical_sundae'],
    'kyoto': ['tonkotsu_ramen', 'shoyu_ramen', 'miso_ramen', 'takoyaki', 'unadon', 'yakitori', 'matcha', 'hojicha_latte', 'tricolor_dango'],
    'rooftop': ['wagyu_steak', 'fillet_mash', 'surf_turf', 'lobster_thermidor', 'truffle_pasta', 'caviar_scallops', 'rose_mocktail',
                'blue_mocktail', 'lava_cake'],
    'amphawa': ['boat_noodles', 'hoi_tod', 'pad_thai', 'moo_satay', 'hoi_klang_pao', 'tom_yum_goong', 'lod_chong', 'khanom_krok',
                'coconut_dessert'],
}
BG = {'beach': 'bg_kitchen_beach_day.jpeg', 'kyoto': 'bg_kyoto_izakaya.jpeg', 'rooftop': 'bg_skyline_rooftop.jpeg', 'amphawa': 'bg_amphawa_market.jpeg'}
STATION_COUNT = {'beach': 5, 'kyoto': 4, 'rooftop': 4, 'amphawa': 6}


def max_side(key):
    if key.startswith('cut_player_'):
        return 560
    if '_cust_' in key:
        return 300
    if '_station_' in key:
        return 460
    if '_machine_' in key:
        return 460
    if '_tray_' in key or '_bin_' in key or key == 'br_ice_bucket':
        return 280
    if '_boat_' in key or '_guest_' in key or '_boss_' in key:
        return 1200
    return 240


def solid_bbox(img):
    """Box of the solid parts, ignoring faint specks the keying leaves behind."""
    a = img.getchannel('A').point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    return a.getbbox()


def main_block(img, gap=6):
    """Keep the tallest run of filled rows: drops slivers of the next row's hats or plates."""
    a = img.getchannel('A').point(lambda v: 255 if v > 60 else 0)
    w, h = a.size
    prof = a.resize((1, h), Image.BOX)
    on = [prof.getpixel((0, y)) > 1 for y in range(h)]
    runs, start, end, off = [], None, 0, 0
    for y, v in enumerate(on + [False] * (gap + 1)):
        if v:
            start = y if start is None else start
            end, off = y, 0
        elif start is not None:
            off += 1
            if off > gap:
                runs.append((start, end + 1))
                start = None
    if not runs:
        return img
    y0, y1 = max(runs, key=lambda r: r[1] - r[0])
    band = img.crop((0, y0, w, y1))
    return band.crop(solid_bbox(band))


def cells(rgba, cols, rows):
    w, h = rgba.size
    for r in range(rows):
        for c in range(cols):
            cell = rgba.crop((w * c // cols, h * r // rows, w * (c + 1) // cols, h * (r + 1) // rows))
            yield main_block(cell.crop(solid_bbox(cell)))


def people(rgba):
    """Customer sheets: four rows of one person each, four moods across. People do not sit on an
    even grid, so each row is split at the gaps between them."""
    w, h = rgba.size
    out = []
    for r in range(4):
        row = main_block(rgba.crop((0, h * r // 4, w, h * (r + 1) // 4)))
        got = [main_block(x) for x in cut.split_columns(row, min_gap=12, min_w=120)]
        if len(got) != 4:
            raise SystemExit(f'customer row {r}: found {len(got)} people, expected 4')
        out += got
    return out


def split_rows(rgba, min_gap=24, min_h=60):
    t = rgba.transpose(Image.Transpose.ROTATE_90)
    # columns of the rotated sheet are its rows, from the bottom up
    parts = cut.split_columns(t, min_gap=min_gap, min_w=min_h)
    return [p.transpose(Image.Transpose.ROTATE_270) for p in reversed(parts)]


# Station sheets whose machines touch or stack: boxes (source px) measured on the sheets, in
# picture order. Kyoto's four stand apart and are split at the green gaps.
STATION_BOXES = {
    # counter, grill (stands on top of the fryer), fryer, blender cabinet, soft-serve machine
    'beach': [(40, 260, 975, 1560), (980, 260, 1460, 860), (1072, 888, 1448, 1560), (1496, 260, 1936, 1552), (1988, 272, 2360, 1560)],
    # steak grill with its hood, oven, pasta stove, mocktail bar
    'rooftop': [(20, 260, 600, 1560), (608, 440, 1120, 1552), (1140, 288, 1708, 1560), (1752, 300, 2360, 1560)],
    # two rows: boiler, gas grill, charcoal / griddle-and-fryer, fryer, dessert cabinet
    'amphawa': [(40, 260, 880, 860), (992, 260, 1472, 860), (1600, 260, 2360, 740), (40, 920, 980, 1568), (1080, 900, 1480, 1560), (1488, 712, 2360, 1568)],
}


def stations(b, rgba):
    if b in STATION_BOXES:
        out = [rgba.crop(box) for box in STATION_BOXES[b]]
    else:
        out = cut.split_columns(rgba, min_gap=30, min_w=120)
    return [x.crop(solid_bbox(x)) for x in out]


def no_slivers(img):
    """Drops scraps of the neighbouring picture left along the edge of a cut-out dish."""
    import numpy as np
    from scipy import ndimage as nd
    a = np.array(img.convert('RGBA'))
    lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=n + 1)[1:]
    for i, (ys, xs) in enumerate(nd.find_objects(lab)):
        edge = ys.start <= 2 or xs.start <= 2 or ys.stop >= a.shape[0] - 2 or xs.stop >= a.shape[1] - 2
        if edge and size[i] < size.max() * 0.03:
            a[lab == i + 1] = 0
    out = Image.fromarray(a)
    return out.crop(out.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())


def save(key, img, manifest, quality=86):
    m = max_side(key)
    s = min(1.0, m / max(img.size))
    if s < 1:
        img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=quality, method=6)
    manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}


def save_bg(key, img, width, manifest):
    img = img.convert('RGB')
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(os.path.join(cut.OUT, f'{key}.webp'), 'WEBP', quality=82, method=6)
    manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}


def panels(path):
    """The four pictures of a 2×2 sheet split by green lines: each quadrant's non-green box, inset a little."""
    im = Image.open(path).convert('RGB')
    ge = cut.green_excess(im).point(lambda v: 0 if v > 60 else 255)
    w, h = im.size
    out = []
    for r in range(2):
        for c in range(2):
            box = (w * c // 2, h * r // 2, w * (c + 1) // 2, h * (r + 1) // 2)
            bb = ge.crop(box).filter(ImageFilter.MinFilter(9)).getbbox()
            x0, y0, x1, y1 = bb
            out.append(im.crop((box[0] + x0 + 6, box[1] + y0 + 6, box[0] + x1 - 6, box[1] + y1 - 6)))
    return out


def load(b, name):
    return cut.key_out(Image.open(os.path.join(SRC, f'branch_{b}', name)).convert('RGB'))


def main():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    n = 0
    for b in BRANCHES:
        sprites = {}
        for key, img in zip([f'br_{b}_part_{p}' for p in PARTS[b]], cells(load(b, f'{b}_ingredients.jpeg'), 4, 4)):
            sprites[key] = img
        for key, img in zip([f'br_{b}_dish_{d}' for d in DISHES[b]], cells(load(b, f'{b}_menu_items.jpeg'), 3, 3)):
            sprites[key] = img
        custs = [f'br_{b}_cust_{p}_{m}' for p in range(1, 5) for m in MOODS]
        for key, img in zip(custs, people(load(b, f'{b}_customers.jpeg'))):
            sprites[key] = img
        st = stations(b, load(b, f'{b}_stations.jpeg'))
        if len(st) != STATION_COUNT[b]:
            raise SystemExit(f'{b} stations: found {len(st)}, expected {STATION_COUNT[b]}')
        for i, img in enumerate(st):
            sprites[f'br_{b}_station_{i}'] = img
        trays = cut.split_columns(load(b, f'{b}_trays.jpeg'), min_gap=20, min_w=120)
        if len(trays) != 6:
            raise SystemExit(f'{b} trays: found {len(trays)}, expected 6')
        for i, img in enumerate(trays):
            sprites[f'br_{b}_tray_{i}'] = img.crop(solid_bbox(img))
        if b == 'amphawa':
            # the sheet has the two boats twice (two rows): the top row is used
            for key, img in zip(['br_amphawa_boat_classic', 'br_amphawa_boat_awning'], cells(load(b, 'amphawa_boats.jpeg'), 2, 2)):
                sprites[key] = img
        for key, img in sprites.items():
            save(key, no_slivers(img), manifest)
        save_bg(f'br_{b}_bg', Image.open(os.path.join(SRC, f'branch_{b}', BG[b])), 1600, manifest)
        n += len(sprites) + 1
    # cutscenes: outsides, arrivals (2×2 in branch order) and the player's four poses
    for key, img in zip([f'cut_ext_{b}' for b in BRANCHES], panels(os.path.join(SRC, 'cutscenes', 'set-A.jpg'))):
        save_bg(key, img, 1300, manifest)
    for key, img in zip([f'cut_arrive_{b}' for b in BRANCHES], panels(os.path.join(SRC, 'cutscenes', 'set-B.jpg'))):
        save_bg(key, img, 1300, manifest)
    poses = cut.split_columns(cut.key_out(Image.open(os.path.join(SRC, 'cutscenes', 'set-C.jpg')).convert('RGB')), min_gap=20, min_w=120)
    if len(poses) != 4:
        raise SystemExit(f'set-C: found {len(poses)} poses, expected 4')
    for key, img in zip(['cut_player_suitcase', 'cut_player_wow', 'cut_player_apron', 'cut_player_cheer'], poses):
        save(key, img.crop(solid_bbox(img)), manifest)
    n += 12
    with open(cut.MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    print(f'{n} branch pictures written')


def ice():
    """The ice bucket and a scoop of ice (art-src/branches/ice.webp), shared by every blender."""
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    im = cut.key_out(Image.open(os.path.join(SRC, 'ice.webp')).convert('RGB'))
    got = cut.split_columns(im, min_gap=20, min_w=120)
    if len(got) != 2:
        raise SystemExit(f'ice: found {len(got)} pictures, expected 2')
    for key, img in zip(['br_ice_bucket', 'br_ice'], got):
        save(key, img.crop(solid_bbox(img)), manifest)
    with open(cut.MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    print('ice pictures written')


# art-request-15: the trays the six-tray sheets lacked, and short wide machines that sit on a counter
EXTRA = {
    'trays-A.jpg': ('bin', 'beach', ['coconut', 'seafood_sauce', 'tartar_lemon', 'sprinkles_cherry']),
    'trays-B.jpg': ('bin', 'kyoto', ['egg_half', 'nori_scallion', 'takoyaki_sauce', 'katsuobushi', 'rice']),
    'trays-C.jpg': ('bin', 'rooftop', ['cake_mix', 'red_syrup', 'blue_syrup', 'rosemary_garlic', 'cheese_grated', 'lemon', 'cream_sauce']),
    'trays-D.jpg': ('bin', 'amphawa', ['morning_glory', 'shrimp', 'seafood_sauce', 'satay_sauce', 'thai_herbs', 'scallion_corn', 'sticky_rice']),
    'machines-E.jpg': ('machine', 'beach', ['softserve', 'blender', 'fryer', 'grill']),
    'machines-F.jpg': ('machine', 'kyoto', ['tea', 'boiler', 'takoyaki_pan', 'charcoal']),
    'machines-G.jpg': ('machine', 'rooftop', ['bar', 'oven', 'pasta', 'steak_grill']),
    'machines-H.jpg': ('machine', 'amphawa', ['boiler', 'griddle', 'fryer', 'charcoal', 'coconut_jar', 'dessert_case']),
}


def extra():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    for name, (kind, b, ids) in EXTRA.items():
        path = os.path.join(SRC, name)
        if not os.path.exists(path):
            continue
        im = cut.key_out(Image.open(path).convert('RGB'))
        got = cut.split_columns(im, min_gap=12, min_w=80)
        if len(got) != len(ids):
            raise SystemExit(f'{name}: found {len(got)} pictures, expected {len(ids)}')
        for i, img in zip(ids, got):
            save(f'br_{b}_{kind}_{i}', img.crop(solid_bbox(img)), manifest)
    with open(cut.MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    print('extra trays and machines written')


# Amphawa's customer boats (amphawa-customers-2.jpg): one row per boat, moods ok / happy / angry.
# Rows are (top, bottom, left edge of the ok cell); the moods repeat every RIDE_STEP px.
# sheet -> (x from one mood to the next, width of a cell, {name: (top, bottom, left)})
RIDES = {
    'amphawa-solo.jpg': (527, 490, {'guest_1': (205, 434, 394), 'guest_2': (434, 655, 394), 'guest_3': (655, 878, 394), 'guest_4': (878, 1100, 394)}),
    'amphawa-tours.jpg': (570, 566, {'boat_long': (205, 480, 278), 'boat_row': (520, 775, 278), 'boat_awning': (805, 1090, 278)}),
}
RIDE_SCALE = 1.7
# The four bosses, cut the same way; the sheet's own title and labels fall outside the cells.
BOSSES = {
    'amphawa-bosses.jpg': (524, 496, {'boss_tycoon': (172, 416, 424), 'boss_lady': (418, 648, 424), 'boss_chef': (650, 880, 424), 'boss_tour': (896, 1110, 424)}),
}


def no_smoking(im):
    """The angry tycoon's cigarette and its smoke come off; the cheek behind it is drawn back in."""
    from PIL import ImageDraw
    x, y, w, h, k = 1660, 215, 200, 155, 5
    big = im.crop((x, y, x + w, y + h)).resize((w * k, h * k), Image.BICUBIC)
    d = ImageDraw.Draw(big)
    green = im.getpixel((x + 160, y + 60))
    d.polygon([(596, 392), (598, 330), (640, 215), (735, 195), (735, 300), (660, 360), (640, 395)], fill=green)
    d.polygon([(552, 352), (620, 380), (622, 412), (598, 412), (548, 388)], fill=green)
    d.polygon([(512, 358), (556, 350), (553, 372), (544, 396), (526, 396), (508, 380)], fill=big.getpixel((530, 340)))
    d.line([(559, 340), (556, 366), (546, 390), (530, 408)], fill=(48, 26, 20), width=6, joint='curve')
    out = im.copy()
    # only what changed goes back, so the rest of the sheet keeps its own pixels
    out.paste(big.resize((w, h), Image.LANCZOS).crop((100, 38, 148, 84)), (x + 100, y + 38))
    return out


def ride_key(im):
    """Float RGB + alpha for small art on pure green. Edge pixels have the screen's share of their colour
    taken back out, which keeps the dark outline; the faintest ones borrow from the nearest solid pixel."""
    import numpy as np
    from scipy import ndimage as nd
    px = np.asarray(im.convert('RGB')).astype(float)
    ge = px[..., 1] - np.maximum(px[..., 0], px[..., 2])
    screen = ge > 88  # the greenest leaf peaks around 70
    near = nd.distance_transform_edt(~screen) <= 3.5
    alpha = np.where(near, np.clip((225 - ge) / 205, 0, 1), 1.0)
    a = np.maximum(alpha, 0.3)[..., None]
    rgb = np.clip((px - (1 - a) * np.array([8.0, 250.0, 4.0])) / a, 0, 255)
    pale = np.minimum(px[..., 0], px[..., 2]) > 150  # angry puffs of steam: white, tinted by the screen
    rgb[..., 1] = np.where(near | pale, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])), rgb[..., 1])
    puff = pale & (ge > 20)
    rgb[puff] = px[..., 1][puff][:, None]
    alpha = np.where(puff, 1.0, alpha)
    iy, ix = nd.distance_transform_edt(alpha < 0.55, return_indices=True)[1]
    return rgb[iy, ix], alpha


def ride_big(rgb, alpha, scale):
    """Enlarged here with a smooth filter and a firm edge; the game would stretch the small one into steps."""
    import numpy as np
    size = (round(alpha.shape[1] * scale), round(alpha.shape[0] * scale))
    up = lambda c: np.asarray(Image.fromarray(c.astype('float32')).resize(size, Image.BICUBIC))
    a = np.clip((up(alpha) - 0.5) * 1.7 + 0.5, 0, 1)
    out = Image.fromarray(np.dstack([np.clip(up(rgb[..., i]), 0, 255) for i in range(3)]).astype('uint8'))
    out = out.filter(ImageFilter.UnsharpMask(radius=2.2, percent=90, threshold=2))
    out.putalpha(Image.fromarray((a * 255).astype('uint8')))
    return out


def rides():
    """One box per boat for all three moods, so the hull does not move when the mood changes."""
    import numpy as np
    from scipy import ndimage as nd
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    for sheet, (step, width, rows) in {**RIDES, **BOSSES}.items():
        im = Image.open(os.path.join(SRC, sheet)).convert('RGB')
        rgb, alpha = ride_key(no_smoking(im) if sheet in BOSSES else im)
        if sheet in BOSSES:  # the angry lady's fan is drawn see-through, so the screen shines through it
            fan = rgb[480:560, 1764:1840]
            fan[..., 1] = np.minimum(fan[..., 1], fan[..., 0] * 0.94)
        # whole shapes go to the row their middle is in: a paddle may reach down past its own row
        lab, count = nd.label(alpha > 0.25, np.ones((3, 3)))
        spots = nd.find_objects(lab)
        for name, (top, bottom, left) in rows.items():
            got = []
            for i in range(3):
                x0 = round(left + i * step)
                mine = [n + 1 for n, (ys, xs) in enumerate(spots)
                        if top <= (ys.start + ys.stop) / 2 < bottom and x0 <= (xs.start + xs.stop) / 2 < x0 + width
                        and (ys.stop - ys.start) * (xs.stop - xs.start) > 12]
                mask = nd.binary_dilation(np.isin(lab, mine), iterations=2)
                others = (lab > 0) & ~np.isin(lab, mine)
                ys, xs = np.where(np.isin(lab, mine))
                got.append((x0, np.where(mask & ~others, alpha, 0), (xs.min() - x0, ys.min(), xs.max() - x0 + 1, ys.max() + 1)))
            boxes = [g[2] for g in got]
            print(name, [tuple(map(int, b)) for b in boxes])
            l, t = min(b[0] for b in boxes) - 2, max(0, min(b[1] for b in boxes) - 2)
            r, b = max(b[2] for b in boxes) + 2, min(alpha.shape[0], max(b[3] for b in boxes) + 2)
            for mood, (x0, a, _) in zip(('ok', 'happy', 'angry'), got):
                if name in ('boat_row', 'boat_awning') or sheet in BOSSES:  # these paddles are drawn cut off flat: fade them into the water
                    end = max(b[3] for b in boxes)
                    a = a * np.clip((end - np.arange(a.shape[0])) / 14, 0, 1)[:, None]
                img = ride_big(rgb[t:b, x0 + l:x0 + r], a[t:b, x0 + l:x0 + r], RIDE_SCALE)
                save(f'br_amphawa_{name}_{mood}', img, manifest, 88)
    for old in [f'br_amphawa_guest_{n}' for n in range(1, 5)] + [f'br_amphawa_boat_{x}' for x in ('awning', 'long', 'cover', 'classic')]:
        manifest.pop(old, None)
        path = os.path.join(cut.ROOT, 'public', 'assets', f'{old}.webp')
        if os.path.exists(path):
            os.remove(path)
    with open(cut.MANIFEST, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(dict(sorted(manifest.items())), f, separators=(',', ':'))
    print('amphawa rides written')


if __name__ == '__main__':
    import sys
    if '--ice' in sys.argv:
        ice()
    elif '--extra' in sys.argv:
        extra()
    elif '--rides' in sys.argv:
        rides()
    else:
        main(), ice(), extra(), rides()
