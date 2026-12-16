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
    if key.startswith('br_isekai_boss_'):
        return 1500 if '_boat_' in key else 360 if '_crew_' in key else 640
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


# The isekai branch (art-request-19). Grid orders are in docs/art-request-19-isekai.md.
ISEKAI_PARTS = ['raw_raw_noodles', 'raw_raw_meat', 'raw_dragon_egg', 'raw_raw_dough', 'raw_raw_bread', 'part_rice',
                'part_isk_noodles', 'part_roast_meat', 'part_fried_egg', 'part_bun', 'part_toast', 'part_curry_sauce',
                'part_tomato_sauce', 'part_fish_cake', 'part_herb', 'part_honey_butter', 'part_sprinkles', 'part_jelly']
ISEKAI_DISHES = ['guild_ramen', 'bone_meat', 'hero_curry', 'dragon_omurice', 'honey_toast', 'slime_bun', 'red_potion', 'blue_potion', 'slime_jelly']
ISEKAI_BINS = ['curry_sauce', 'tomato_sauce', 'fish_cake', 'herb', 'honey_butter', 'sprinkles', 'jelly']
ISEKAI_MACHINES = ['cauldron', 'dragon', 'mimic', 'potion']
# rows of the sheets, as customer numbers in the order they turn up in the game
ISEKAI_CUSTS = {'A': [1, 4, 2, 7], 'B': [3, 5, 8, 6]}


def despill(img, edge=0):
    """Green never above the other two channels; with `edge`, only that close to the cut-out's border."""
    import numpy as np
    from scipy import ndimage as nd
    a = np.array(img.convert('RGBA'))
    cap = np.maximum(a[..., 0], a[..., 2])
    here = nd.distance_transform_edt(np.pad(a[..., 3] > 200, 1))[1:-1, 1:-1] <= edge if edge else np.ones(cap.shape, bool)
    a[..., 1] = np.where(here, np.minimum(a[..., 1], cap), a[..., 1])
    return Image.fromarray(a)


def glass_key(im, solid=()):
    """Key that keeps see-through things (steam, glass, a whisk, a glow): the screen's share of the colour
    becomes transparency. Inside the `solid` boxes that is done only next to the screen, so green cloth stays."""
    import numpy as np
    from scipy import ndimage as nd
    px = np.asarray(im.convert('RGB')).astype(float)
    ge = px[..., 1] - np.maximum(px[..., 0], px[..., 2])
    alpha = np.clip((222 - ge) / 205, 0, 1)
    near = nd.distance_transform_edt(ge <= 88) <= 4
    legit = np.zeros(ge.shape, bool)
    for x0, y0, x1, y1 in solid:
        legit[y0:y1, x0:x1] = ~near[y0:y1, x0:x1]
    alpha[legit] = 1
    a = np.maximum(alpha, 0.12)[..., None]
    rgb = np.clip((px - (1 - a) * np.array([4.0, 250.0, 4.0])) / a, 0, 255)
    rgb[..., 1] = np.where(legit, rgb[..., 1], np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2])))
    alpha[alpha < 0.08] = 0
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'))


def no_lines(img):
    """Rubs out the thin table line the customers were drawn on, left and right of their bodies."""
    import numpy as np
    from scipy import ndimage as nd
    a = np.array(img)
    on = a[..., 3] > 25
    dark = a[..., :3].max(2) < 130
    thin = on & ~nd.binary_opening(on, np.ones((11, 1)))
    line = nd.binary_opening(thin & dark, np.ones((1, 7)))
    # and the soft pixels along it
    a[nd.binary_dilation(line, np.ones((5, 3))) & thin] = 0
    return Image.fromarray(a)


