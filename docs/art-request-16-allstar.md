# ขอภาพเพิ่ม #16: ศึกเชฟเดือด All Star (v0.7.0)

> โหมดยากที่เปิดหลังคว้าแชมป์ครั้งแรก ผู้เข้าแข่งขันชุดใหม่ทั้งหมด (เก๋า เจนสนาม) กรรมการชุดใหม่ และสนามใหม่ที่อลังการกว่าเดิม
> **ส่งทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude ตัดและตั้งชื่อให้เอง
> ระหว่างที่ยังไม่มีภาพ เกมจะใช้ภาพศึกเชฟเดือดชุดเดิมไปก่อน

| เซ็ต | ในแผ่นมี |
|---|---|
| A | ฉากครัวสนาม All Star 1 ภาพ (เต็มภาพ) |
| B | กรรมการ 3 คน × 3 ท่า (ตาราง 3×3) |
| C | ผู้เข้าแข่งขัน 5 คน ยืนปกติ (แถวเดียว) |
| D | ผู้เข้าแข่งขัน 5 คน ท่าเปิดตัว (แถวเดียว) |
| E | ฉากหลังคัตซีน 5 ช่อง (ตาราง 3+2) |
| F | ท่าพิเศษในคัตซีน 8 ท่า (ตาราง 4×2) |
| G | รางวัล All Star 4 ชิ้น (แถวเดียว) |

รวม 7 ภาพ ตั้งชื่อไฟล์เป็น `allstar-A.png` ถึง `allstar-G.png` แล้ววางไว้ที่ `art-src/allstar/`

**ห้ามอ้างอิงรายการหรือเชฟคนดังจริง** ตัวละครทุกตัวคิดใหม่หมด

## วิธีสร้าง (เหมือนชุด #12)
- ใช้ AI ตัวเดิม ในแชทเดิม พิมพ์ **"same style as before"**
- ตัวละคร: แนบ `regular-reference.jpg` แล้วพิมพ์ **"same art style and proportions as this character"**
- พื้นหลังเขียวล้วน (#00FF00) ยกเว้นเซ็ต A และ E
- ไม่มีตัวหนังสือในภาพ
- ด้านยาวอย่างน้อย 2048 px

### Master Style (วางหน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

### ชุดแข่ง All Star (ทุกคนในเซ็ต C, D, F ใส่แบบเดียวกัน)
**เสื้อเชฟสีดำ ผ้ากันเปื้อนยาวสีขาว** ขลิบทองบางๆ มีเข็มกลัดดาวทองที่อก
(ชุดปกติคือเสื้อขาว ผ้ากันเปื้อนแดง ชุดนี้กลับสีให้ดูเป็นมืออาชีพกว่า)

---

## ชุด A: ครัวสนาม All Star (`allstar_bg`)
```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline, a grand televised all-star cooking
arena kitchen seen from the front, long black marble and stainless counters across the middle, a big audience
stand in the dark behind with glowing light sticks, huge gold and deep-blue stage lights, a giant gold star emblem
on the back wall (no letters), empty of people, wide 16:9, no text, no logo
```

## ชุด B: กรรมการ 3 คน (ตาราง 3×3)
แถวละ 1 คน แต่ละแถวมี 3 ท่า: **1) เดิน (หันข้างขวา) 2) ยืนกอดอก 3) หัวร้อน ชี้นิ้ว**

| แถว | ชื่อในเกม | กรรมการ |
|---|---|---|
| 1 | `as_chef_fr_walk/idle/angry` | **เชฟเซราฟีน** สายฝรั่งเศส หญิงสูงวัย ผมสีเงินมวยสูง หมวกเชฟสูง ผ้าพันคอสีน้ำเงิน-ขาว-แดง ต่างหูมุก |
| 2 | `as_chef_jp_walk/idle/angry` | **ปรมาจารย์ทาเคชิ** สายญี่ปุ่น ชายสูงวัย เคราขาวยาว คิ้วหนา เสื้อเชฟทรงกิโมโนสีกรมท่า |
| 3 | `as_chef_th_walk/idle/angry` | **เชฟใหญ่ประเสริฐ** สายไทย ชายวัยกลางคน ผมเรียบเนี๊ยบ เสื้อเชฟสีครีมขลิบลายไทยสีทอง ผ้าคาดเอวไหมไทยสีม่วง |

