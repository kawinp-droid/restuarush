"""Cut the modular-chef art in art-src/chef/raw/ into game pictures (docs/art-request-17-modular-character.md).

Bodies: key out the green screen (reusing cut-art.py), keep only the component the body belongs to
(a generated shock pose comes with little white sparkle lines floating beside the head), trim, webp.
Hair: generated on the bald stand pose, so the hair is whatever differs from that bald body in the
head area; levelled so its lightest pixel is white, ready for the game to tint.
Frames: the empty champion frames made locally from the originals, just converted to webp.
Also prints a head-box estimate per body (skin pixels in the top half) for tuning HEAD_ANCHOR.

  python scripts/cut-chef.py
"""
import importlib.util
import json
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


cut = load('cut_art', 'cut-art.py')
RAW = os.path.join(cut.SRC, 'chef', 'raw')
OUT = os.path.join(ROOT, 'public', 'assets')

# game key -> raw file in art-src/chef/raw
BODIES = {
    'mc_f_stand': 'mc-f-stand-bald-klein4b.jpg',
    'mc_f_cook': 'mc-f-cook-bald-klein4b.jpg',
    'mc_f_trophy': 'mc-f-trophy-bald-klein4b.jpg',
    'mc_f_shock': 'mc-f-shock-bald-klein4b.jpg',
    'mc_f_suitcase': 'mc-f-suitcase-bald-klein4b.jpg',
    'mc_f_wow': 'mc-f-wow-bald-klein4b.jpg',
    'mc_f_cheer': 'mc-f-cheer-bald-klein4b.jpg',
    'mc_f_as_stand': 'mc-f-asstand-bald2-klein4b.jpg',
    'mc_f_as_intro': 'mc-f-asintro-bald-klein4b.jpg',
    'mc_f_as_cook': 'mc-f-ascook-bald-klein4b.jpg',
    'mc_f_as_trophy': 'mc-f-astrophy-bald-klein4b.jpg',
    'mc_f_as_shock': 'mc-f-asshock-bald2-klein4b.jpg',
    'mc_m_stand': 'mc-m-stand-bald-v3-klein4b.jpg',
    'mc_m_cook': 'mc-m-cook-bald-klein4b.jpg',
    'mc_m_trophy': 'mc-m-trophy-bald2-klein4b.jpg',
    'mc_m_shock': 'mc-m-shock-bald-klein4b.jpg',
    'mc_m_suitcase': 'mc-m-suitcase-pants-klein4b.jpg',
    'mc_m_wow': 'mc-m-wow-pants-klein4b.jpg',
    'mc_m_cheer': 'mc-m-cheer-pants-klein4b.jpg',
    'mc_m_as_stand': 'mc-m-asstand-bald2-klein4b.jpg',
    'mc_m_as_intro': 'mc-m-asintro-bald2-klein4b.jpg',
    'mc_m_as_cook': 'mc-m-ascook-bald3-klein4b.jpg',
    'mc_m_as_trophy': 'mc-m-astrophy-bald3-klein4b.jpg',
    'mc_m_as_shock': 'mc-m-asshock-bald3-klein4b.jpg',
}
HAIR_STYLES = ['ponytail', 'bob', 'twin', 'long', 'spiky', 'sidepart', 'messy', 'crew']
HAIR_RAW = {
    'f': ['mc-f-stand-ponytail-klein4b.jpg', 'mc-f-stand-bob-klein4b.jpg']
    + [f'mc-f-h-{s}-klein4b.jpg' for s in HAIR_STYLES[2:]],
    'm': [f'mc-m-h-{s}-klein4b.jpg' for s in HAIR_STYLES],
}
BALD_STAND = {
    'f': 'mc-f-stand-bald-klein4b.jpg',
    'm': 'mc-m-stand-bald-v3-klein4b.jpg',
}
FRAMES = {
    'champion_frame_empty': 'champion_frame_empty.png',
    'as_champion_frame_empty': 'as_champion_frame_empty.png',
}