def isekai_people(im, solid):
    """Four rows of one person, four moods across. The moods of a person share one box: feet on its bottom
    edge, body in its middle, so nobody jumps when their mood changes."""
    import numpy as np
    from scipy import ndimage as nd
    a = np.array(no_lines(glass_key(im, solid)))
    h, w = a.shape[:2]
    lab, n = nd.label(a[..., 3] > 25, np.ones((3, 3)))
    spots = nd.find_objects(lab)
    size = np.bincount(lab.ravel(), minlength=n + 1)
    cell = np.full(n + 1, -1)
    for i, (ys, xs) in enumerate(spots):
        if size[i + 1] >= 40:
            cell[i + 1] = int((ys.start + ys.stop) / 2 * 4 // h) * 4 + int((xs.start + xs.stop) / 2 * 4 // w)
    owner = cell[lab]
    rows = []
    for r in range(4):
        got = []
        for c in range(4):
            mine = owner == r * 4 + c
            body = int(np.argmax(np.where(cell == r * 4 + c, size, 0)))
            ys, xs = np.where(lab == body)
            foot = ys.max() + 1
            low = xs[ys > foot - (foot - ys.min()) * 0.35]
            got.append((mine, (low.min() + low.max()) // 2, foot))
        half = max(max(m - np.where(k)[1].min(), np.where(k)[1].max() + 1 - m) for k, m, _ in got) + 2
        tall = max(f - np.where(k)[0].min() for k, _, f in got) + 2
        for k, m, f in got:
            pic = a.copy()
            pic[~k] = 0
            rows.append(Image.fromarray(pic).crop((int(m - half), int(f - tall), int(m + half), int(f))))
    return rows


def isekai():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    src = lambda x: Image.open(os.path.join(SRC, 'branch_isekai', f'isekai-{x}.jpg')).convert('RGB')
    for sheet, who in ISEKAI_CUSTS.items():
        im = src(sheet)
        # the swordsman's leaf-patterned coat is the one green thing on these sheets
        solid = [(0, im.height // 4, im.width, im.height // 2)] if sheet == 'A' else []
        for i, img in enumerate(isekai_people(im, solid)):
            save(f'br_isekai_cust_{who[i // 4]}_{MOODS[i % 4]}', img, manifest)
    # sheet K: the dishes without a plate under them (the kitchen's own plates carry them); it took over from D
    d = src('K')
    third = d.height * 2 // 3
    dishes = cut.key_out(d)
    dishes.paste(glass_key(d.crop((0, third, d.width, d.height)), [(d.width * 2 // 3, 0, d.width, d.height)]), (0, third))
    for key, img in zip(ISEKAI_DISHES, cells(dishes, 3, 3)):
        save(f'br_isekai_dish_{key}', no_slivers(despill(img, 6)), manifest)
    # split_rows hands back the lowest row first; the list above reads from the top
    food = list(reversed(split_rows(cut.key_out(src('E')), min_gap=12)))
    if len(food) != 3:
        raise SystemExit(f'isekai-E: found {len(food)} rows, expected 3')
    things = [x for row in food for x in cut.split_columns(row, min_gap=20, min_w=120)]
    if len(things) != len(ISEKAI_PARTS):
        raise SystemExit(f'isekai-E: found {len(things)} things, expected {len(ISEKAI_PARTS)}')
    for key, img in zip(ISEKAI_PARTS, things):
        save(f'br_isekai_{key}', despill(img.crop(solid_bbox(img)), 6), manifest)
    bins = [(f'br_isekai_bin_{s}', s in ('herb', 'sprinkles')) for s in ISEKAI_BINS]
    # sheet J: square trays, the stations' six above the sauces' seven (it took over from the tall ones on F and G)
    j = src('J')
    half = j.height * 581 // 1125
    stations6 = [(f'br_isekai_tray_{i}', False) for i in range(6)]
    for row, top, end, keys in (('top', 0, half, stations6), ('bottom', half, j.height, bins)):
        got = cut.split_columns(cut.key_out(j.crop((0, top, j.width, end))), min_gap=12, min_w=80)
        if len(got) != len(keys):
            raise SystemExit(f'isekai-J, {row} row: found {len(got)} trays, expected {len(keys)}')
        for (key, green), img in zip(keys, got):
            save(key, despill(img.crop(solid_bbox(img)), 14 if green else 0), manifest)
    got = cut.split_columns(glass_key(src('H')), min_gap=12, min_w=80)
    if len(got) != len(ISEKAI_MACHINES):
        raise SystemExit(f'isekai-H: found {len(got)} machines, expected {len(ISEKAI_MACHINES)}')
    for key, img in zip(ISEKAI_MACHINES, got):
        save(f'br_isekai_machine_{key}', img, manifest)
    save_bg('br_isekai_bg', src('C'), 1600, manifest)
    # two panels, one above the other, split by a green line
    im = src('I')
    plain = cut.green_excess(im).point(lambda v: 0 if v > 60 else 255)
    for key, top in (('cut_ext_isekai', 0), ('cut_arrive_isekai', im.height // 2)):
        x0, y0, x1, y1 = plain.crop((0, top, im.width, top + im.height // 2)).filter(ImageFilter.MinFilter(9)).getbbox()
        save_bg(key, im.crop((x0 + 6, top + y0 + 6, x1 - 6, top + y1 - 6)), 1300, manifest)
    with open(cut.MANIFEST, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(dict(sorted(manifest.items())), f, separators=(',', ':'))
    print('isekai pictures written')


# The inn's own bosses (art-request-20): each sheet's grid in reading order. `alone` poses stand in a box of
# their own; the others of a sheet share one, so nobody jumps when the pose changes. `solid` (share of the
# sheet) = places with real green in them: goblins, spring onions, salad, the orange tree.
ISEKAI_BOSSES = {
    'ninja': dict(grid=(2, 3), poses=['seal', 'ok', 'eat', 'full', 'wait', 'angry'], alone=[],
                  solid=[(.64, .24, .84, .30), (.18, .56, .36, .63), (.70, .57, .88, .63)]),
    'slime': dict(grid=(2, 3), poses=['bounce', 'ok', 'order', 'eat', 'angry', 'human'], alone=['bounce', 'human'],
                  solid=[(.25, .53, .39, .60), (.64, .54, .80, .60)]),
    'slime-crew': dict(grid=(2, 3), poses=['goblin', 'elder', 'ogre', 'pink', 'shade', 'mage'], alone=None,
                       solid=[(0, 0, 1, .33), (.26, .57, .37, .62)]),
    'dragon': dict(grid=(2, 3), poses=['menu', 'fall', 'eat', 'wrong', 'right', 'sulk'], alone=['fall'],
                   solid=[(.25, .12, .40, .28), (.25, .47, .42, .59)]),
    'captain': dict(grid=(2, 3), poses=['in', 'ok', 'eat', 'full', 'wait', 'angry'], alone=[], solid=[]),
    'pirate-crew': dict(grid=(2, 4), poses=['1', '2', '3', '4', '5', '6', '7', '8'], alone=None,
                        solid=[(0, 0, .5, .25), (.56, .44, .74, .48), (.70, .37, .95, .5), (0, .5, 1, 1)]),
    'pirate-boat': dict(grid=(1, 2), poses=['empty', 'crewed'], alone=None, solid=[(.2, .1, .95, .45), (.2, .6, .95, .93)]),
}


def boss_sheet(im, grid, poses, alone, solid):
    """Every pose of a boss sheet. Parts (sparks, puffs, a flying crown) go to the cell their middle is in."""
    import numpy as np
    from scipy import ndimage as nd
    w, h = im.size
    cols, rows = grid
    a = np.array(no_lines(glass_key(im, [(int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)) for x0, y0, x1, y1 in solid])))
    lab, n = nd.label(a[..., 3] > 25, np.ones((3, 3)))
    size = np.bincount(lab.ravel(), minlength=n + 1)
    cell = np.full(n + 1, -1)
    for i, (ys, xs) in enumerate(nd.find_objects(lab)):
        if size[i + 1] >= 40:
            cell[i + 1] = int((ys.start + ys.stop) / 2 * rows // h) * cols + int((xs.start + xs.stop) / 2 * cols // w)
    owner = cell[lab]
    got = {}
    for c, pose in enumerate(poses):
        mine = owner == c
        body = int(np.argmax(np.where(cell == c, size, 0)))
        if size[body] < 20000:
            raise SystemExit(f'{pose}: nothing found in its cell')
        ys, xs = np.where(lab == body)
        my, mx = np.where(mine)
        foot = ys.max() + 1
        low = xs[ys > foot - (foot - ys.min()) * 0.35]
        mid = (low.min() + low.max()) // 2
        got[pose] = dict(mine=mine, mid=mid, foot=foot, half=max(mid - mx.min(), mx.max() + 1 - mid) + 2, tall=foot - my.min() + 2, under=max(0, my.max() + 1 - foot))
    shared = [g for p, g in got.items() if alone is not None and p not in alone]
    out = {}
    for pose, g in got.items():
        same = shared if any(x is g for x in shared) else [g]
        half, tall = max(x['half'] for x in same), max(x['tall'] for x in same)
        under = 0 if len(same) > 1 else g['under']
        pic = a.copy()
        pic[~g['mine']] = 0
        out[pose] = Image.fromarray(pic).crop((int(g['mid'] - half), int(g['foot'] - tall), int(g['mid'] + half), int(g['foot'] + under)))
    return out


def isekai_bosses():
    with open(cut.MANIFEST, encoding='utf-8') as f:
        manifest = json.load(f)
    for sheet, how in ISEKAI_BOSSES.items():
        im = Image.open(os.path.join(SRC, 'branch_isekai', 'bosses', f'{sheet}.jpg')).convert('RGB')
        for pose, img in boss_sheet(im, **how).items():
            # the slime's people go by name alone, the pirates by number
            key = {'slime-crew': 'crew_', 'pirate-crew': 'crew_', 'pirate-boat': 'boat_'}.get(sheet, f'{sheet}_') + pose
            save(f'br_isekai_boss_{key}', img, manifest)
    with open(cut.MANIFEST, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(dict(sorted(manifest.items())), f, separators=(',', ':'))
    print('isekai bosses written')


if __name__ == '__main__':
    import sys
    if '--ice' in sys.argv:
        ice()
    elif '--extra' in sys.argv:
        extra()
    elif '--rides' in sys.argv:
        rides()
    elif '--isekai' in sys.argv:
        isekai()
    elif '--isekai-bosses' in sys.argv:
        isekai_bosses()
    else:
        main(), ice(), extra(), rides(), isekai(), isekai_bosses()
