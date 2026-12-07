"""Cut the AI-generated green-screen sheets in art-src/ into game sprites.

  python scripts/cut-art.py

Writes public/assets/<key>.webp and src/rasterArt.json (size + body box per key).
Only Pillow is needed. Items on a sheet sit in one row, separated by green.
"""
import json
import os
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src')
OUT = os.path.join(ROOT, 'public', 'assets')
MANIFEST = os.path.join(ROOT, 'src', 'rasterArt.json')

# sheet file prefix -> keys, left to right
SHEETS = {
    '2fe1f755': ['patty_raw', 'patty_side1', 'patty_cooked', 'patty_burnt'],
    'f7d990a9': ['bun_top', 'bun_bottom', 'lettuce_layer', 'tomato_layer', 'onion_layer'],
    '74a445e7': ['grill_slot', 'patty_box', 'plate', 'fryer', 'fries'],
    '0ad585ef': ['trash', None, 'soda_cup', 'oven', None],  # its angled machines are replaced by the front-view ones below
    'bee8077c': ['dough', 'pizza_base', 'pizza_burnt', 'pepperoni', 'mushroom'],
    '993062fd': ['cone_1', 'cone_2', 'cone_3'],
    'be7f137a': ['coin', 'star_on', 'star_off', 'lock', None, 'sweat'],  # keep the SVG spark (tinted particles)
    'fbee09b8': ['customer_1_happy', 'customer_1_ok', 'customer_1_angry'],
    '37352f3d': ['customer_2_happy', 'customer_2_ok', 'customer_2_angry'],
    'be6dc940': ['customer_3_happy', 'customer_3_ok', 'customer_3_angry'],
    '724135c6': ['customer_4_happy', 'customer_4_ok', 'customer_4_angry'],
    '176a2e02': ['customer_5_happy', 'customer_5_ok', 'customer_5_angry'],
    # upgraded equipment (docs/art-request-01)
    'ee8ca624': ['oven_double'],
    # station counters, trays and bins (docs/art-request-02); a two-row sheet: 'prefix@y0-y1' cuts one row
    'e25e6478@0-780': ['counter_blue', 'counter_yellow', 'counter_wood', 'counter_green'],
    'e25e6478@780-1536': [None, 'counter_steel', 'tray', 'ingredient_bin'],  # the second mint counter is a spare
    # one tray per ingredient, silver trash can, fried chicken (docs/art-request-03); the top strip is a faded reflection
    '4e083068@360-1300': ['tray_bun', 'tray_lettuce', 'tray_tomato', 'tray_onion', 'tray_patty'],
    '2ac50be3@360-1300': ['tray_dough', 'tray_pepperoni', 'tray_mushroom', 'tray_potato', 'tray_chicken'],
    'db6688e1': ['trash_can', 'chicken_raw', 'chicken_fried', 'fryer_chicken'],
    # front-view soda and ice cream machines, facing the camera like the fryer (docs/art-request-04)
    '434829f3': ['soda_machine', 'icecream_machine', 'icecream_machine_double'],
    # shop decor, five spots of three (docs/art-request-05)
    'f47011b7': ['lamp_1', 'lamp_2', 'lamp_3'],
    '88177ada': ['plant_1', 'plant_2', 'plant_3'],
    '481eda48': ['frame_1', 'frame_2', 'frame_3'],
    # the owners' own pictures, sent in chat 2026-12-07
    'b8f8103e': ['frame_4', 'frame_5', 'frame_6'],
    '48ef5301': ['neon_1', 'neon_2', 'neon_3'],
    'ea30eaae': ['counter_1', 'counter_2', 'counter_3'],
    '2782ad63': ['delivery_bag', 'delivery_bag_full'],
    # pizza steps and shop icons (docs/art-request-08); p3raw01 is 74135c43 with the smoke wisps painted out
    'p3raw01': ['pizza_raw_dough', 'pizza_raw_sauce', 'pizza_raw_cheese'],
    'd3753725': ['tray_sauce', 'tray_cheese'],
    'cd9508e3': ['shop_tipjar', 'shop_sofa'],
    # helper turnaround sheets: front only, except the server who walks (front, back, right, left)
    'd821da20': ['helper_server', 'helper_server_back', 'helper_server_right', 'helper_server_left'],
    'e49341b6': ['helper_fries', None, None, None],
    'b9648909': ['helper_drinks', None, None, None],
    # regular customers, three moods each (docs/art-request-05)
    '7cbfaa55': ['regular_1_happy', 'regular_1_ok', 'regular_1_angry'],
    '83d0c54a': ['regular_2_happy', 'regular_2_ok', 'regular_2_angry'],
    '2691ac10': ['regular_3_happy', 'regular_3_ok', 'regular_3_angry'],
    '1f996b95': ['regular_4_happy', 'regular_4_ok', 'regular_4_angry'],
    # the secret critic and his odd dishes (docs/art-request-10)
    '786bcb04': ['critic_happy', 'critic_ok', 'critic_angry'],
    '74556c61': ['cheese_layer', 'mushroom_layer', 'pepperoni_layer', 'fries_layer'],
    '5ab80649': ['meat'],
    # bosses every ten levels, three moods each (docs/art-request-11); infl01 is aa285fd4 with the three figures pulled apart
    'a50c33b2': ['boss_sumo_happy', 'boss_sumo_ok', 'boss_sumo_angry'],
    'd1319d2a': ['boss_eater_happy', 'boss_eater_ok', 'boss_eater_angry'],
    'infl01': ['boss_influencer_happy', 'boss_influencer_ok', 'boss_influencer_angry'],
    '03021f13': ['boss_rival_happy', 'boss_rival_ok', 'boss_rival_angry'],
}
# Items drawn on one shared canvas, aligned bottom-centre, so swapping keys never jumps.
# The body box (what the game sizes to) is the first key's own size.
GROUPS = [
    ['delivery_bag', 'delivery_bag_full'],
    ['pizza_raw_dough', 'pizza_raw_sauce', 'pizza_raw_cheese'],
    ['tray_sauce', 'tray_cheese'],
    ['helper_server', 'helper_server_back', 'helper_server_right', 'helper_server_left'],
    ['patty_raw', 'patty_side1', 'patty_cooked', 'patty_burnt'],
    ['pizza_base', 'pizza_burnt'],
    ['cone_1', 'cone_2', 'cone_3'],
] + [[f'customer_{i}_{m}' for m in ('happy', 'ok', 'angry')] for i in range(1, 6)] + [[f'regular_{i}_{m}' for m in ('happy', 'ok', 'angry')] for i in range(1, 5)] + [['critic_happy', 'critic_ok', 'critic_angry']] + [[f'boss_{b}_{m}' for m in ('happy', 'ok', 'angry')] for b in ('sumo', 'eater', 'influencer', 'rival')]

