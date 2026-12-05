"""Generates the game's original flat-cartoon SVG art into public/assets/.
Run: python scripts/make-art.py"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
INK = '#3b2414'
SW = 4  # outline width in 100-unit viewBox


def svg(name, body, w=100, h=100):
    with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*2}" height="{h*2}">'
                f'<g stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>')


# ---------- burger parts (100 x 40 strips so they stack) ----------
svg('bun_top', '<path d="M6 36 Q6 4 50 4 Q94 4 94 36 Z" fill="#f6b93b"/>'
    '<g fill="#fff6d8" stroke-width="2"><ellipse cx="32" cy="16" rx="4" ry="2.5"/><ellipse cx="52" cy="11" rx="4" ry="2.5"/><ellipse cx="70" cy="18" rx="4" ry="2.5"/></g>', 100, 40)
svg('bun_bottom', '<path d="M8 6 H92 Q92 30 70 32 H30 Q8 30 8 6 Z" fill="#f6b93b"/>', 100, 40)
svg('lettuce_layer', '<path d="M4 14 Q12 4 20 14 T36 14 T52 14 T68 14 T84 14 T96 14 L94 26 H6 Z" fill="#6ab04c"/>', 100, 30)
svg('tomato_layer', '<rect x="8" y="6" width="38" height="16" rx="8" fill="#e94f37"/><rect x="54" y="6" width="38" height="16" rx="8" fill="#e94f37"/>', 100, 30)
svg('onion_layer', '<g fill="none" stroke="#b07cc6" stroke-width="5"><ellipse cx="28" cy="15" rx="18" ry="8"/><ellipse cx="72" cy="15" rx="18" ry="8"/></g>'
    '<g fill="none" stroke="#e8d3f0" stroke-width="2"><ellipse cx="28" cy="15" rx="10" ry="4"/><ellipse cx="72" cy="15" rx="10" ry="4"/></g>', 100, 30)

# ---------- patties (100 x 50) ----------
def patty(name, top, bottom, extra=''):
    svg(name, f'<rect x="6" y="8" width="88" height="34" rx="16" fill="{bottom}"/>'
        f'<rect x="6" y="8" width="88" height="20" rx="10" fill="{top}" stroke="none"/>'
        f'<rect x="6" y="8" width="88" height="34" rx="16" fill="none"/>{extra}', 100, 50)

patty('patty_raw', '#f29b9b', '#f29b9b', '<g stroke="#d66" stroke-width="2"><circle cx="30" cy="22" r="1"/><circle cx="60" cy="28" r="1"/><circle cx="75" cy="18" r="1"/></g>')
patty('patty_side1', '#f29b9b', '#8a4b2a')
patty('patty_cooked', '#8a4b2a', '#8a4b2a', '<g stroke="#5a2e17" stroke-width="3"><path d="M24 16 L36 34"/><path d="M44 16 L56 34"/><path d="M64 16 L76 34"/></g>')
patty('patty_burnt', '#2d2420', '#2d2420', '<g fill="none" stroke="#8d8d8d" stroke-width="3"><path d="M30 4 q-6 -4 0 -8"/><path d="M60 4 q6 -4 0 -8"/></g>')

# ---------- station pieces ----------
svg('grill_slot', '<rect x="4" y="4" width="92" height="92" rx="14" fill="#4a4a52"/>'
    '<g stroke="#2a2a30" stroke-width="5"><path d="M20 22 V78"/><path d="M40 22 V78"/><path d="M60 22 V78"/><path d="M80 22 V78"/></g>'
    '<rect x="4" y="4" width="92" height="92" rx="14" fill="none"/>')
svg('patty_box', '<rect x="6" y="20" width="88" height="70" rx="10" fill="#d9e6f2"/><path d="M6 40 H94" />'
    '<rect x="22" y="48" width="56" height="22" rx="10" fill="#f29b9b"/>'
    '<rect x="22" y="58" width="56" height="22" rx="10" fill="#f29b9b"/>')
svg('plate', '<ellipse cx="80" cy="20" rx="74" ry="14" fill="#ffffff"/><ellipse cx="80" cy="18" rx="54" ry="8" fill="#eef3f6" stroke-width="2"/>', 160, 40)
svg('fryer', '<rect x="8" y="30" width="104" height="80" rx="10" fill="#b8c2cc"/>'
    '<rect x="20" y="40" width="80" height="34" rx="6" fill="#f2c14e"/>'
    '<path d="M28 50 q8 -6 16 0 t16 0 t16 0 t16 0" fill="none" stroke="#c98f1e" stroke-width="3"/>'
    '<circle cx="34" cy="94" r="7" fill="#e94f37"/><rect x="58" y="88" width="40" height="10" rx="4" fill="#3b2414"/>', 120, 120)
svg('fries', '<g fill="#f6d365">'
    '<rect x="26" y="8" width="10" height="44" rx="3"/><rect x="38" y="4" width="10" height="48" rx="3"/>'
    '<rect x="50" y="6" width="10" height="46" rx="3"/><rect x="62" y="10" width="10" height="42" rx="3"/></g>'
    '<path d="M18 40 H82 L74 94 H26 Z" fill="#e94f37"/><path d="M38 58 q12 12 24 0" fill="none" stroke="#fff" stroke-width="4"/>', 100, 100)
svg('trash', '<rect x="20" y="28" width="60" height="66" rx="8" fill="#8fa3ad"/>'
    '<rect x="12" y="16" width="76" height="14" rx="6" fill="#6d828c"/><rect x="40" y="6" width="20" height="10" rx="4" fill="#6d828c"/>'
    '<g stroke-width="3"><path d="M36 42 V82"/><path d="M50 42 V82"/><path d="M64 42 V82"/></g>')

# ---------- UI ----------
svg('coin', '<circle cx="50" cy="50" r="44" fill="#f6b93b"/><circle cx="50" cy="50" r="30" fill="#ffd56b" stroke-width="3"/>'
    '<path d="M50 32 V68 M40 40 h16 q8 0 8 6 t-8 6 h-12 q-8 0 -8 6 t8 6 h16" fill="none" stroke-width="4"/>')
STAR = 'M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z'
svg('star_on', f'<path d="{STAR}" fill="#ffd23f"/>')
svg('star_off', f'<path d="{STAR}" fill="#c9b8a6"/>')
svg('lock', '<rect x="20" y="44" width="60" height="46" rx="8" fill="#c9b8a6"/><path d="M32 44 V30 a18 18 0 0 1 36 0 V44" fill="none" stroke-width="6"/>')

# ---------- customers (120 x 140 blob bodies; faces are separate overlays) ----------
COLORS = ['#7ec4cf', '#f78fb3', '#a29bfe', '#78e08f', '#f8a65d']
for i, c in enumerate(COLORS, 1):
    ear = '' if i % 2 else f'<circle cx="28" cy="26" r="12" fill="{c}"/><circle cx="92" cy="26" r="12" fill="{c}"/>'
    hat = '<path d="M34 24 Q60 -6 86 24 Z" fill="#fff6d8"/>' if i == 3 else ''
    svg(f'customer_{i}', ear + f'<path d="M14 136 Q8 30 60 20 Q112 30 106 136 Z" fill="{c}"/>' + hat
        + '<ellipse cx="60" cy="112" rx="26" ry="14" fill="#ffffff" opacity="0.35" stroke="none"/>', 120, 140)

svg('face_happy', '<circle cx="40" cy="40" r="10" fill="#3b2414"/><circle cx="80" cy="40" r="10" fill="#3b2414"/>'
    '<path d="M44 58 Q60 74 76 58" fill="none" stroke-width="8"/>'
    '<g fill="#ff9aa2" stroke="none" opacity="0.7"><ellipse cx="28" cy="56" rx="10" ry="6"/><ellipse cx="92" cy="56" rx="10" ry="6"/></g>', 120, 90)
svg('face_ok', '<circle cx="40" cy="40" r="10" fill="#3b2414"/><circle cx="80" cy="40" r="10" fill="#3b2414"/>'
    '<path d="M46 64 H74" fill="none" stroke-width="8"/>', 120, 90)
svg('face_angry', '<path d="M28 26 L48 36" stroke-width="8"/><path d="M92 26 L72 36" stroke-width="8"/>'
    '<circle cx="42" cy="46" r="10" fill="#3b2414"/><circle cx="78" cy="46" r="10" fill="#3b2414"/>'
    '<path d="M44 72 Q60 58 76 72" fill="none" stroke-width="8"/>', 120, 90)
svg('sweat', '<path d="M20 8 Q34 30 20 38 Q6 30 20 8 Z" fill="#74c0fc"/>', 40, 44)

# ---------- phase 2 ----------
svg('soda_machine', '<rect x="10" y="6" width="100" height="120" rx="12" fill="#e94f37"/>'
    '<rect x="24" y="18" width="72" height="30" rx="6" fill="#ffe9c7"/>'
    '<path d="M40 33 q10 -10 20 0 t20 0" fill="none" stroke="#e94f37" stroke-width="4"/>'
    '<rect x="30" y="56" width="60" height="60" rx="6" fill="#5a2e17"/><rect x="54" y="56" width="12" height="12" fill="#b8c2cc"/>', 120, 130)
svg('soda_cup', '<path d="M22 24 H78 L70 96 H30 Z" fill="#ffffff"/><path d="M26 40 H74 L69 90 H31 Z" fill="#8a4b2a" stroke="none"/>'
    '<path d="M22 24 H78 L70 96 H30 Z" fill="none"/><rect x="18" y="14" width="64" height="12" rx="5" fill="#e94f37"/>'
    '<path d="M56 14 L66 0" stroke-width="5"/>', 100, 100)
svg('oven', '<rect x="6" y="6" width="148" height="108" rx="12" fill="#b0603a"/>'
    '<path d="M22 100 V52 a58 40 0 0 1 116 0 V100 Z" fill="#2d2420"/>'
    '<g fill="#f6b93b" stroke="none"><path d="M50 98 q6 -18 12 0 Z"/><path d="M76 98 q6 -24 12 0 Z"/><path d="M102 98 q6 -18 12 0 Z"/></g>', 160, 120)
svg('dough', '<circle cx="50" cy="50" r="40" fill="#f5deb3"/><path d="M34 46 q6 -6 12 0" fill="none" stroke-width="3"/>')
svg('pizza_base', '<circle cx="50" cy="50" r="44" fill="#f6b93b"/><circle cx="50" cy="50" r="34" fill="#e94f37" stroke="none"/>'
    '<g fill="#ffe58a" stroke="none"><circle cx="40" cy="40" r="10"/><circle cx="62" cy="46" r="11"/><circle cx="46" cy="64" r="10"/></g>')
svg('pizza_burnt', '<circle cx="50" cy="50" r="44" fill="#2d2420"/><g fill="none" stroke="#8d8d8d" stroke-width="3"><path d="M40 20 q-6 -6 0 -12"/><path d="M60 20 q6 -6 0 -12"/></g>')
svg('pepperoni', '<circle cx="50" cy="50" r="36" fill="#c0392b"/><g fill="#8e2a20" stroke="none"><circle cx="40" cy="42" r="5"/><circle cx="60" cy="56" r="5"/><circle cx="46" cy="62" r="4"/></g>')
svg('mushroom', '<path d="M14 52 Q14 14 50 14 Q86 14 86 52 Z" fill="#d7c4b0"/><rect x="38" y="52" width="24" height="34" rx="8" fill="#f2e6d9"/>')
svg('icecream_machine', '<rect x="16" y="6" width="88" height="110" rx="14" fill="#cfe8ff"/>'
    '<rect x="30" y="18" width="60" height="40" rx="8" fill="#ffffff"/><path d="M40 38 q10 -12 20 0 t20 0" fill="none" stroke="#f78fb3" stroke-width="5"/>'
    '<rect x="50" y="58" width="20" height="18" fill="#b8c2cc"/><rect x="26" y="96" width="68" height="12" rx="4" fill="#b8c2cc"/>', 120, 130)
for n in (1, 2, 3):
    scoops = ''.join(f'<circle cx="50" cy="{70 - 22*k}" r="20" fill="{["#ffd6e0", "#fff3c4", "#c9f2e1"][k]}"/>' for k in range(n))
    svg(f'cone_{n}', scoops + '<path d="M30 76 H70 L50 126 Z" fill="#e0a458"/><path d="M38 84 L58 104 M62 84 L44 112" stroke-width="2"/>', 100, 130)

print('ok', len(os.listdir(OUT)))
