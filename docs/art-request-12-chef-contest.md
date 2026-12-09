# ขอภาพเพิ่ม #12: อีเวนต์ "ศึกเชฟเดือด" (v0.5.0)

> อีเวนต์แข่งทำอาหารแบบ fine dining เปิดหลังผ่านด่าน 250
> ผู้เล่นเป็นผู้เข้าแข่งขัน 1 ใน 5 คน มีเชฟใหญ่ 3 คนคุมครัว และมีเมนูใหม่ 9 จาน
> ตอนนี้ในเกมใช้กล่องสีมีชื่อแทนภาพไปก่อน
> **ส่งมาทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** ไม่ต้องสร้างทีละรูป ไม่ต้องตั้งชื่อไฟล์ทีละชิ้น Claude จะตัดและตั้งชื่อให้เอง

| เซ็ต | ภาพที่ส่ง | ในแผ่นมี |
|---|---|---|
| A | 1 ภาพ | ฉากครัวแข่งขัน |
| B | 1 ภาพ | เชฟ 3 คน × 3 ท่า (ตาราง 3×3) |
| C | 1 ภาพ | ผู้เข้าแข่งขัน 5 คน (แถวเดียว) |
| D | 1 ภาพ | สถานี 4 + จาน 1 (แถวเดียว) |
| E | 1 ภาพ | องค์ประกอบอาหาร 36 ชิ้น (ตาราง 6×6) |
| F | 1 ภาพ | อาหารจัดจาน 9 จาน (ตาราง 3×3) |
| G | 1 ภาพ | รางวัลและไอคอน 4 ชิ้น (แถวเดียว) |
| H | 1 ภาพ | ฉากหลังคัตซีน 5 ช่อง (ตาราง 3+2) |
| I | 1 ภาพ | ท่าพิเศษในคัตซีน 8 ท่า (ตาราง 4×2) |

รวม 9 ภาพ ส่งเซ็ตไหนเสร็จก่อนก็ได้ ใส่ตัวอักษรเซ็ตไว้ในชื่อไฟล์ (เช่น `set-E.png`)

**ห้ามอ้างอิงรายการหรือเชฟคนดังจริง** (ห้ามใช้คำว่า Hell's Kitchen หรือชื่อเชฟจริงใน prompt) ตัวละครทุกตัวคิดใหม่หมด

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** Claude จะลบพื้นให้ ยกเว้นภาพฉากหลัง (ชุด A) ที่ต้องเต็มภาพ
- ไม่มีตัวหนังสือในภาพ
- ตัวละคร: แนบ `regular-reference.jpg` แล้วบอกว่า **"same art style and proportions as this character"**
- ทุกเซ็ตเป็นแผ่นรวม 1 ภาพ ชิ้นในแผ่นเรียงตามลำดับในตาราง (ซ้ายไปขวา บนลงล่าง) เว้นช่องเขียวระหว่างชิ้นให้ชัด
- ภาพแผ่นรวมควรใหญ่ที่สุดที่ AI ทำได้ (อย่างน้อยด้านยาว 2048 px) เพราะต้องตัดแบ่งหลายชิ้น

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ชุด A: ฉากครัวแข่งขัน (1 ภาพ)

| ชื่อในเกม | คืออะไร |
|---|---|
| `contest_bg` | ครัวแข่งขันในสตูดิโอ ด้านหลังมีไฟสปอตไลต์ เคาน์เตอร์สแตนเลสยาว โทนแดง-ดำ-ทอง แนวนอน 16:9 |

```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline, a dramatic TV cooking-competition
studio kitchen seen from the front, long stainless steel counters across the middle, red and black walls with gold trim,
stage spotlights from above, a big glowing clock on the back wall, empty of people, wide 16:9, no text, no logo
```

## ชุด B: เชฟใหญ่ 3 คน (1 แผ่น ตาราง 3×3)

แถวละ 1 เชฟ (บนลงล่าง: อองตวน, ฮารุโตะ, มาลี) แต่ละแถวมี 3 ท่าเรียงซ้ายไปขวา: **1) เดิน (หันข้างขวา) 2) ยืนกอดอก 3) หัวร้อน ชี้นิ้ว**

| ชื่อในเกม | เชฟ |
|---|---|
| `chef_fr_walk`, `chef_fr_idle`, `chef_fr_angry` | **เชฟอองตวน** สายฝรั่งเศส ชายวัยกลางคน หนวดเรียวงอน หมวกเชฟสูง ผ้าพันคอสีน้ำเงิน-ขาว-แดง |
| `chef_jp_walk`, `chef_jp_idle`, `chef_jp_angry` | **เชฟฮารุโตะ** สายญี่ปุ่น ชายหนุ่มผมดำมัดจุก ผ้าคาดหัวสีขาว เสื้อเชฟสีดำ ถือมีดยาว (ไม่น่ากลัว) |
| `chef_th_walk`, `chef_th_idle`, `chef_th_angry` | **เชฟมาลี** สายไทย หญิงวัยกลางคน ผมเกล้ามวย ทัดดอกมะลิ เสื้อเชฟขาวขลิบลายไทยสีทอง |