MAX_SIDE = {'customer': 420, 'default': 360, 'machine': 420}
MACHINES = {'fryer_chicken', 'counter_blue', 'counter_yellow', 'counter_wood', 'counter_green', 'counter_steel', 'tray', 'fryer', 'soda_machine', 'oven', 'icecream_machine', 'grill_slot', 'plate', 'patty_box', 'oven_double', 'icecream_machine_double'}

BACKGROUNDS = {
    # key: (file prefix, crop box in source px, output width)
    'bg_wall': ('374c9adb', (0, 158, 3168, 891), 1920),
    'bg_kitchen': ('a09cc597', (0, 330, 3168, 1305), 1920),
}
# Shop themes (docs/art-request-09) are drawn over the two pictures above, maybe at another size:
# crop the same share of each. key -> (file prefix, the original it was drawn from)
THEME_BACKGROUNDS = {
    'bg_wall_cat': ('5647d311', 'bg_wall'), 'bg_kitchen_cat': ('91ac1346', 'bg_kitchen'),
    'bg_wall_sakura': ('bc60612a', 'bg_wall'), 'bg_kitchen_sakura': ('4d0a9df6', 'bg_kitchen'),
    'bg_wall_beach': ('f749082c', 'bg_wall'), 'bg_kitchen_beach': ('9290cc93', 'bg_kitchen'),
    'bg_wall_xmas': ('272f9492', 'bg_wall'), 'bg_kitchen_xmas': ('5f38880d', 'bg_kitchen'),
}


def green_excess(im):
    r, g, b = im.split()
    return ImageChops.subtract(g, ImageChops.lighter(r, b))


