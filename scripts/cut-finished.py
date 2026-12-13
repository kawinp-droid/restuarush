"""Cut the owner's finished modular pose sheets (art-src/chef/incoming/) into per-pose pictures.

Each pose sheet is a 4x3 grid on green: contest row, casual row (the 4th cell is an extra casual
shock pose the game does not use), All Star row (stand/intro/cook/trophy). The All Star shock
poses arrived later as one combined 2x2 sheet (1797136235315.jpg).
Sheets were generated finished (silver hair, grey irises) at the owner's direction: the game
only tints the hair and recolours the eyes at runtime (view/chef.ts).

  python scripts/cut-finished.py
"""
import importlib.util
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


cut = load('cut_art', 'cut-art.py')
chef = load('cut_chef', 'cut-chef.py')
SRC = os.path.join(cut.SRC, 'chef', 'incoming')
OUT = os.path.join(ROOT, 'public', 'assets')

# sheet file -> (gender, style slug); cells in reading order (the casual-shock cell is skipped)
SHEETS = {
    'f': ('ponytail', '1797134777548.jpg'),
    'f': ('bob', '1797134781720.jpg'),
    'm': ('spiky', '1797134786638.jpg'),
    'm': ('crew', '1797134789834.jpg'),
}
SHEET_LIST = [
    ('f', 'ponytail', '1797134777548.jpg'),
    ('f', 'bob', '1797134781720.jpg'),
    ('m', 'spiky', '1797134786638.jpg'),
    ('m', 'crew', '1797134789834.jpg'),
]
POSES = ['stand', 'cook', 'trophy', 'shock', 'suitcase', 'wow', 'cheer', None,
         'as_stand', 'as_intro', 'as_cook', 'as_trophy']


# the combined All Star shock sheet: (gender, style) in reading order over its 2x2 cells
AS_SHOCK_SHEET = ('1797136235315.jpg', [('f', 'ponytail'), ('f', 'bob'), ('m', 'spiky'), ('m', 'crew')])


def cut_cell(cell, key):
    rgba = chef.trim(chef.keep_main_component(cut.key_out(cell)))
    rgba.save(os.path.join(OUT, key + '.webp'), quality=82)
    print(key, rgba.size)


def main():
    os.makedirs(OUT, exist_ok=True)
    shock_name, shock_cells = AS_SHOCK_SHEET
    shock_path = os.path.join(SRC, shock_name)
    if os.path.exists(shock_path):
        sheet = Image.open(shock_path).convert('RGB')
        w, h = sheet.size
        for i, (gender, style) in enumerate(shock_cells):
            r, c = divmod(i, 2)
            cut_cell(sheet.crop((c * w // 2, r * h // 2, (c + 1) * w // 2, (r + 1) * h // 2)),
                     f'fin_{gender}_as_shock_{style}')
    for gender, style, name in SHEET_LIST:
        path = os.path.join(SRC, name)
        if not os.path.exists(path):
            print('MISSING', name)
            continue
        sheet = Image.open(path).convert('RGB')
        w, h = sheet.size
        cw, ch = w // 4, h // 3
        for i, pose in enumerate(POSES):
            if pose is None:
                continue
            r, c = divmod(i, 4)
            cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            rgba = chef.trim(chef.keep_main_component(cut.key_out(cell)))
            key = f'fin_{gender}_{pose}_{style}'
            rgba.save(os.path.join(OUT, key + '.webp'), quality=82)
            print(key, rgba.size)


if __name__ == '__main__':
    main()