```
[Master Style] a character sheet in a 3x3 grid, clear green gaps, every figure full body and the same size.
Each row is one strict but lovable head chef in a white chef jacket, in 3 poses left to right:
1) walking to the right in side view, 2) standing with arms crossed, confident, 3) angry, pointing a finger, steam from the head.
Row 1: a middle-aged French chef with a thin curled mustache, a tall toque and a blue-white-red neckerchief.
Row 2: a young Japanese chef with a black topknot, a white headband and a black chef jacket, holding a long knife (not scary).
Row 3: a middle-aged Thai woman chef with her hair in a bun and a jasmine flower behind the ear, white jacket with gold Thai trim.
```

## ชุด C: ผู้เข้าแข่งขัน 5 คน (1 แผ่น)

ยืนเต็มตัว หันหน้า ใส่ผ้ากันเปื้อนสีแดงเหมือนกันทุกคน

| ชื่อในเกม | ตัวละคร |
|---|---|
| `contest_player` | ตัวผู้เล่น ผู้หญิงผมหางม้า ยิ้มมั่นใจ |
| `tm1` | **ต้น** ผู้ชายตัวสูง ผมสั้นเกรียน |
| `tm2` | **มายด์** ผู้หญิงผมบ็อบ ใส่แว่น |
| `tm3` | **เบิร์ด** ผู้ชายผมฟู ท่าทางตลก |
| `tm4` | **แพรว** ผู้หญิงผมยาวถักเปีย |

```
[Master Style] a row of 5 different young cooking-contest contestants, full body, facing the viewer, same size,
all wearing the same white chef jacket and red apron, clear green gaps: 1) a confident girl with a ponytail,
2) a tall boy with a buzz cut, 3) a girl with a bob haircut and glasses, 4) a goofy boy with fluffy hair, 5) a girl with a long braid
```

## ชุด D: สถานีทำอาหาร 4 สถานีและจาน (1 แผ่น)

| ชื่อในเกม | คืออะไร |
|---|---|
| `station_protein` | เตาย่างกระทะเหล็กสำหรับเนื้อและปลา |
| `station_sauce` | เตาแก๊สมีหม้อซอสใบเล็ก 2 ใบ |
| `station_veg` | เขียงไม้กับมีด |
| `station_pastry` | เตาอบขนมเล็กๆ ประตูกระจก |
| `contest_plate` | จานกระเบื้องสีขาวทรงกลมขอบกว้าง แบบ fine dining มองจากด้านบนเฉียงๆ |

```
[Master Style] a row of 5 separate items, same height, seen from the front at a slight top-down angle, clear green gaps:
1) a cast-iron grill pan station for meat and fish, 2) a gas burner with two small sauce pots, 3) a wooden cutting board with a knife,
4) a small pastry oven with a glass door, 5) an empty wide-rim white fine-dining plate
```

## ชุด E: องค์ประกอบอาหาร 36 ชิ้น (1 แผ่น ตาราง 6×6)

แต่ละชิ้นวางเดี่ยวๆ ขนาดใกล้เคียงกัน มองเฉียงจากด้านบน ชื่อไฟล์เป็น `comp_` + ชื่อ:

| แถว | ชิ้น (ซ้ายไปขวา, ชื่อในเกม `comp_...`) |
|---|---|
| 1 | `pumpkin_puree` ฟักทองบด, `cream` ครีมในถ้วยเล็ก, `crouton` ขนมปังกรอบลูกเต๋า, `mash` มันบด, `steak` สเต๊กสุกพอดี, `wine_sauce` ซอสไวน์แดงในถ้วย |
| 2 | `asparagus` หน่อไม้ฝรั่ง, `microgreens` ผักจิ๋ว, `custard` คัสตาร์ดในถ้วยรามิกิน, `caramel_top` แผ่นคาราเมลแข็ง, `berries` เบอร์รีรวม, `mint` ใบมิ้นต์ |
| 3 | `tuna` ทูน่าหั่นเต๋า, `avocado` อะโวคาโดฝาน, `ponzu` ซอสพอนสึ, `rice` ข้าวปั้นวงกลม, `salmon` แซลมอนย่าง, `miso_glaze` ซอสมิโสะ |
| 4 | `pickles` ผักดองญี่ปุ่น, `shiso` ใบชิโสะ, `pannacotta` พานาคอตต้า, `matcha_sauce` ซอสมัทฉะ, `red_bean` ถั่วแดงกวน, `gold_leaf` ทองคำเปลว |
| 5 | `betel_leaf` ใบชะพลู, `toasted_coconut` มะพร้าวคั่ว, `miang_sauce` น้ำเมี่ยง, `potato` มันฝรั่งต้มก้อน, `lamb` เนื้อแกะ, `massaman` แกงมัสมั่นในถ้วย |
| 6 | `shallots` หอมแดง, `peanuts` ถั่วลิสง, `sticky_rice` ข้าวเหนียว, `mango` มะม่วงสุกฝาน, `coconut_cream` กะทิ, `mung_bean` ถั่วทองกรอบ |