def keep_main_component(rgba):
    """Keep only the largest component (drops sparkle lines / stray diffs).

    The mask is dilated first so a part joined by a hair-thin bridge (a trophy in a hand, a
    ponytail at the crown) still counts as one piece with the body.
    """
    import numpy as np
    from PIL import ImageChops, ImageFilter

    alpha = rgba.getchannel('A').point(lambda v: 255 if v > 60 else 0)
    if not alpha.getbbox():
        return rgba
    dilated = alpha.filter(ImageFilter.MaxFilter(5))
    from scipy import ndimage

    lab, _ = ndimage.label(np.array(dilated) == 255)
    sizes = np.bincount(lab.ravel())
    sizes[0] = 0
    keep = Image.fromarray(((lab == int(np.argmax(sizes))) * 255).astype('uint8'))
    a = rgba.getchannel('A')
    return Image.merge('RGBA', (*rgba.split()[:3], ImageChops.multiply(a, keep)))


def trim(rgba):
    bb = rgba.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    return rgba.crop(bb) if bb else rgba


def head_box(rgba):
    """Skin-coloured pixels in the top 45%: the head's box (x0, y0, x1, y1) or None."""
    small = rgba.resize((256, 256))
    px = small.load()
    xs, ys = [], []
    for y in range(115):
        for x in range(256):
            r, g, b, a = px[x, y]
            if a > 128 and r > 150 and g > 90 and b > 60 and r > g + 25 and g > b + 5:
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    # scale back to the trimmed image's own size
    sx, sy = rgba.width / 256, rgba.height / 256
    return [round(min(xs) * sx), round(min(ys) * sy), round(max(xs) * sx), round(max(ys) * sy)]


def main():
    os.makedirs(OUT, exist_ok=True)
    heads = {}
    for key, name in BODIES.items():
        path = os.path.join(RAW, name)
        if not os.path.exists(path):
            print('MISSING', name)
            continue
        rgba = keep_main_component(cut.key_out(Image.open(path)))
        rgba = trim(rgba)
        heads[key] = head_box(rgba)
        rgba.save(os.path.join(OUT, key + '.webp'), quality=82)
        print(key, rgba.size, 'head', heads[key])
    for gender, files in HAIR_RAW.items():
        bald = Image.open(os.path.join(RAW, BALD_STAND[gender])).convert('RGB')
        bw, bh = bald.size
        # the bald head's box: hair may only be taken from the top band of the head and down its
        # sides (long styles), never from the face or torso the regeneration also shifted a little
        hx0, hy0, hx1, hy1 = head_box(bald.convert('RGBA'))
        hw, hh = hx1 - hx0, hy1 - hy0

        def allowed(x, y):
            return y < hy0 + hh * 0.30 or (y < bh * 0.60 and (x < hx0 + hw * 0.12 or x > hx1 - hw * 0.12))

        for i, name in enumerate(files):
            path = os.path.join(RAW, name)
            if not os.path.exists(path):
                print('MISSING', name)
                continue
            hair_img = Image.open(path).convert('RGB').resize((bw, bh))
            keyed = cut.key_out(Image.open(path).convert('RGB').resize((bw, bh)))
            a_px, h_px, b_px = keyed.load(), hair_img.load(), bald.load()
            out = Image.new('RGBA', (bw, bh), (0, 0, 0, 0))
            o_px = out.load()
            brightest = 1
            picked = []
            for y in range(int(bh * 0.68)):
                for x in range(bw):
                    if a_px[x, y][3] < 200 or not allowed(x, y):
                        continue
                    hr, hg, hb = h_px[x, y]
                    br, bg, bb = b_px[x, y]
                    if abs(hr - br) + abs(hg - bg) + abs(hb - bb) > (35 if y < hy0 + hh * 0.30 else 60) and max(hr, hg, hb) - min(hr, hg, hb) < 70:
                        picked.append((x, y, a_px[x, y][3]))
                        brightest = max(brightest, (hr + hg + hb) / 3)
            scale = 255.0 / brightest if brightest else 1.0
            for x, y, a in picked:
                r, g, b = h_px[x, y]
                o_px[x, y] = (min(255, round(r * scale)), min(255, round(g * scale)), min(255, round(b * scale)), a)
            out = trim(keep_main_component(out))
            key = f'mc_hair_{gender}_{i}'
            out.save(os.path.join(OUT, key + '.webp'), quality=82)
            print(key, out.size)
    for key, name in FRAMES.items():
        path = os.path.join(RAW, name)
        if not os.path.exists(path):
            print('MISSING', name)
            continue
        Image.open(path).convert('RGBA').save(os.path.join(OUT, key + '.webp'), lossless=True)
        print(key, 'ok')
    with open(os.path.join(OUT, 'mc_heads.json'), 'w') as f:
        json.dump(heads, f, indent=1)
    print('heads written to mc_heads.json')


if __name__ == '__main__':
    main()
