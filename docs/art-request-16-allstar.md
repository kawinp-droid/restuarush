# ขอภาพเพิ่ม #16: ศึกเชฟเดือด All Star (v0.7.0)

> โหมดยากที่เปิดหลังคว้าแชมป์ศึกเชฟเดือดครั้งแรก **ทุกอย่างใหม่หมด**:
> ผู้เข้าแข่งขันชุดใหม่ (เก๋า เจนสนาม) · กรรมการชุดใหม่ · สนามใหม่ที่อลังการกว่าเดิม · **เมนูใหม่ทั้ง 9 จาน (ส่วนประกอบใหม่ 36 ชิ้น)**
> **ส่งทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude ตัดและตั้งชื่อให้เอง

## ขาดอะไรบ้าง (ตอนนี้ยังไม่มีสักชิ้น)

| เซ็ต | ไฟล์ที่ส่ง | ในแผ่นมี | จำนวนชิ้น | ระหว่างที่ยังไม่มี เกมใช้อะไรแทน |
|---|---|---|---|---|
| A | `allstar-A.png` | ฉากครัวสนาม All Star (เต็มภาพ) | 1 | ฉากครัวศึกเชฟเดือดเดิม |
| B | `allstar-B.png` | กรรมการ 3 คน × 3 ท่า (ตาราง 3×3) | 9 | กรรมการชุดเดิม (อองตวน ฮารุโตะ มาลี) |
| C | `allstar-C.png` | ผู้เข้าแข่งขัน 5 คน ยืนปกติ (แถวเดียว) | 5 | ผู้เข้าแข่งขันชุดเดิม (ผ้ากันเปื้อนแดง) |
| D | `allstar-D.png` | ผู้เข้าแข่งขัน 5 คน ท่าเปิดตัว (แถวเดียว) | 5 | ท่ายืนปกติ |
| E | `allstar-E.png` | ฉากหลังคัตซีน 5 ช่อง (ตาราง 3+2) | 5 | ฉากคัตซีนเดิม |
| F | `allstar-F.png` | ท่าพิเศษในคัตซีน 8 ท่า (ตาราง 4×2) | 8 | ท่าพิเศษชุดเดิม |
| G | `allstar-G.png` | รางวัล All Star 4 ชิ้น (แถวเดียว) | 4 | ถ้วย กรอบรูป รูปโปรไฟล์ชุดเดิม |
| H | `allstar-H.png` | ผู้เข้าแข่งขัน 5 คน ท่ากำลังทำอาหาร (แถวเดียว) | 5 | ท่ายืนปกติ |
| **I** | `allstar-I.png` | **ส่วนประกอบอาหารใหม่ 36 ชิ้น (ตาราง 6×6)** | 36 | **กล่องสีมีชื่อ** |
| **J** | `allstar-J.png` | **อาหารจัดจานใหม่ 9 จาน (ตาราง 3×3)** | 9 | **กล่องสีมีชื่อ** |

รวม **10 ภาพ (87 ชิ้น)** วางไว้ที่ `art-src/allstar/` ส่งเซ็ตไหนก่อนก็ได้ (.png หรือ .jpg)
**แนะนำให้ส่ง I กับ J ก่อน** เพราะตอนนี้ครัว All Star ยังเป็นกล่องสีมีชื่ออยู่ ส่วนเซ็ตอื่นมีภาพเดิมใช้แทนไปก่อนได้

ที่ไม่ต้องทำใหม่: สถานีทำอาหาร 4 อัน, จานเปล่า, เคาน์เตอร์ และหมวกเชฟ ใช้ของเดิม

**ห้ามอ้างอิงรายการหรือเชฟคนดังจริง** ตัวละครทุกตัวคิดขึ้นใหม่ทั้งหมด