```
[Master Style] a 6x6 grid of 36 separate fine-dining food components, each on its own, same size,
seen from a slight top-down angle, clear green gaps, appetizing and glossy, in this order (row by row, left to right):
row 1: pumpkin puree, small cup of cream, diced croutons, mashed potato, medium-rare steak, red wine sauce in a small cup;
row 2: asparagus spears, microgreens, custard in a ramekin, a shard of hard caramel, mixed berries, mint leaves;
row 3: diced tuna, sliced avocado, ponzu sauce in a small dish, a round rice cake, grilled salmon fillet, miso glaze in a small dish;
row 4: Japanese pickles, a shiso leaf, panna cotta, matcha sauce in a small cup, sweet red bean paste, a flake of gold leaf;
row 5: a betel leaf, toasted coconut flakes, miang sauce in a small cup, a boiled potato chunk, lamb pieces, massaman curry in a small bowl;
row 6: shallots, peanuts, sticky rice, sliced ripe mango, coconut cream in a small cup, crispy mung beans
```

## ชุด F: อาหารจัดจานเสร็จแล้ว 9 จาน (1 แผ่น ตาราง 3×3)

จานขาวใบเดียวกับ `contest_plate` จัดสวยแบบ fine dining เรียงตามตาราง (แถวละ 3 จาน)

| ชื่อในเกม | จาน |
|---|---|
| `dish_pumpkin_soup` | ซุปครีมฟักทอง ราดครีมเป็นวง โรยขนมปังกรอบ |
| `dish_wine_steak` | สเต๊กวางบนมันบด ราดซอสไวน์ หน่อไม้ฝรั่ง ผักจิ๋วด้านบน |
| `dish_creme_brulee` | เครมบรูเล่ ผิวคาราเมลแตกเล็กน้อย เบอร์รีกับใบมิ้นต์ |
| `dish_tuna_tartare` | ทาร์ทาร์ทูน่าทรงกระบอก อะโวคาโด หยดพอนสึ |
| `dish_miso_salmon` | แซลมอนย่างมิโสะบนข้าวปั้น ผักดอง ใบชิโสะ |
| `dish_matcha_pannacotta` | พานาคอตต้าราดซอสมัทฉะ ถั่วแดง ทองคำเปลว |
| `dish_miang_kham` | เมี่ยงคำห่อในใบชะพลู มะพร้าวคั่ว น้ำเมี่ยง |
| `dish_lamb_massaman` | มัสมั่นแกะ มันฝรั่ง หอมแดง โรยถั่วลิสง |
| `dish_mango_sticky_rice` | ข้าวเหนียวมะม่วง ราดกะทิ โรยถั่วทอง |

```
[Master Style] a 3x3 grid of 9 plated fine-dining dishes on the same wide-rim white plate, slight top-down view, same size,
clear green gaps, in this order: pumpkin cream soup with a cream swirl and croutons; steak on mash with red wine sauce, asparagus
and microgreens; creme brulee with cracked caramel, berries and mint; a tuna tartare tower with avocado and ponzu drops;
miso-glazed salmon on a rice cake with pickles and a shiso leaf; matcha panna cotta with red beans and gold leaf;
miang kham wrapped in betel leaves with toasted coconut and sauce; lamb massaman with potatoes, shallots and peanuts;
mango sticky rice with coconut cream and crispy mung beans
```

## ชุด G: รางวัลและไอคอน (1 แผ่น แถวเดียว 4 ชิ้น)

| ชื่อในเกม | คืออะไร |
|---|---|
| `hat` | หมวกเชฟสีขาว (ไอคอนหลอดชีวิต) |
| `trophy` | ถ้วยรางวัลสีทอง มีรูปมีดกับส้อมไขว้ |
| `champion_frame` | กรอบรูปสีทอง ข้างในเป็นตัวผู้เล่น (`contest_player`) ใส่ชุดเชฟชูถ้วย มีกระดาษสีโปรย |
| `avatar_contest_champion` | ตัวผู้เล่นครึ่งตัว ใส่หมวกเชฟ ชูถ้วย (รูปโปรไฟล์) |