```
[Master Style] a character sheet in a 3x3 grid, clear green gaps, every figure full body and the same size.
Each row is one legendary, imposing but lovable grand-master judge chef, in 3 poses left to right:
1) walking to the right in side view, 2) standing with arms crossed, 3) angry, pointing a finger, steam from the head.
Row 1: an elderly French woman chef, silver hair in a tall bun, a tall toque, blue-white-red neckerchief, pearl earrings.
Row 2: an elderly Japanese master chef with a long white beard and thick brows, a navy kimono-style chef jacket.
Row 3: a middle-aged Thai grand chef with neat slicked hair, a cream chef jacket with gold Thai trim and a purple Thai silk sash.
```

## ชุด C: ผู้เข้าแข่งขัน 5 คน ยืนปกติ (แถวเดียว)
ยืนเต็มตัว หันหน้า ใส่ชุดแข่ง All Star ทุกคน ใช้ในครัวตอนเล่น

| ชื่อในเกม | ตัวละคร |
|---|---|
| `as_player` | ตัวผู้เล่น (ผู้หญิงผมหางม้าคนเดิม) ยิ้มมั่นใจกว่าเดิม |
| `as_tm1` | **ไฟ** ผู้ชาย ผมแดงตั้งชัน แผลเป็นเล็กที่คิ้ว ยิ้มมุมปาก (สายย่าง) |
| `as_tm2` | **เพิร์ล** ผู้หญิง ผมสั้นสีเงิน เหน็บมีดประจำตัวที่เอว ท่าทางนิ่ง (สายซอส) |
| `as_tm3` | **ลิน** ผู้หญิง ผมยาวรวบหางม้าสูง สายตาคม ผ้าโพกหัวสีดำ (สายผัก มีดเร็ว) |
| `as_tm4` | **ทอง** ผู้ชายร่างใหญ่ หนวดเคราเข้ม ใจดี แขนเสื้อพับ (สายขนมอบ) |

```
[Master Style] a row of 5 seasoned, battle-hardened cooking-contest veterans, full body, facing the viewer, same size,
all wearing the same black chef jacket and a long white apron with thin gold trim and a gold star pin, clear green gaps:
1) the confident ponytail girl from before, 2) a man with spiky red hair and a small scar on the eyebrow, smirking,
3) a calm woman with short silver hair and a chef knife in a holster at her waist,
4) a sharp-eyed woman with a long high ponytail and a black head wrap, 5) a big bearded friendly man with rolled-up sleeves
```

## ชุด D: ท่าเปิดตัว 5 ท่า (แถวเดียว)
ตัวเดิมจากชุด C เรียงลำดับเดียวกัน ท่าเท่ๆ ตอนถูกเรียกชื่อในคัตซีน

| ชื่อในเกม | ท่า |
|---|---|
| `as_player_intro` | ตัวผู้เล่นชี้นิ้วขึ้นฟ้า อีกมือเท้าเอว |
| `as_tm1_intro` | ไฟถือกระทะเหล็ก มีเปลวไฟพุ่งจากกระทะ |
| `as_tm2_intro` | เพิร์ลถือทัพพีเทซอสเป็นสายโค้งสวย |
| `as_tm3_intro` | ลินควงมีดสองเล่มไขว้กัน (ไม่น่ากลัว) |
| `as_tm4_intro` | ทองชูถาดครัวซองต์ร้อนๆ ยิ้มกว้าง |

```
[Master Style] a row of 5 full-body dramatic introduction poses of the same 5 veterans in the same order and outfit, same size,
clear green gaps: 1) the ponytail girl pointing to the sky, other hand on hip, 2) the red-haired man holding a cast-iron pan
with a burst of flame, 3) the silver-haired woman pouring an elegant arc of sauce from a ladle,
4) the ponytail woman crossing two kitchen knives in a cool pose (not scary), 5) the big bearded man lifting a tray of hot croissants, big grin
```