## วิธีสร้าง (เหมือนชุด #12)
- ใช้ AI ตัวเดิม ในแชทเดิม พิมพ์ **"same style as before"**
- ตัวละคร: แนบ `regular-reference.jpg` แล้วพิมพ์ **"same art style and proportions as this character"**
- ตัวละครในเซ็ต C, D, F, H ต้องหน้าตาตรงกัน: ทำเซ็ต C ก่อน แล้วแนบภาพเซ็ต C ไปด้วยตอนทำ D, F, H พร้อมพิมพ์ **"the same 5 characters as this sheet"**
- พื้นหลังเขียวล้วน (#00FF00) ยกเว้นเซ็ต A และ E ที่ต้องเต็มภาพ
- ไม่มีตัวหนังสือในภาพ
- ชิ้นในแผ่นเรียงตามลำดับในตาราง (ซ้ายไปขวา บนลงล่าง) และเว้นช่องเขียวระหว่างชิ้นให้ชัด
- ด้านยาวอย่างน้อย 2048 px (เซ็ต I มี 36 ชิ้น ยิ่งใหญ่ยิ่งดี)

### Master Style (วางหน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

### ชุดแข่ง All Star (ทุกคนในเซ็ต C, D, F, H)
**เสื้อเชฟสีดำ ผ้ากันเปื้อนยาวสีขาว** ขลิบทองบางๆ มีเข็มกลัดดาวทองที่อก
(ชุดปกติเป็นเสื้อขาวกับผ้ากันเปื้อนแดง ชุดนี้กลับสีให้ดูเป็นมืออาชีพกว่า)

---

## ชุด A: ครัวสนาม All Star (1 ภาพ เต็มภาพ)

| ชื่อในเกม | คืออะไร |
|---|---|
| `allstar_bg` | ครัวสนามแข่งระดับออลสตาร์ มองจากด้านหน้า แนวนอน 16:9 ใช้เป็นฉากหลังตอนเล่น ฉากหลังหน้าห้องแข่ง และฉากสุดท้ายของคัตซีนเปิดตัว |

รายละเอียด:
- เคาน์เตอร์หินอ่อนดำกับสแตนเลสยาวพาดกลางภาพ
- อัฒจันทร์คนดูมืดๆ ด้านหลังมีแท่งไฟเรืองแสง (ไม่ต้องเห็นหน้าคน)
- ไฟเวทีใหญ่สีทองและน้ำเงินเข้ม
- ดาวทองยักษ์บนผนังด้านหลัง (ไม่มีตัวอักษร)
- ไม่มีคนยืนอยู่ในครัว
- ตัวละครจะยืนหลังเคาน์เตอร์ช่วงกลางภาพ ส่วนบนของภาพซ้ายและขวาจะมีการ์ดสูตรอาหารวางทับ อย่าวางของสำคัญไว้ตรงนั้น

```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline, a grand televised all-star cooking
arena kitchen seen from the front, long black marble and stainless counters across the middle, a big audience
stand in the dark behind with glowing light sticks, huge gold and deep-blue stage lights, a giant gold star emblem
on the back wall (no letters), empty of people, wide 16:9, no text, no logo
```

## ชุด B: กรรมการ 3 คน (ตาราง 3×3)
แถวละ 1 คน แต่ละแถวมี 3 ท่าเรียงซ้ายไปขวา:
1. เดิน หันข้างไปทางขวา
2. ยืนกอดอก
3. หัวร้อน ชี้นิ้ว มีควันออกจากหัว

| แถว | ชื่อในเกม | กรรมการ | ลักษณะ |
|---|---|---|---|
| 1 | `as_chef_fr_walk` `as_chef_fr_idle` `as_chef_fr_angry` | **เชฟเซราฟีน** ตำนานสายฝรั่งเศส | หญิงสูงวัย ผมสีเงินมวยสูง หมวกเชฟสูง ผ้าพันคอสีน้ำเงิน-ขาว-แดง ต่างหูมุก ท่าทางสง่า |
| 2 | `as_chef_jp_walk` `as_chef_jp_idle` `as_chef_jp_angry` | **ปรมาจารย์ทาเคชิ** ตำนานสายญี่ปุ่น | ชายสูงวัย เคราขาวยาว คิ้วหนาสีขาว เสื้อเชฟทรงกิโมโนสีกรมท่า ผ้าคาดเอวสีดำ |
| 3 | `as_chef_th_walk` `as_chef_th_idle` `as_chef_th_angry` | **เชฟใหญ่ประเสริฐ** ตำนานสายไทย | ชายวัยกลางคน ผมเรียบเนี๊ยบ เสื้อเชฟสีครีมขลิบลายไทยสีทอง ผ้าคาดเอวไหมไทยสีม่วง |

ทั้ง 3 คนต้องดูเหนือกว่ากรรมการชุดเดิม (อาวุโสและน่าเกรงขามกว่า) แต่ยังน่ารักตามสไตล์เกม ขนาดตัวเท่ากันทุกช่อง

```
[Master Style] a character sheet in a 3x3 grid, clear green gaps, every figure full body and the same size.
Each row is one legendary, imposing but lovable grand-master judge chef, in 3 poses left to right:
1) walking to the right in side view, 2) standing with arms crossed, 3) angry, pointing a finger, steam from the head.
Row 1: an elderly French woman chef, silver hair in a tall bun, a tall toque, blue-white-red neckerchief, pearl earrings.
Row 2: an elderly Japanese master chef with a long white beard and thick white brows, a navy kimono-style chef jacket, a black sash.
Row 3: a middle-aged Thai grand chef with neat slicked hair, a cream chef jacket with gold Thai trim and a purple Thai silk sash.
```

## ชุด C: ผู้เข้าแข่งขัน 5 คน ยืนปกติ (แถวเดียว)
ยืนเต็มตัว หันหน้าเข้ากล้อง ใส่ชุดแข่ง All Star ทุกคน ขนาดตัวเท่ากัน ใช้ในครัวตอนเล่น (เห็นครึ่งตัวบนหลังเคาน์เตอร์)

| ช่อง | ชื่อในเกม | ตัวละคร | สถานี |
|---|---|---|---|
| 1 | `as_player` | ตัวผู้เล่น (ผู้หญิงผมหางม้าคนเดิม) ยิ้มมั่นใจกว่าเดิม | จัดจาน |
| 2 | `as_tm1` | **ไฟ** ผู้ชาย ผมแดงตั้งชัน แผลเป็นเล็กที่คิ้ว ยิ้มมุมปาก | เนื้อ/ปลา |
| 3 | `as_tm2` | **เพิร์ล** ผู้หญิง ผมสั้นสีเงิน เหน็บมีดประจำตัวในซองที่เอว ท่าทางนิ่ง | ซอส |
| 4 | `as_tm3` | **ลิน** ผู้หญิง ผมยาวรวบหางม้าสูง สายตาคม ผ้าโพกหัวสีดำ | ผัก |
| 5 | `as_tm4` | **ทอง** ผู้ชายร่างใหญ่ หนวดเคราเข้ม ใจดี แขนเสื้อพับ | ขนม |

```
[Master Style] a row of 5 seasoned, battle-hardened cooking-contest veterans, full body, facing the viewer, same size,
all wearing the same black chef jacket and a long white apron with thin gold trim and a gold star pin, clear green gaps:
1) the confident ponytail girl from before, 2) a man with spiky red hair and a small scar on the eyebrow, smirking,
3) a calm woman with short silver hair and a chef knife in a holster at her waist,
4) a sharp-eyed woman with a long high ponytail and a black head wrap, 5) a big bearded friendly man with rolled-up sleeves
```

## ชุด D: ท่าเปิดตัว 5 ท่า (แถวเดียว)
ตัวเดิมจากชุด C เรียงลำดับเดิม ใส่ชุดเดิม เป็นท่าเท่ๆ ตอนถูกเรียกชื่อในคัตซีนเปิดตัว (ยืนกลางสปอตไลต์ทีละคน)

| ช่อง | ชื่อในเกม | ท่า | คำบรรยายในคัตซีน |
|---|---|---|---|
| 1 | `as_player_intro` | ตัวผู้เล่นชี้นิ้วขึ้นฟ้า อีกมือเท้าเอว | "(ชื่อร้าน) — แชมป์ศึกเชฟเดือด ผู้ท้าชิง!" |
| 2 | `as_tm1_intro` | ไฟถือกระทะเหล็กหล่อ มีเปลวไฟพุ่งจากกระทะ | "ไฟ — แชมป์ย่างเหล็ก 3 สมัย" |
| 3 | `as_tm2_intro` | เพิร์ลถือทัพพีเทซอสเป็นสายโค้งสวย | "เพิร์ล — ราชินีซอสมือนิ่ง" |
| 4 | `as_tm3_intro` | ลินถือมีดครัวสองเล่มไขว้กัน (ไม่น่ากลัว) | "ลิน — มีดสายฟ้าแห่งสถานีผัก" |
| 5 | `as_tm4_intro` | ทองชูถาดครัวซองต์ร้อนๆ ยิ้มกว้าง | "ทอง — พ่อครัวขนมอบใจทอง" |

```
[Master Style] a row of 5 full-body dramatic introduction poses of the same 5 veterans in the same order and outfit, same size,
clear green gaps: 1) the ponytail girl pointing to the sky, other hand on hip, 2) the red-haired man holding a cast-iron pan
with a burst of flame, 3) the silver-haired woman pouring an elegant arc of sauce from a ladle,
4) the ponytail woman crossing two kitchen knives in a cool pose (not scary), 5) the big bearded man lifting a tray of hot croissants, big grin
```

## ชุด E: ฉากหลังคัตซีน 5 ช่อง (ตาราง 3+2)
แต่ละช่องเป็นภาพ 16:9 คั่นด้วยเส้นเขียวหนา (#00FF00) ไม่มีคนในภาพ เว้นกลางช่องว่างไว้ให้ตัวละครยืน ส่วนล่างหนึ่งในสี่ของภาพจะมีกล่องคำบรรยายวางทับ

| ช่อง | ชื่อในเกม | ฉาก | ใช้ตอนไหน |
|---|---|---|---|
| 1 | `as_bg_gate` | สนามแข่งจากด้านนอกตอนกลางคืน ประตูใหญ่ ดาวทองยักษ์เหนือประตู ดอกไม้ไฟเต็มฟ้า ไฟส่องฟ้า | ฉาก 1 ของพิธีเปิด |
| 2 | `as_bg_runway` | ทางเดินเวทียาว ไฟเรียงข้างทาง ควันเวที คนดูมืดๆ สองข้าง | ฉาก 2: ตัวเราเดินเข้าสนาม |
| 3 | `as_bg_spot` | เวทีมืด สปอตไลต์ทองวงใหญ่วงเดียวตรงกลาง ประกายระยิบ | ฉาก 3–7: เปิดตัวทีละคน และฉากแรกของพิธีแชมป์ |
| 4 | `as_bg_judges` | โต๊ะกรรมการยาวบนเวทียกสูง เก้าอี้ว่าง 3 ตัว ไฟทอง-น้ำเงิน | ฉาก 8: กรรมการปรากฏตัวทีละคน |
| 5 | `as_bg_ceremony` | เวทีมอบรางวัล All Star แท่นสูง ม่านกรมท่า-ทอง พลุกระดาษ | พิธีแชมป์ All Star |

(ฉากกรอบรูปแชมป์ `as_bg_frame` ไม่ต้องวาด Claude ประกอบเองจากช่อง 5 กับกรอบรูปในเซ็ต G)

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

| ช่อง | ชื่อในเกม | ท่า | ใช้ตอนไหน |
|---|---|---|---|
| 1 | `as_player_trophy` | ตัวผู้เล่น (ชุด All Star) ชูถ้วยรางวัลดาวทองสองมือ ยิ้มกว้าง | พิธีแชมป์ |
| 2 | `as_player_shock` | ตัวผู้เล่นตกใจ มือจับแก้ม เหงื่อตก | ตอนเพื่อนถูกคัดออกและต้องรับสถานีแทน |
| 3 | `as_chef_fr_clap` | เชฟเซราฟีนปรบมือ ยิ้มภูมิใจ | พิธีแชมป์ |
| 4 | `as_chef_jp_clap` | ปรมาจารย์ทาเคชิปรบมือ ยิ้มภูมิใจ | พิธีแชมป์ |
| 5 | `as_chef_th_clap` | เชฟใหญ่ประเสริฐปรบมือ ยิ้มภูมิใจ | พิธีแชมป์ |
| 6 | `as_chef_fr_point` | เชฟเซราฟีนชี้นิ้วมาที่กล้อง หน้าเข้ม | สำรองไว้ใช้ในคัตซีน |
| 7 | `as_chef_jp_point` | ปรมาจารย์ทาเคชิชี้นิ้วมาที่กล้อง หน้าเข้ม | สำรองไว้ใช้ในคัตซีน |
| 8 | `as_chef_th_point` | เชฟใหญ่ประเสริฐชี้นิ้วมาที่กล้อง หน้าเข้ม | สำรองไว้ใช้ในคัตซีน |

```
[Master Style] a character sheet in a 4x2 grid of 8 full-body figures, same size, clear green gaps, the same characters as before:
1) the ponytail girl in the black jacket and white apron lifting a gold star trophy with both hands, big smile,
2) the same girl shocked, hands on cheeks, sweat drop, 3-5) the French, Japanese and Thai grand-master judges clapping proudly,
6-8) the same three judges pointing at the viewer, stern
```

## ชุด G: รางวัล All Star (แถวเดียว 4 ชิ้น)

| ช่อง | ชื่อในเกม | คืออะไร | ใช้ที่ไหน |
|---|---|---|---|
| 1 | `as_trophy` | ถ้วยรางวัลทองใบใหญ่ มีดาวทองบนยอด (คนละแบบกับถ้วยศึกเชฟเดือดเดิม) | หน้าแชมป์ All Star |
| 2 | `as_champion_frame` | กรอบรูปทองประดับดาว ข้างในเป็นตัวผู้เล่นชุด All Star ชูถ้วย มีพลุกระดาษ | หน้าแชมป์ และฉากกรอบรูปในพิธี |
| 3 | `avatar_allstar_champion` | ตัวผู้เล่นครึ่งตัว ชุด All Star ชูถ้วยดาวทอง หน้าอยู่ตรงกลางภาพ | รูปโปรไฟล์ (ถูกตัดเป็นวงกลม) |
| 4 | `as_badge` | ตราดาวทองเล็กๆ เงาวาว | ไอคอนบนปุ่ม "All Star" ในหน้าศึกเชฟเดือด |

```
[Master Style] a row of 4 separate items, clear green gaps: 1) a big gold trophy cup topped with a gold star,
2) a gold star-studded picture frame holding the ponytail girl in a black chef jacket and white apron lifting that trophy, confetti,
3) a bust portrait of the same girl lifting the star trophy, face centered, for a round profile picture, 4) a small shiny gold star badge icon
```

## ชุด H: ท่ากำลังทำอาหาร 5 ท่า (แถวเดียว)
ตัวเดิมจากชุด C เรียงลำดับเดิม ใส่ชุดเดิม ยืนเต็มตัว ใช้ตอนสถานีของคนนั้นกำลังทำอาหาร
ในเกมจะเห็นแค่ครึ่งตัวบน ดังนั้น**มือและของในมือต้องอยู่ระดับอก**

| ช่อง | ชื่อในเกม | ท่า |
|---|---|---|
| 1 | `as_player_cook` | ตัวผู้เล่นเรียงของลงจานด้วยแหนบคีบอาหาร ตั้งใจ |
| 2 | `as_tm1_cook` | ไฟพลิกเนื้อบนกระทะเหล็กหล่อ มีไฟลุก |
| 3 | `as_tm2_cook` | เพิร์ลคนหม้อซอสใบเล็ก ชิมด้วยช้อน |
| 4 | `as_tm3_cook` | ลินหั่นผักเร็วจนมือเป็นเงา บนเขียง |
| 5 | `as_tm4_cook` | ทองยกถาดขนมออกจากเตา ใส่ถุงมือกันร้อน |

```
[Master Style] a row of 5 full-body figures of the same 5 veterans in the same order and outfit (black chef jacket, long white
apron, gold star pin), same size, clear green gaps, each busy cooking with hands and tools at chest height:
1) the ponytail girl plating with fine tweezers, 2) the red-haired man flipping meat in a flaming cast-iron pan,
3) the silver-haired woman stirring a small saucepan and tasting from a spoon, 4) the ponytail woman chopping vegetables very fast on a board,
5) the big bearded man lifting a hot baking tray with oven mitts
```

## ชุด I: ส่วนประกอบอาหารใหม่ 36 ชิ้น (ตาราง 6×6) ★ เมนูใหม่
แต่ละชิ้นวางเดี่ยวๆ ขนาดใกล้เคียงกัน มองเฉียงจากด้านบนเล็กน้อย ดูหรูกว่าเมนูเดิม (วัตถุดิบพรีเมียม)
ในเกมจะเล็กมาก (ราว 60–120 px) **รูปทรงต้องอ่านง่าย ไม่ต้องมีจานรอง** ยกเว้นซอสที่ใส่ถ้วยเล็ก
ชื่อในเกมคือ `comp_` + ชื่อ เช่น `comp_bisque`

| แถว | ช่อง 1 | ช่อง 2 | ช่อง 3 | ช่อง 4 | ช่อง 5 | ช่อง 6 |
|---|---|---|---|---|---|---|
| 1 | `bisque` น้ำซุปบิสก์สีส้มแดงในถ้วยเล็ก | `cognac_cream` ครีมคอนยัคสีงาช้างในถ้วยเล็ก | `puff_lid` ฝาพัฟเพสทรีอบโป่งสีทอง (ทรงโดม) | `duxelles` เห็ดสับผัดเนย (กองเล็ก สีน้ำตาลเข้ม) | `beef_fillet` เนื้อสันในย่างหั่นครึ่งเห็นเนื้อในสีชมพู | `truffle_jus` ซอสสีน้ำตาลเข้มเงาวาว มีเห็ดทรัฟเฟิลฝานลอย |
| 2 | `glazed_carrot` แครอทเล็กทั้งหัวเคลือบเนยเงาวาว | `chervil` ใบเชอร์วิลเขียวอ่อนช่อเล็ก | `fondant_cake` เค้กช็อกโกแลตลาวาทรงกระบอก มีช็อกโกแลตไหลเยิ้ม | `tuile` แผ่นคุกกี้บางกรอบทรงโค้ง สีทอง | `raspberries` ราสป์เบอร์รีแดงสด 3–4 ลูก | `edible_flower` ดอกไม้กินได้สีม่วงชมพู 2–3 ดอก |
| 3 | `otoro` ปลาทูน่าส่วนท้องชิ้นบาง ลายมันขาวชัด | `yuzu_daikon` ไชเท้าขูดฝอยกับเปลือกส้มยูซุสีเหลือง | `yuzu_soy` ซอสโชยุยูซุสีน้ำตาลใสในถ้วยกระเบื้องเล็ก | `garlic_rice` ข้าวผัดกระเทียมทรงโดม มีกระเทียมเจียวโรย | `wagyu_a5` สเต๊กวากิวลายหินอ่อนหั่นเต๋าย่าง | `wasabi_butter` ก้อนเนยวาซาบิสีเขียวอ่อน |
| 4 | `shishito` พริกชิชิโตะย่างเขียวเข้ม 2–3 เม็ด | `kinome` ใบคิโนเมะเขียวสดช่อเล็ก | `mochi` โมจิขาวนวลก้อนกลม 3 ลูก | `kuromitsu` น้ำเชื่อมน้ำตาลดำเหนียวข้นในถ้วยเล็ก | `kinako_crumble` ผงถั่วเหลืองคั่วสีน้ำตาลอ่อนเป็นกองร่วน | `sakura_petal` กลีบซากุระสีชมพู 3–4 กลีบ |
| 5 | `cucumber_flower` แตงกวาแกะสลักเป็นดอกไม้ | `khao_tang` ข้าวตังแผ่นกลมกรอบสีทอง 2–3 แผ่น | `na_tang` หน้าตั้งสีส้มแดง มีหมูสับกับถั่ว ในถ้วยเล็ก | `riceberry` ข้าวไรซ์เบอร์รีสีม่วงเข้ม ทรงโดม | `river_prawn` กุ้งแม่น้ำตัวใหญ่ผ่าครึ่งย่าง มันกุ้งสีส้ม | `tamarind_glaze` ซอสมะขามสีน้ำตาลอำพันเงาในถ้วยเล็ก |
| 6 | `grilled_lime` มะนาวผ่าครึ่งย่างเป็นลายตะแกรง | `thai_basil` ใบโหระพาเขียวเข้มก้านม่วง | `bua_loy` บัวลอยลูกเล็กหลากสี (ขาว ชมพู เขียว ม่วง) | `young_coconut` เนื้อมะพร้าวอ่อนขูดเป็นเส้นขาวใส | `pandan_coconut_milk` กะทิสีเขียวอ่อนกลิ่นใบเตยในถ้วยเล็ก | `jasmine_flower` ดอกมะลิขาว 3–4 ดอก |

```
[Master Style] a 6x6 grid of 36 separate premium fine-dining food components, each on its own, same size,
seen from a slight top-down angle, clear green gaps, glossy and luxurious, simple readable shapes, in this order (row by row, left to right):
row 1: lobster bisque in a small cup, cognac cream in a small cup, a domed golden puff pastry lid, a small mound of sauteed chopped mushrooms,
a seared beef fillet cut in half showing pink inside, glossy dark truffle jus with truffle slices in a small cup;
row 2: butter-glazed baby carrots, a sprig of chervil, a molten chocolate lava cake, a thin curved golden tuile cookie, 3 fresh raspberries, 2 purple edible flowers;
row 3: a thin slice of fatty marbled tuna (otoro), grated daikon with yuzu zest, yuzu soy sauce in a small porcelain cup, a dome of garlic fried rice,
seared marbled wagyu cubes, a pat of pale green wasabi butter;
row 4: 3 blistered shishito peppers, a sprig of kinome leaves, 3 round white mochi, dark brown sugar syrup in a small cup, a crumbly mound of kinako powder, 4 pink sakura petals;
row 5: a cucumber carved into a flower, 3 round golden crispy rice crackers, Thai na tang pork-coconut dip in a small cup, a dome of purple riceberry rice,
a big grilled river prawn split in half with orange roe, glossy amber tamarind glaze in a small cup;
row 6: a grilled half lime with grill marks, a sprig of Thai basil, small colorful rice flour balls (white, pink, green, purple),
shredded young coconut flesh, pale green pandan coconut milk in a small cup, 4 white jasmine flowers
```

## ชุด J: อาหารจัดจานใหม่ 9 จาน (ตาราง 3×3) ★ เมนูใหม่
จานขาวใบเดียวกับ `contest_plate` (จานขาวขอบกว้าง) จัดสวยแบบ fine dining หรูกว่าเมนูเดิม
แถวละ 1 กรรมการ เรียงจากจานเรียกน้ำย่อย จานหลัก ไปของหวาน **ทุกชิ้นในจานต้องตรงกับส่วนประกอบในชุด I**

| แถว | ชื่อในเกม | จาน | ส่วนประกอบ (ลำดับจัดจาน) |
|---|---|---|---|
| 1 เซราฟีน | `dish_lobster_bisque` | บิสก์กุ้งมังกรปิดฝาพัฟ | น้ำซุปบิสก์ → ครีมคอนยัค → ฝาพัฟ |
| 1 | `dish_beef_wellington` | บีฟเวลลิงตัน (เนื้อหุ้มแป้งพัฟหั่นเห็นหน้าตัด) | เห็ดดุกแซล → เนื้อสันใน → ซอสทรัฟเฟิล → แครอทเคลือบเนย → ใบเชอร์วิล |
| 1 | `dish_chocolate_fondant` | ช็อกโกแลตฟองดองต์ลาวาไหล | เค้กฟองดองต์ → ทุยล์ → ราสป์เบอร์รี → ดอกไม้กินได้ |
| 2 ทาเคชิ | `dish_otoro_carpaccio` | คาร์ปาชโชโอโทโร่ (ปลาฝานบางเรียงเป็นวง) | โอโทโร่ → ไชเท้ายูซุ → โชยุยูซุ |
| 2 | `dish_wagyu_garlic_rice` | วากิว A5 บนข้าวผัดกระเทียม | ข้าวกระเทียม → วากิว → เนยวาซาบิ → พริกชิชิโตะ → ใบคิโนเมะ |
| 2 | `dish_kinako_mochi` | โมจิคินาโกะราดคุโรมิตสึ | โมจิ → คุโรมิตสึ → ครัมเบิลคินาโกะ → กลีบซากุระ |
| 3 ประเสริฐ | `dish_khao_tang_na_tang` | ข้าวตังหน้าตั้ง | แตงกวาแกะสลัก → ข้าวตัง → หน้าตั้ง |
| 3 | `dish_river_prawn_tamarind` | กุ้งแม่น้ำเผาราดซอสมะขาม บนข้าวไรซ์เบอร์รี | ข้าวไรซ์เบอร์รี → กุ้งแม่น้ำ → ซอสมะขาม → มะนาวย่าง → ใบโหระพา |
| 3 | `dish_bua_loy_coconut` | บัวลอยมะพร้าวอ่อนในกะทิใบเตย (ถ้วยแก้วใสบนจาน) | บัวลอย → มะพร้าวอ่อน → กะทิใบเตย → ดอกมะลิ |

```
[Master Style] a 3x3 grid of 9 luxurious plated fine-dining dishes on the same wide-rim white plate, slight top-down view, same size,
clear green gaps, in this order:
row 1: lobster bisque in a bowl topped with a domed golden puff pastry lid and a swirl of cream; a sliced beef wellington showing pink beef
and mushroom layer, glossy truffle jus, glazed baby carrots and chervil; a molten chocolate lava cake with a golden tuile, raspberries and edible flowers;
row 2: a ring of thin otoro slices with grated daikon, yuzu zest and soy drops; seared A5 wagyu cubes on garlic fried rice with wasabi butter,
shishito peppers and kinome leaves; mochi drizzled with dark brown sugar syrup, kinako powder and sakura petals;
row 3: Thai crispy rice crackers with na tang dip and a carved cucumber flower; a grilled river prawn on purple riceberry rice with tamarind glaze,
a grilled lime half and Thai basil; colorful bua loy rice balls with young coconut in pandan coconut milk in a small glass bowl, jasmine flowers
```

---

## หลังวางไฟล์
บอก Claude ว่า "วางภาพ All Star แล้ว" Claude จะรัน `python scripts/cut-allstar.py` (ตัดเฉพาะเซ็ตที่มี) แล้วถ่ายหน้าจอให้ดูก่อนขึ้นจริง