def key_out(im):
    """RGBA with the green screen (and its drop shadows) removed and green spill cut back."""
    ge = green_excess(im)
    w, h = im.size
    # Background region = green pixels connected to the sheet border. Flood-filled at half
    # size; MinFilter first so thin dark outlines still wall off green items (lettuce, mint).
    loose = ge.point(lambda v: 255 if v > 45 else 0).filter(ImageFilter.MinFilter(3))
    small = loose.resize((w // 2, h // 2), Image.NEAREST)
    sw, sh = small.size
    for seed in [(0, 0), (sw - 1, 0), (0, sh - 1), (sw - 1, sh - 1), (sw // 2, 0), (sw // 2, sh - 1)]:
        if small.getpixel(seed) == 255:
            ImageDraw.floodfill(small, seed, 128)
    region = small.point(lambda v: 255 if v == 128 else 0).resize((w, h), Image.NEAREST)
    region = region.filter(ImageFilter.MaxFilter(7))
    # soft key inside the region: opaque below 40 excess, clear above 100
    soft = ge.point(lambda v: 255 if v <= 40 else (0 if v >= 100 else int((100 - v) * 255 / 60)))
    alpha = ImageChops.lighter(soft, ImageChops.invert(region))
    # strong green anywhere (holes inside onion rings, the lock shackle) goes too;
    # the greenest real ingredient (lettuce) peaks around 70
    hard = ge.point(lambda v: 255 if v <= 78 else (0 if v >= 100 else int((100 - v) * 255 / 22)))
    alpha = ImageChops.darker(alpha, hard)
    # despill: inside the region pull green down to max(r, b) + 12
    r, g, b = im.split()
    cap = ImageChops.add(ImageChops.lighter(r, b), Image.new('L', im.size, 12))
    spill = ImageChops.lighter(region, ImageChops.invert(hard))
    g2 = Image.composite(ImageChops.darker(g, cap), g, spill)
    out = Image.merge('RGBA', (r, g2, b, alpha))
    return out


# Sheets whose items touch: cut near these x (source px), at the emptiest column within 90 px.
CUTS = {'2691ac10': [936, 1851], '786bcb04': [942, 1837], 'a50c33b2': [1066, 2100]}


def split_at(rgba, guesses):
    a = rgba.getchannel('A').point(lambda v: 255 if v > 60 else 0)
    w, h = a.size
    prof = a.resize((w, 1), Image.BOX)
    xs = [min(range(g - 90, g + 91), key=lambda x: prof.getpixel((x, 0))) for g in guesses]
    items = []
    for x0, x1 in zip([0] + xs, xs + [w]):
        crop = rgba.crop((x0, 0, x1, h))
        items.append(crop.crop(crop.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()))
    return items


def split_columns(rgba, min_gap=18, min_w=40):
    a = rgba.getchannel('A').point(lambda v: 255 if v > 60 else 0)
    w, h = a.size
    prof = a.resize((w, 1), Image.BOX)
    cols = [prof.getpixel((x, 0)) > 1 for x in range(w)]
    runs, start, gap = [], None, 0
    for x, on in enumerate(cols + [False] * (min_gap + 1)):
        if on:
            if start is None:
                start = x
            gap = 0
            end = x
        elif start is not None:
            gap += 1
            if gap > min_gap:
                if end - start + 1 >= min_w:
                    runs.append((start, end + 1))
                start = None
    items = []
    for x0, x1 in runs:
        crop = rgba.crop((x0, 0, x1, h))
        bb = crop.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
        items.append(crop.crop(bb))
    return items


# Counters and trays were drawn in perspective (narrower at the back) but everything standing on them
# is drawn straight-on, so their top surface is warped back into a rectangle.
RECTIFY = {'counter_blue', 'counter_yellow', 'counter_wood', 'counter_green', 'counter_steel', 'tray'}


def rectify(img):
    a = img.getchannel('A')
    w, h = img.size

    def edges(y):
        xs = [x for x in range(w) if a.getpixel((x, y)) > 128]
        return xs[0], xs[-1]
    # the front lip starts where the sides stop slanting
    yb = next(y for y in range(h // 2, h) if edges(y)[0] <= edges(h // 2)[0] - (edges(30)[0] - edges(h // 2)[0]) * 0 and edges(y)[0] <= 3)
    l30, r30 = edges(30)
    lb, rb = edges(yb)
    lt = l30 - (lb - l30) * 30 / (yb - 30)
    rt = r30 + (r30 - rb) * 30 / (yb - 30)
    top = img.crop((0, 0, w, yb)).transform((w, yb), Image.QUAD, (lt, 0, lb, yb, rb, yb, rt, 0), Image.BICUBIC)
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out.paste(img.crop((0, yb, w, h)), (0, yb))
    out.alpha_composite(top, (0, 0))
    return out


def smooth_middle(img):
    """The blue counter's tile seams run through where food stands: blur them out of the flat middle."""
    w, h = img.size
    box = (int(w * 0.13), int(h * 0.12), int(w * 0.87), int(h * 0.7))
    mid = img.crop(box).filter(ImageFilter.MedianFilter(13))
    out = img.copy()
    out.paste(mid, box[:2])
    return out


def bottom_center_x(img):
    """x centre of the lowest solid row: shirt hem, cone tip, patty base."""
    a = img.getchannel('A')
    w, h = img.size
    for y in range(h - 1, -1, -1):
        xs = [x for x in range(w) if a.getpixel((x, y)) > 128]
        if len(xs) > w * 0.05:
            return (xs[0] + xs[-1]) / 2
    return w / 2


def max_side(key):
    if key.startswith(('customer', 'regular', 'helper', 'critic', 'boss')):
        return MAX_SIDE['customer']
    return MAX_SIDE['machine'] if key in MACHINES else MAX_SIDE['default']


def main():
    os.makedirs(OUT, exist_ok=True)
    sprites = {}
    for prefix, keys in SHEETS.items():
        prefix, _, rows = prefix.partition('@')
        src = Image.open(os.path.join(SRC, f'{prefix}-image.jpg')).convert('RGB')
        if rows:
            y0, y1 = (int(v) for v in rows.split('-'))
            src = src.crop((0, y0, src.width, y1))
        rgba = key_out(src)
        items = split_at(rgba, CUTS[prefix]) if prefix in CUTS else split_columns(rgba)
        if len(items) != len(keys):
            sys.exit(f'{prefix}: found {len(items)} items, expected {len(keys)} ({[i.size for i in items]})')
        for key, img in zip(keys, items):
            if key:
                sprites[key] = rectify(img) if key in RECTIFY else img
                if key == 'counter_blue':
                    sprites[key] = smooth_middle(sprites[key])

    manifest = {}
    grouped = set()
    for group in GROUPS:
        imgs = [sprites[k] for k in group]
        cxs = [bottom_center_x(i) for i in imgs]
        left = max(cx for cx in cxs)
        right = max(i.width - cx for i, cx in zip(imgs, cxs))
        cw, ch = int(left + right) + 2, max(i.height for i in imgs) + 2
        body = imgs[0]
        for k, img, cx in zip(group, imgs, cxs):
            canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
            canvas.paste(img, (int(round(left - cx)) + 1, ch - img.height - 1))
            sprites[k] = canvas
            # body box: the first key's footprint, sitting at the bottom centre
            manifest[k] = {'bw': body.width / cw, 'bh': body.height / ch, 'by': 1 - body.height / 2 / ch}
            grouped.add(k)

    for key, img in sprites.items():
        m = max_side(key)
        s = min(1.0, m / max(img.size))
        if s < 1:
            img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
        img.save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=88, method=6)
        entry = manifest.get(key, {'bw': 1, 'bh': 1, 'by': 0.5})
        manifest[key] = {'w': img.width, 'h': img.height, **{k: round(v, 4) for k, v in entry.items()}}

    jobs = dict(BACKGROUNDS)
    for key, (prefix, like) in THEME_BACKGROUNDS.items():
        _, box, width = BACKGROUNDS[like]
        src = Image.open(os.path.join(SRC, f'{prefix}-image.jpg'))
        fy = src.height / 1344
        jobs[key] = (prefix, (0, round(box[1] * fy), src.width, round(box[3] * fy)), width)
    for key, (prefix, box, width) in jobs.items():
        img = Image.open(os.path.join(SRC, f'{prefix}-image.jpg')).convert('RGB').crop(box)
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        img.save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=84, method=6)
        manifest[key] = {'w': img.width, 'h': img.height, 'bw': 1, 'bh': 1, 'by': 0.5}

    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(manifest.items())), f, indent=1)
        f.write('\n')
    total = sum(os.path.getsize(os.path.join(OUT, f'{k}.webp')) for k in manifest)
    print(f'{len(manifest)} images, {total // 1024} KB')


if __name__ == '__main__':
    main()