## ชุด E: ฉากหลังคัตซีน 5 ช่อง (ตาราง 3+2)
แต่ละช่องเป็นภาพ 16:9 คั่นด้วยเส้นเขียวหนา ไม่มีคนในภาพ เว้นกลางช่องว่างไว้ให้ตัวละครยืน

| ช่อง | ชื่อในเกม | ฉาก |
|---|---|---|
| 1 | `as_bg_gate` | สนามแข่งจากด้านนอกตอนกลางคืน ประตูใหญ่ ดาวทองยักษ์ ดอกไม้ไฟเต็มฟ้า ไฟส่องฟ้า |
| 2 | `as_bg_runway` | ทางเดินเวทียาว ไฟข้างทาง ควันเวที ผู้ชมมืดๆ สองข้าง |
| 3 | `as_bg_spot` | เวทีมืด สปอตไลต์ทองวงใหญ่วงเดียว ประกายระยิบ |
| 4 | `as_bg_judges` | โต๊ะกรรมการยาวบนเวทีสูง เก้าอี้ 3 ตัว ไฟทอง-น้ำเงิน |
| 5 | `as_bg_ceremony` | เวทีมอบรางวัล All Star แท่นสูง ม่านกรมท่า-ทอง พลุกระดาษ |

```
Mobile game backgrounds, anime cel-shaded style, clean thin dark-purple outline, one sheet with 5 separate wide 16:9 panels
(3 on the top row, 2 on the bottom row) divided by thick pure green (#00FF00) lines, no people, no text, grand and glamorous:
1) a huge cooking arena seen from outside at night, giant gold star over the gate, fireworks and searchlights,
2) a long stage runway with side lights and stage fog, a dark audience on both sides,
3) a dark stage with one big gold spotlight and sparkles,
4) a long judges' table on a raised stage with 3 empty chairs, gold and deep-blue lights,
5) an all-star award stage with a tall podium, navy and gold curtains, confetti
```

## ชุด F: ท่าพิเศษในคัตซีน 8 ท่า (ตาราง 4×2)

| ช่อง | ชื่อในเกม | ท่า |
|---|---|---|
| 1 | `as_player_trophy` | ตัวผู้เล่น (ชุด All Star) ชูถ้วยรางวัลดาวทองสองมือ |
| 2 | `as_player_shock` | ตัวผู้เล่นตกใจ มือจับหน้า เหงื่อตก |
| 3–5 | `as_chef_fr_clap`, `as_chef_jp_clap`, `as_chef_th_clap` | กรรมการแต่ละคนปรบมือ ยิ้มภูมิใจ |
| 6–8 | `as_chef_fr_point`, `as_chef_jp_point`, `as_chef_th_point` | กรรมการแต่ละคนชี้นิ้วมาที่กล้อง หน้าเข้ม |

```
[Master Style] a character sheet in a 4x2 grid of 8 full-body figures, same size, clear green gaps, the same characters as before:
1) the ponytail girl in the black jacket and white apron lifting a gold star trophy with both hands, big smile,
2) the same girl shocked, hands on cheeks, sweat drop, 3-5) the French, Japanese and Thai grand-master judges clapping proudly,
6-8) the same three judges pointing at the viewer, stern
```

## ชุด G: รางวัล All Star (แถวเดียว 4 ชิ้น)

| ชื่อในเกม | คืออะไร |
|---|---|
| `as_trophy` | ถ้วยรางวัลทองใหญ่ มีดาวทองบนยอด |
| `as_champion_frame` | กรอบรูปทองประดับดาว ข้างในเป็นตัวผู้เล่นชุด All Star ชูถ้วย |
| `avatar_allstar_champion` | ตัวผู้เล่นครึ่งตัวชุด All Star ชูถ้วยดาวทอง (รูปโปรไฟล์) |
| `as_badge` | ตราดาวทองเล็กๆ (ไอคอนโหมด All Star) |

```
[Master Style] a row of 4 separate items, clear green gaps: 1) a big gold trophy cup topped with a gold star,
2) a gold star-studded picture frame holding the ponytail girl in a black chef jacket and white apron lifting that trophy, confetti,
3) a bust portrait of the same girl lifting the star trophy, for a round profile picture, 4) a small shiny gold star badge icon
```