```
[Master Style] a row of 4 separate items, clear green gaps: 1) a white chef hat icon, 2) a gold trophy cup with a crossed
knife and fork, 3) a gold picture frame holding the ponytail contestant girl in a chef jacket lifting a trophy, confetti,
4) a bust portrait of the same girl in a chef hat lifting the trophy, for a round profile picture
```

## ชุด H: ฉากหลังคัตซีน (1 แผ่น ตาราง 3+2 = 5 ช่อง)

คัตซีนเป็นช่องการ์ตูน: ฉากหลังอยู่ชั้นหนึ่ง ตัวละคร (ชุด I) วางทับอีกชั้นแล้วเลื่อนคนละความเร็ว
ฉากหลังเต็มช่อง ไม่ต้องมีตัวละคร เว้นกลางช่องให้ตัวละครยืน แต่ละช่องเป็น 16:9 คั่นด้วยเส้นเขียวหนา
(`cut_bg_frame` ใช้ภาพ `champion_frame` จากชุด G ไม่ต้องวาดใหม่)

| ช่อง | ชื่อในเกม | ฉาก |
|---|---|---|
| 1 | `cut_bg_door` | ประตูบานคู่ของครัวแข่งขัน สปอตไลต์ส่องลงมาจากด้านบน ควันจางๆ |
| 2 | `cut_bg_lineup` | พื้นครัวแข่งขันมีเส้นเทปให้ยืนเรียงแถว ไฟเวทีด้านหลัง |
| 3 | `cut_bg_stage` | เวทีเชฟใหญ่ ฉากหลังมีโลโก้อีเวนต์ (ไม่มีตัวหนังสือ) ไฟสีทอง |
| 4 | `cut_bg_spotlight` | ครัวมืด มีสปอตไลต์วงเดียวส่องกลางพื้น |
| 5 | `cut_bg_ceremony` | เวทีมอบรางวัล มีแท่นยืนกลาง ม่านแดง ไฟระยิบ |

```
Mobile game backgrounds, anime cel-shaded style, clean thin dark-purple outline, one sheet with 5 separate wide 16:9 panels
(3 on the top row, 2 on the bottom row) divided by thick pure green (#00FF00) lines, no people, no text:
1) the double doors of a TV cooking-competition kitchen under a spotlight with light haze,
2) a studio kitchen floor with tape marks for a line-up, stage lights behind,
3) a head chefs' stage with a gold-lit emblem on the back wall,
4) a dark kitchen with one round spotlight on the floor,
5) an award stage with a podium in the middle, red curtains and sparkling lights
```

## ชุด I: ท่าพิเศษในคัตซีน (1 แผ่น ตาราง 4×2 = 8 ท่า)

ตัวละครหน้าตาตรงกับชุด B และ C ยืนเต็มตัว พื้นเขียว

| ช่อง | ชื่อในเกม | ท่า |
|---|---|---|
| 1 | `cut_player_trophy` | ตัวผู้เล่น (`contest_player`) ชูถ้วยรางวัลสองมือ ยิ้มกว้าง |
| 2 | `cut_player_shock` | ตัวผู้เล่นตกใจ มือจับหน้า เหงื่อตก |
| 3 | `cut_chef_fr_clap` | เชฟอองตวนปรบมือ ยิ้มภูมิใจ |
| 4 | `cut_chef_jp_clap` | เชฟฮารุโตะปรบมือ ยิ้มภูมิใจ |
| 5 | `cut_chef_th_clap` | เชฟมาลีปรบมือ ยิ้มภูมิใจ |
| 6 | `cut_chef_fr_point` | เชฟอองตวนชี้นิ้วมาที่กล้อง หน้าเข้ม |
| 7 | `cut_chef_jp_point` | เชฟฮารุโตะชี้นิ้วมาที่กล้อง หน้าเข้ม |
| 8 | `cut_chef_th_point` | เชฟมาลีชี้นิ้วมาที่กล้อง หน้าเข้ม |

```
[Master Style] a character sheet in a 4x2 grid of 8 full-body figures, same size, clear green gaps, the same characters as before:
1) the ponytail contestant girl lifting a gold trophy with both hands, big smile, 2) the same girl shocked, hands on cheeks, sweat drop,
3-5) the French, Japanese and Thai head chefs clapping proudly, 6-8) the French, Japanese and Thai head chefs pointing at the viewer, stern
```
