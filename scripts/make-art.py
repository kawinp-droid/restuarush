"""Generates the game's original anime cel-shaded SVG art into public/assets/.
Style: thin dark outline, flat colors with one hard shadow layer, white highlight strokes,
night-time diner palette. Run: python scripts/make-art.py"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
INK = '#2a1430'
SW = 2.5  # outline width in a 100-unit viewBox
NS = 'stroke="none"'


def svg(name, body, w=100, h=100, scale=3, sw=SW):
    with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{round(w*scale)}" height="{round(h*scale)}">'
                f'<g stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>')


def hl(d, w=4, op=1):
    """White highlight stroke."""
    return f'<path d="{d}" fill="none" stroke="#fffaf0" stroke-width="{w}" stroke-opacity="{op}"/>'


# ---------- burger parts (100 x 40 / 30 strips so they stack) ----------
svg('bun_top', '<path d="M6 37 Q6 4 50 4 Q94 4 94 37 Z" fill="#f7b445"/>'
    f'<path d="M64 7 Q92 12 93 36 H70 Q76 18 64 7 Z" fill="#d88a2c" {NS}/>'
    '<path d="M6 37 Q6 4 50 4 Q94 4 94 37 Z" fill="none"/>'
    + hl('M20 22 Q26 11 40 8', 4)
    + '<g fill="#fff6d8" stroke-width="1.5"><ellipse cx="34" cy="20" rx="3.6" ry="2.2"/><ellipse cx="52" cy="13" rx="3.6" ry="2.2"/>'
      '<ellipse cx="70" cy="22" rx="3.6" ry="2.2"/><ellipse cx="50" cy="28" rx="3.6" ry="2.2"/></g>', 100, 40)
svg('bun_bottom', '<path d="M8 8 H92 Q92 32 70 34 H30 Q8 32 8 8 Z" fill="#f2a43a"/>'
    f'<path d="M10 20 H90 Q86 32 70 33 H30 Q14 32 10 20 Z" fill="#c9762a" {NS}/>'
    '<path d="M8 8 H92 Q92 32 70 34 H30 Q8 32 8 8 Z" fill="none"/>', 100, 40)
svg('lettuce_layer', '<path d="M4 14 Q12 4 20 14 T36 14 T52 14 T68 14 T84 14 T96 14 L94 26 H6 Z" fill="#58c24a"/>'
    f'<path d="M6 21 H94 L94 26 H6 Z" fill="#3a9a3a" {NS}/>'
    '<path d="M4 14 Q12 4 20 14 T36 14 T52 14 T68 14 T84 14 T96 14 L94 26 H6 Z" fill="none"/>'
    + hl('M14 12 Q18 9 22 12', 2.5) + hl('M46 12 Q50 9 54 12', 2.5), 100, 30)
svg('tomato_layer', ''.join(
    f'<rect x="{x}" y="6" width="38" height="17" rx="8.5" fill="#ff5a5a"/>'
    f'<path d="M{x+4} 17 H{x+34} Q{x+32} 23 {x+28} 23 H{x+10} Q{x+6} 23 {x+4} 17 Z" fill="#d43d4a" {NS}/>'
    f'<rect x="{x}" y="6" width="38" height="17" rx="8.5" fill="none"/>'
    + hl(f'M{x+8} 11 H{x+20}', 2.5) for x in (8, 54)), 100, 30)
svg('onion_layer', ''.join(
    f'<ellipse cx="{cx}" cy="15" rx="18" ry="8.5" fill="#c58bdb"/><ellipse cx="{cx}" cy="15" rx="10" ry="4" fill="#f3e2fa"/>'
    f'<path d="M{cx-17} 17 Q{cx} 27 {cx+17} 17 Q{cx} 22 {cx-17} 17 Z" fill="#9a5ab8" {NS}/>' for cx in (28, 72)), 100, 30)


# ---------- patties (100 x 50) ----------
def patty(name, top, shade, extra=''):
    svg(name, f'<rect x="6" y="8" width="88" height="34" rx="16" fill="{top}"/>'
        f'<path d="M8 28 H92 Q92 42 78 42 H22 Q8 42 8 28 Z" fill="{shade}" {NS}/>'
        f'<rect x="6" y="8" width="88" height="34" rx="16" fill="none"/>{extra}', 100, 50)


patty('patty_raw', '#ff9aa6', '#e06a7c',
      '<g fill="#fff0f2" stroke="none"><circle cx="30" cy="18" r="2"/><circle cx="58" cy="24" r="2"/><circle cx="74" cy="16" r="1.6"/><circle cx="44" cy="30" r="1.6"/></g>'
      + hl('M20 15 H38', 3, .8))
patty('patty_side1', '#ff9aa6', '#7b3f22', hl('M20 15 H38', 3, .8))
patty('patty_cooked', '#8a4524', '#5c2b14',
      '<g stroke="#3a1a0c" stroke-width="3.5"><path d="M26 15 L36 33"/><path d="M46 15 L56 33"/><path d="M66 15 L76 33"/></g>'
      + hl('M18 14 H30', 3, .7))
patty('patty_burnt', '#3a2a2a', '#1e1418',
      '<g fill="#ff8a3d" stroke="none"><circle cx="30" cy="22" r="2"/><circle cx="62" cy="30" r="2.4"/><circle cx="76" cy="18" r="1.6"/></g>'
      '<g fill="none" stroke="#b8a8c8" stroke-width="3"><path d="M32 6 q-6 -3 0 -6"/><path d="M64 6 q6 -3 0 -6"/></g>')

# ---------- station pieces ----------
svg('grill_slot', '<rect x="4" y="4" width="92" height="92" rx="12" fill="#45475a"/>'
    f'<path d="M6 64 H94 V84 Q94 94 84 94 H16 Q6 94 6 84 Z" fill="#2e2f3d" {NS}/>'
    '<g fill="#ff7a3d" stroke="none" opacity=".55"><path d="M26 88 q5 -10 10 0 Z"/><path d="M45 88 q5 -13 10 0 Z"/><path d="M64 88 q5 -10 10 0 Z"/></g>'
    '<g stroke="#1a1020" stroke-width="5"><path d="M22 18 V82"/><path d="M41 18 V82"/><path d="M59 18 V82"/><path d="M78 18 V82"/></g>'
    '<g stroke="#8c8fa8" stroke-width="1.6"><path d="M21 18 V40"/><path d="M40 18 V40"/><path d="M58 18 V40"/><path d="M77 18 V40"/></g>'
    '<rect x="4" y="4" width="92" height="92" rx="12" fill="none"/>' + hl('M12 12 H34', 3, .5))
svg('patty_box', '<path d="M8 30 H92 L86 90 H14 Z" fill="#6fb6e8"/>'
    f'<path d="M60 30 H92 L86 90 H62 Z" fill="#4a8fc7" {NS}/>'
    '<path d="M8 30 H92 L86 90 H14 Z" fill="none"/>'
    '<rect x="4" y="22" width="92" height="12" rx="5" fill="#e8f4ff"/>'
    '<rect x="24" y="44" width="52" height="18" rx="9" fill="#ff9aa6"/><rect x="24" y="60" width="52" height="18" rx="9" fill="#ff9aa6"/>'
    f'<path d="M26 72 H74 Q74 78 66 78 H34 Q26 78 26 72 Z" fill="#e06a7c" {NS}/>' + hl('M30 48 H42', 2.5, .8))
svg('plate', '<ellipse cx="80" cy="20" rx="74" ry="14" fill="#f4f1ff"/>'
    f'<path d="M8 22 Q80 44 152 22 Q150 32 80 34 Q10 32 8 22 Z" fill="#c9c2e8" {NS}/>'
    '<ellipse cx="80" cy="20" rx="74" ry="14" fill="none"/>'
    '<ellipse cx="80" cy="18" rx="52" ry="8" fill="#ffffff" stroke-width="1.5"/>', 160, 40)
svg('fryer', '<rect x="8" y="28" width="104" height="84" rx="10" fill="#b9c3d6"/>'
    f'<path d="M70 30 H102 Q110 30 110 38 V102 Q110 110 102 110 H70 Z" fill="#8a94ad" {NS}/>'
    '<rect x="8" y="28" width="104" height="84" rx="10" fill="none"/>'
    '<rect x="18" y="38" width="84" height="34" rx="6" fill="#ffc94a"/>'
    f'<rect x="18" y="58" width="84" height="14" rx="5" fill="#e09a22" {NS}/>'
    '<g fill="#fff3b0" stroke-width="1.5"><circle cx="34" cy="50" r="3.5"/><circle cx="56" cy="46" r="2.6"/><circle cx="82" cy="52" r="3"/></g>'
    '<rect x="18" y="38" width="84" height="34" rx="6" fill="none"/>'
    '<circle cx="32" cy="94" r="7" fill="#ff4f8b"/><rect x="54" y="88" width="44" height="10" rx="4" fill="#2a1430"/>'
    + hl('M16 34 H40', 3, .7), 120, 120)
svg('fries', '<g fill="#ffd64a">'
    '<rect x="26" y="8" width="10" height="44" rx="3"/><rect x="38" y="3" width="10" height="49" rx="3"/>'
    '<rect x="50" y="6" width="10" height="46" rx="3"/><rect x="62" y="10" width="10" height="42" rx="3"/></g>'
    '<g fill="#e8a52a" stroke="none"><rect x="31" y="9" width="4" height="40"/><rect x="43" y="4" width="4" height="45"/><rect x="55" y="7" width="4" height="42"/><rect x="67" y="11" width="4" height="38"/></g>'
    '<path d="M18 40 H82 L74 94 H26 Z" fill="#ff4f8b"/>'
    f'<path d="M58 40 H82 L74 94 H54 Z" fill="#c9306a" {NS}/>'
    '<path d="M18 40 H82 L74 94 H26 Z" fill="none"/>'
    '<path d="M50 56 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 Z" fill="#ffe066" stroke-width="2"/>', 100, 100)
svg('trash', '<path d="M20 28 H80 L76 94 H24 Z" fill="#5fc9a8"/>'
    f'<path d="M56 28 H80 L76 94 H54 Z" fill="#3a9a82" {NS}/>'
    '<path d="M20 28 H80 L76 94 H24 Z" fill="none"/>'
    '<rect x="12" y="16" width="76" height="14" rx="6" fill="#7fe0c2"/><rect x="40" y="6" width="20" height="10" rx="4" fill="#7fe0c2"/>'
    '<g stroke-width="3"><path d="M38 42 V82"/><path d="M50 42 V82"/><path d="M62 42 V82"/></g>' + hl('M18 21 H40', 3, .8))

# ---------- UI ----------
svg('coin', '<circle cx="50" cy="50" r="44" fill="#ffd23f"/>'
    f'<path d="M50 6 A44 44 0 0 1 50 94 A36 44 0 0 0 50 6 Z" fill="#e8a020" {NS}/>'
    '<circle cx="50" cy="50" r="44" fill="none"/><circle cx="50" cy="50" r="30" fill="none" stroke-width="2"/>'
    '<path d="M50 30 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2 Z" fill="#fff4b0" stroke-width="2"/>'
    + hl('M22 34 Q28 20 42 14', 5))
STAR = 'M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z'
svg('star_on', f'<path d="{STAR}" fill="#ffd23f"/>'
    f'<path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 Z" fill="#f0a020" {NS}/>'
    f'<path d="{STAR}" fill="none" stroke-width="3.5"/>' + hl('M38 40 L46 22', 5))
svg('star_off', f'<path d="{STAR}" fill="#5a5478"/>'
    f'<path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 Z" fill="#433d5e" {NS}/>'
    f'<path d="{STAR}" fill="none" stroke-width="3.5"/>')
svg('lock', '<path d="M32 46 V32 a18 18 0 0 1 36 0 V46" fill="none" stroke="#b9c3d6" stroke-width="9"/>'
    '<path d="M32 46 V32 a18 18 0 0 1 36 0 V46" fill="none" stroke-width="2"/>'
    '<rect x="20" y="44" width="60" height="46" rx="8" fill="#ffd23f"/>'
    f'<path d="M52 44 H72 Q80 44 80 52 V82 Q80 90 72 90 H52 Z" fill="#e8a020" {NS}/>'
    '<rect x="20" y="44" width="60" height="46" rx="8" fill="none"/>'
    '<circle cx="50" cy="62" r="6" fill="#2a1430"/><rect x="47" y="64" width="6" height="14" rx="3" fill="#2a1430"/>')
svg('spark', '<path d="M50 4 Q56 44 96 50 Q56 56 50 96 Q44 56 4 50 Q44 44 50 4 Z" fill="#fff6c8" stroke="none"/>')

# ---------- customers (120 x 140 anime busts; faces are separate 120x140 overlays) ----------
# head ellipse cx60 cy68 rx34 ry36; eyes live in the face overlay around y 74.
SKINS = [('#ffe2cf', '#f6c3a6'), ('#ffd9be', '#efb894'), ('#f1c08f', '#d99f6c'), ('#ffe6d6', '#f7c9b0'), ('#e7b088', '#c98d62')]


def bust(shirt, shirt_d, skin, hair_back, hair_front, extra=''):
    s, sd = skin
    return (hair_back
            + f'<path d="M22 140 q0-40 38-40 q38 0 38 40 z" fill="{shirt}"/>'
            f'<path d="M60 100 q38 0 38 40 h-30 z" fill="{shirt_d}" {NS}/>'
            f'<path d="M22 140 q0-40 38-40 q38 0 38 40 z" fill="none"/>'
            f'<path d="M52 100 h16 v8 q-8 6 -16 0 z" fill="{sd}"/>'
            f'<ellipse cx="60" cy="68" rx="34" ry="36" fill="{s}"/>'
            f'<path d="M60 32 q34 0 34 36 q-6 30 -34 36 q18 -30 0 -72 z" fill="{sd}" {NS}/>'
            f'<ellipse cx="60" cy="68" rx="34" ry="36" fill="none"/>'
            + hair_front + extra)


C1 = bust('#e8504f', '#b83a3e', SKINS[0], '',
          '<path d="M24 68 q-4-46 36-46 q42 0 38 46 l-8-16 l-6 12 l-8-18 l-10 14 l-10-16 l-8 16 l-8-14 z" fill="#3b4a8f"/>'
          + hl('M32 32 q10-6 20-6', 4, .7))
C2 = bust('#3ec1c9', '#2a8e9a', SKINS[1],
          '<path d="M24 60 q-8 50 4 74 h16 q-8 -30 -4 -60 z" fill="#ff7eb6"/><path d="M96 60 q8 50 -4 74 h-16 q8 -30 4 -60 z" fill="#ff7eb6"/>',
          '<path d="M24 70 q-4-48 36-48 q40 0 36 48 q-10-6 -14-20 q-10 14 -24 10 q-10 10 -24 0 q-4 6 -10 10 z" fill="#ff7eb6"/>'
          f'<path d="M70 26 q22 6 26 42 q-8 -6 -12 -18 z" fill="#d94f8f" {NS}/>'
          + hl('M34 34 q8-8 18-8', 4, .7)
          + '<circle cx="86" cy="40" r="5" fill="#ffe066"/>')
C3 = bust('#ffc93c', '#e09a22', SKINS[2], '',
          '<path d="M26 64 q0-30 34-30 q34 0 34 30 l-8-4 l-6 8 l-8-10 l-12 8 l-10-8 l-8 10 l-8-8 z" fill="#2a2440"/>'
          '<path d="M22 46 q2-26 38-26 q36 0 38 26 z" fill="#ff4f5a"/>'
          f'<path d="M66 20 q30 2 32 26 h-22 z" fill="#c9303e" {NS}/>'
          '<path d="M22 46 q2-26 38-26 q36 0 38 26 z" fill="none"/>'
          '<path d="M18 46 h64 q-2 8 -32 8 q-30 0 -32 -8 z" fill="#c9303e"/>' + hl('M34 30 q8-5 16-5', 3.5, .7))
C4 = bust('#9b6bff', '#7246d6', SKINS[3],
          '<circle cx="26" cy="32" r="14" fill="#ffd96b"/><circle cx="94" cy="32" r="14" fill="#ffd96b"/>',
          '<path d="M24 72 q-4-50 36-50 q40 0 36 50 q-8-10 -10-22 q-14 10 -30 6 q-14 8 -26 2 q-2 8 -6 14 z" fill="#ffd96b"/>'
          f'<path d="M74 26 q22 10 22 46 q-6-10 -10-22 z" fill="#e0a83a" {NS}/>'
          + hl('M34 32 q8-7 18-7', 4, .8)
          + '<path d="M84 22 l6 4 -6 4 z" fill="#ff7eb6" stroke-width="1.5"/>')
C5 = bust('#4cc96a', '#2f9a4e', SKINS[4], '',
          '<path d="M24 66 q-6-44 36-44 q42 0 36 44 l-10-14 l-4 10 l-10-16 l-8 12 l-10-14 l-6 14 l-10-12 z" fill="#d6dbf0"/>'
          f'<path d="M66 22 q30 4 30 44 l-10-14 l-4 10 z" fill="#a9afcf" {NS}/>'
          '<path d="M22 66 q0-50 38-50 q38 0 38 50" fill="none" stroke="#2a1430" stroke-width="5"/>'
          '<rect x="12" y="58" width="14" height="24" rx="6" fill="#ff4f8b"/><rect x="94" y="58" width="14" height="24" rx="6" fill="#ff4f8b"/>')
for i, body in enumerate([C1, C2, C3, C4, C5], 1):
    svg(f'customer_{i}', body, 120, 140)

EYES = ('<ellipse cx="46" cy="74" rx="7" ry="10" fill="#4a7bd6"/><ellipse cx="74" cy="74" rx="7" ry="10" fill="#4a7bd6"/>'
        '<ellipse cx="46" cy="78" rx="4" ry="5" fill="#1d2b5c" stroke="none"/><ellipse cx="74" cy="78" rx="4" ry="5" fill="#1d2b5c" stroke="none"/>'
        '<circle cx="48" cy="70" r="2.8" fill="#fff" stroke="none"/><circle cx="76" cy="70" r="2.8" fill="#fff" stroke="none"/>')
BLUSH = '<g fill="#ff8fa3" stroke="none" opacity=".6"><ellipse cx="36" cy="88" rx="6" ry="3"/><ellipse cx="84" cy="88" rx="6" ry="3"/></g>'
svg('face_happy', EYES + BLUSH + '<path d="M53 90 q7 8 14 0 z" fill="#c93c5a"/>', 120, 140)
svg('face_ok', EYES + '<path d="M38 60 q8 -4 14 0 M68 60 q6 -4 14 0" fill="none" stroke-width="2.5"/>'
    '<path d="M55 93 h10" fill="none"/>', 120, 140)
svg('face_angry', '<path d="M36 70 h20 q-2 10 -10 10 q-8 0 -10 -10 z M64 70 h20 q-2 10 -10 10 q-8 0 -10 -10 z" fill="#4a7bd6"/>'
    '<g fill="#1d2b5c" stroke="none"><circle cx="46" cy="74" r="3.5"/><circle cx="74" cy="74" r="3.5"/></g>'
    '<path d="M34 60 L54 66 M86 60 L66 66" stroke-width="4"/>'
    '<path d="M52 96 q8 -8 16 0" fill="none" stroke-width="3"/>'
    '<path d="M88 36 l6 6 M96 34 l-2 8 M88 46 l8 -2" stroke="#ff3b5c" stroke-width="3.5"/>', 120, 140)
svg('sweat', '<path d="M20 6 Q34 30 20 38 Q6 30 20 6 Z" fill="#7fd6ff"/>' + hl('M15 26 Q14 20 17 16', 2.5), 40, 44)

# ---------- phase 2 ----------
svg('soda_machine', '<rect x="10" y="6" width="100" height="120" rx="12" fill="#ff4f8b"/>'
    f'<path d="M76 8 H98 Q108 8 108 18 V114 Q108 124 98 124 H76 Z" fill="#c9306a" {NS}/>'
    '<rect x="10" y="6" width="100" height="120" rx="12" fill="none"/>'
    '<rect x="22" y="16" width="76" height="32" rx="6" fill="#2a2450"/>'
    '<g fill="#7fd6ff" stroke="none"><circle cx="40" cy="32" r="5"/><circle cx="58" cy="26" r="3.5"/><circle cx="76" cy="34" r="4.5"/></g>'
    '<rect x="28" y="56" width="64" height="60" rx="6" fill="#3a2a4a"/><rect x="53" y="56" width="14" height="14" rx="2" fill="#b9c3d6"/>'
    + hl('M18 14 H36', 3, .7), 120, 130)
svg('soda_cup', '<path d="M56 16 L68 0" stroke-width="6"/><path d="M56 16 L68 0" stroke="#fffaf0" stroke-width="2.5"/>'
    '<path d="M22 24 H78 L70 96 H30 Z" fill="#f4f1ff"/>'
    '<path d="M24 46 H76 L73 72 H27 Z" fill="#ff4f8b" stroke-width="2"/>'
    f'<path d="M58 24 H78 L70 96 H54 Z" fill="#c9c2e8" opacity=".6" {NS}/>'
    '<path d="M22 24 H78 L70 96 H30 Z" fill="none"/>'
    '<rect x="17" y="14" width="66" height="12" rx="5" fill="#ff4f8b"/>' + hl('M30 34 L34 88', 3, .9), 100, 100)
svg('oven', '<rect x="6" y="6" width="148" height="108" rx="14" fill="#c9604a"/>'
    f'<path d="M110 8 H140 Q152 8 152 20 V100 Q152 112 140 112 H110 Z" fill="#9a4234" {NS}/>'
    '<g stroke="#9a4234" stroke-width="2"><path d="M14 30 H146 M14 54 H30 M130 54 H146 M14 78 H24 M136 78 H146"/></g>'
    '<rect x="6" y="6" width="148" height="108" rx="14" fill="none"/>'
    '<path d="M24 102 V56 a56 40 0 0 1 112 0 V102 Z" fill="#1e1428"/>'
    f'<ellipse cx="80" cy="96" rx="48" ry="14" fill="#ff7a3d" opacity=".45" {NS}/>'
    '<g fill="#ffc94a" stroke-width="2"><path d="M52 100 q6 -20 12 0 Z"/><path d="M74 100 q6 -26 12 0 Z"/><path d="M96 100 q6 -20 12 0 Z"/></g>', 160, 120)
svg('dough', '<circle cx="50" cy="50" r="40" fill="#fbe6c2"/>'
    f'<path d="M50 10 A40 40 0 0 1 50 90 A30 40 0 0 0 50 10 Z" fill="#e8c88f" {NS}/>'
    '<circle cx="50" cy="50" r="40" fill="none"/>' + hl('M24 40 Q28 26 40 20', 4))
svg('pizza_base', '<circle cx="50" cy="50" r="44" fill="#f2a43a"/>'
    '<circle cx="50" cy="50" r="34" fill="#e8434a" stroke-width="2"/>'
    '<g fill="#ffe27a" stroke-width="1.5"><path d="M30 40 q10 -14 22 -4 q10 -6 14 6 q-6 10 -18 6 q-12 4 -18 -8 z"/>'
    '<path d="M36 62 q10 -6 18 2 q8 -4 12 4 q-8 10 -18 6 q-10 2 -12 -12 z"/></g>'
    f'<path d="M50 6 A44 44 0 0 1 50 94 A38 44 0 0 0 50 6 Z" fill="#c9762a" opacity=".55" {NS}/>')
svg('pizza_burnt', '<circle cx="50" cy="50" r="44" fill="#2e2030"/>'
    '<g fill="#ff8a3d" stroke="none"><circle cx="36" cy="44" r="2.5"/><circle cx="60" cy="58" r="3"/></g>'
    '<g fill="none" stroke="#b8a8c8" stroke-width="3"><path d="M40 20 q-6 -6 0 -12"/><path d="M60 20 q6 -6 0 -12"/></g>')
svg('pepperoni', '<circle cx="50" cy="50" r="36" fill="#e0384a"/>'
    f'<path d="M50 14 A36 36 0 0 1 50 86 A28 36 0 0 0 50 14 Z" fill="#a8243a" {NS}/>'
    '<circle cx="50" cy="50" r="36" fill="none"/>'
    '<g fill="#8a1f30" stroke="none"><circle cx="40" cy="44" r="5"/><circle cx="58" cy="58" r="5"/><circle cx="44" cy="64" r="4"/></g>'
    + hl('M28 40 Q32 28 42 24', 4))
svg('mushroom', '<rect x="38" y="48" width="24" height="38" rx="8" fill="#fff3e2"/>'
    '<path d="M12 54 Q12 14 50 14 Q88 14 88 54 Z" fill="#c9926a"/>'
    f'<path d="M62 16 Q88 22 88 54 H66 Q72 32 62 16 Z" fill="#9a6a48" {NS}/>'
    '<path d="M12 54 Q12 14 50 14 Q88 14 88 54 Z" fill="none"/>' + hl('M24 38 Q28 26 38 22', 4))
svg('icecream_machine', '<rect x="16" y="6" width="88" height="112" rx="14" fill="#cfe8ff"/>'
    f'<path d="M74 8 H90 Q102 8 102 20 V104 Q102 116 90 116 H74 Z" fill="#9cc4ec" {NS}/>'
    '<rect x="16" y="6" width="88" height="112" rx="14" fill="none"/>'
    '<rect x="28" y="16" width="64" height="40" rx="8" fill="#2a2450"/>'
    '<path d="M40 44 q10 -16 20 -2 q10 -16 20 2" fill="none" stroke="#ff8fc8" stroke-width="5"/>'
    '<rect x="50" y="58" width="20" height="18" rx="3" fill="#b9c3d6"/><rect x="26" y="98" width="68" height="12" rx="4" fill="#b9c3d6"/>'
    + hl('M24 14 H40', 3, .8), 120, 130)
SCOOPS = [('#ffb3cf', '#e57fa8'), ('#fff1c4', '#e8cf86'), ('#a8ecd0', '#6cc6a4')]
for n in (1, 2, 3):
    sc = ''
    for k in range(n):
        cy = 70 - 22 * k
        c, d = SCOOPS[k]
        sc += (f'<circle cx="50" cy="{cy}" r="20" fill="{c}"/>'
               f'<path d="M50 {cy-20} A20 20 0 0 1 50 {cy+20} A14 20 0 0 0 50 {cy-20} Z" fill="{d}" {NS}/>'
               f'<circle cx="50" cy="{cy}" r="20" fill="none"/>' + hl(f'M38 {cy-6} Q40 {cy-14} 48 {cy-16}', 3.5))
    svg(f'cone_{n}', sc + '<path d="M30 76 H70 L50 126 Z" fill="#f2b45a"/>'
        f'<path d="M52 76 H70 L50 126 Z" fill="#c9862a" {NS}/>'
        '<path d="M30 76 H70 L50 126 Z" fill="none"/><path d="M38 84 L58 104 M62 84 L44 112" stroke-width="2"/>', 100, 130)

# ---------- backgrounds (rendered at lower scale; they are big) ----------
WW, WH = 1280, 296          # wall behind the customers
lights = ''.join(f'<circle cx="{x}" cy="{18 + (10 if (x // 64) % 2 else 0) + 64}" r="6" fill="{c}"/>'
                 f'<circle cx="{x}" cy="{18 + (10 if (x // 64) % 2 else 0) + 64}" r="14" fill="{c}" opacity=".25" stroke="none"/>'
                 for x, c in zip(range(32, WW, 64), ['#ffd23f', '#ff7eb6', '#7fd6ff'] * 7))
windows = ''.join(f'<rect x="{x}" y="104" width="190" height="120" rx="10"/>'
                  f'<path d="M{x + 95} 104 V224 M{x} 164 H{x + 190}" fill="none"/>' for x in (60, 545, 1030))
stars = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in
                ((90, 130, 2.5), (200, 150, 2), (600, 124, 2.4), (690, 190, 2), (1070, 140, 2.2), (1180, 120, 2), (150, 200, 1.8)))
svg('bg_wall', f'<rect x="-2" y="-2" width="{WW + 4}" height="{WH + 4}" fill="#2b2350" stroke="none"/>'
    f'<rect x="-2" y="226" width="{WW + 4}" height="72" fill="#3a2a5e" stroke="none"/>'
    f'<path d="M-2 226 H{WW + 2}" stroke="#5a4488" stroke-width="5"/>'
    + ''.join(f'<path d="M{x} 230 V296" stroke="#2f2252" stroke-width="3"/>' for x in range(80, WW, 160))
    + f'<g stroke="#4a3a7e" stroke-width="4" fill="#1d1838">{windows}</g>'
    + f'<g fill="#ffe9a8" stroke="none" opacity=".9">{stars}<circle cx="1180" cy="150" r="13"/></g>'
    + f'<path d="M-2 74 Q320 100 640 78 T{WW + 2} 74" fill="none" stroke="#1a1430" stroke-width="2"/>' + lights,
    WW, WH, scale=1.5, sw=2)
svg('counter', f'<rect x="-2" y="0" width="{WW + 4}" height="12" fill="#ffe2c4"/>'
    f'<rect x="-2" y="9" width="{WW + 4}" height="3" fill="#e8b88a" stroke="none"/>'
    f'<rect x="-2" y="12" width="{WW + 4}" height="20" fill="#a24a5a"/>'
    f'<rect x="-2" y="24" width="{WW + 4}" height="8" fill="#7a3046" stroke="none"/>'
    f'<path d="M-2 3 H{WW + 2}" stroke="#fffaf0" stroke-width="2" stroke-opacity=".8"/>', WW, 32, scale=1.5, sw=2)
KH = 394
tiles = ''.join(f'<rect x="{x}" y="{y}" width="64" height="64" fill="{"#4a4470" if ((x + y) // 64) % 2 == 0 else "#3e3a62"}" stroke="none"/>'
                for y in range(0, KH + 64, 64) for x in range(0, WW, 64))
svg('bg_kitchen', tiles
    + f'<rect x="0" y="{KH - 106}" width="{WW}" height="106" fill="#2a2448" stroke="none" opacity=".55"/>'
    + f'<path d="M0 {KH - 106} H{WW}" stroke="#6a5aa8" stroke-width="3"/>'
    + f'<rect x="0" y="0" width="{WW}" height="12" fill="#2a2448" stroke="none" opacity=".6"/>', WW, KH, scale=1.5, sw=2)
rays = ''.join(f'<path d="M400 400 L{400 + 600 * __import__("math").cos(a)} {400 + 600 * __import__("math").sin(a)} '
               f'L{400 + 600 * __import__("math").cos(a + 0.2)} {400 + 600 * __import__("math").sin(a + 0.2)} Z" fill="#ffffff" opacity=".07" stroke="none"/>'
               for a in [i * 0.4 for i in range(16)])
svg('rays', rays, 800, 800, scale=1, sw=0)

print('ok', len(os.listdir(OUT)))
