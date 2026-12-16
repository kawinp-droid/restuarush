# ขอภาพเพิ่ม #19: สาขาที่ 5 "โรงเตี๊ยมต่างโลก"

> ประตูหลังร้านดันไปโผล่ต่างโลก ลูกค้าเลยเป็นนักสู้ จอมดาบ จอมมาร เทพธิดา และคนที่เพิ่งโดนรถบรรทุกส่งมาเกิดใหม่
> มุกมาจาก "นิสัยประจำแนว" ที่คนดูอนิเมะเห็นแล้วร้องอ๋อ ส่วนหน้าตา ชุด และชื่อ ออกแบบใหม่ทั้งหมด
>
> **1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude ตัดและตั้งชื่อในเกมให้เอง
> วางไว้ที่ `art-src/branches/branch_isekai/` (.png หรือ .jpg)

## ต้องเจนอะไรบ้าง

| เซ็ต | ไฟล์ที่ส่ง | ในแผ่นมี | ตาราง (กว้าง × สูง) | จำเป็นไหม |
|---|---|---|---|---|
| A | `isekai-A.jpg` | ลูกค้า 4 ตัว ตัวละ 4 อารมณ์ | 4×4 | ได้ภาพแล้ว ไม่ต้องเจน |
| B | `isekai-B.jpg` | ลูกค้า 4 ตัว ตัวละ 4 อารมณ์ | 4×4 | ได้ภาพแล้ว ไม่ต้องเจน |
| C | `isekai-C.jpg` | ฉากหลังโรงเตี๊ยม | เต็มภาพ 16:9 | ได้ภาพแล้ว |
| D | `isekai-D.jpg` | เมนู 9 อย่าง | 3×3 | ได้ภาพแล้ว |
| E | `isekai-E.jpg` | วัตถุดิบ 18 ชิ้น | 6×3 | ได้ภาพแล้ว |
| F | `isekai-F.jpg` | ถาด 6 ใบ (ของสด) | แถวเดียว | ได้ภาพแล้ว |
| G | `isekai-G.jpg` | ถาด 7 ใบ (ซอสและท็อปปิ้ง) | แถวเดียว | ได้ภาพแล้ว |
| H | `isekai-H.jpg` | เครื่องครัว 4 ชิ้น | แถวเดียว | ได้ภาพแล้ว |
| I | `isekai-I.jpg` | ฉากเปิดสาขา 2 ช่อง | 1×2 (บน-ล่าง) | ได้ภาพแล้ว |
| J | อยู่ใน `bosses/` แล้ว | บอส 4 ตัวและลูกน้อง | - | ได้ภาพแล้ว ไม่ต้องเจน |

**ได้ภาพครบทุกเซ็ตแล้ว (2026-12-16) ไม่ต้องเจนเพิ่ม** prompt ข้างล่างเก็บไว้เผื่อแก้รายช่อง

## วิธีสร้าง
- ใช้ AI ตัวเดิม เจนทุกแผ่นในแชทเดียวกัน แผ่นแรกแนบ `isekai-A.jpg` แล้วพิมพ์ **"same art style as this image"** แผ่นต่อๆ ไปพิมพ์ **"same style as before"**
- ก๊อปได้ทั้งกล่อง ใส่สไตล์หลักไว้ในทุก prompt แล้ว
- ด้านยาวอย่างน้อย 2048 px และไม่มีตัวหนังสือในภาพ
- ช่อง "ได้แรงบันดาลใจจาก" มีไว้ให้เราเข้าใจมุก **อย่าก๊อปชื่อพวกนี้ไปใส่ใน prompt** เพราะ AI จะวาดตัวจริงออกมา ถ้าภาพออกมาเหมือนตัวจริงเกินไป ให้พิมพ์ว่า **"make the design more original, change the hair and outfit"**
- ห้ามใช้สีเขียวสดแบบพื้นหลังบนตัวละครหรือของ เพราะจะโดนลบไปพร้อมพื้น

---

## ลูกค้า 8 ตัว (ได้ภาพแล้ว ไม่ต้องเจน)

ใช้ภาพที่เจ้าของเจนเอง: `isekai-A.jpg` และ `isekai-B.jpg` แถวละ 1 ตัว เรียงท่า ดีใจ / ปกติ / เบื่อ / โกรธ
นินจา กัปตันโจรสลัด และสไลม์ย้ายไปเป็นบอส (เซ็ต J)
"นิสัยตอนเล่น" ยังเป็นข้อเสนอ ยังไม่ได้ทำในเกม ปรับได้โดยไม่ต้องเจนภาพใหม่

| แผ่น-แถว | ชื่อในเกม | ได้แรงบันดาลใจจาก | ในภาพ | นิสัยตอนเล่น |
|---|---|---|---|---|
| A-1 | **นักสู้ผมตั้ง** | โกคู (Dragon Ball) | ชุดวอร์มม่วง โกรธแล้วผมลุกเป็นไฟ | ใกล้หมดความอดทน ราคาขึ้นแต่เวลาเดินเร็วขึ้น |
| A-2 | **จอมดาบปิ่นโต** | ทันจิโร่กับเนซึโกะ (ดาบพิฆาตอสูร) | เสื้อคลุมลายใบตอง ปิ่นโตมีหน้า | สั่งให้ตัวเอง แล้วสั่งของหวานให้ตัวในปิ่นโต |
| A-3 | **อัศวินหม้อบุบ** | รอเจ้าของยืนยัน | หม้อเป็นหมวก เกราะสนิม ทัพพียักษ์ | เกราะหนา: รอได้นานกว่าคนอื่นมาก แต่ขี้งก ไม่ให้ทิป |
| A-4 | **พ่อมดฝึกหัด** | แฮร์รี่ พอตเตอร์ (รอเจ้าของยืนยัน) | แว่นกลม ผ้าพันคอลาย ส้อมเป็นไม้กายสิทธิ์ | เสกพลาด: เมนูเปลี่ยนเป็นอย่างอื่นกลางคัน 1 ครั้ง |
| B-1 | **สาวน้อยเวทมนตร์ตะกร้อ** | อุซางิ (Sailor Moon) | โบว์ยักษ์ คทาเป็นตะกร้อตีไข่ | เสิร์ฟทันแล้วทุกคนในร้านใจเย็นขึ้น |
| B-2 | **หนุ่มรถบรรทุกส่งมา** | สึบารุ (Re:Zero) ผสมมุกรถบรรทุก | ชุดวอร์มมีรอยล้อ ถือถุงร้านสะดวกซื้อ | หมดเวลาแล้วฟื้นได้ 1 ครั้ง |
| B-3 | **จอมมารพาร์ตไทม์** | จอมมารซาดาโอะ (Hataraku Maou-sama!) | เขาโค้ง ผ้ากันเปื้อนลูกเจี๊ยบ | ระหว่างรอ ลูกค้าข้างๆ หมดความอดทนเร็วขึ้น |
| B-4 | **เทพธิดาส่งผิดคน** | อควา (KonoSuba) | วงแหวน ผมพีชปนฟ้า ถือปึกเอกสาร | เสิร์ฟทันได้พร จานถัดไปทิป 2 เท่า ช้าแล้วร้องไห้จนคนข้างๆ หงุดหงิด |

---

## เซ็ต C: ฉากหลัง
ลูกค้ายืนกลางภาพและครัวบังส่วนล่าง ของเด่นจึงอยู่ครึ่งบนกับสองข้าง

```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, no people, no text, no letters, no watermark, no logo.
Wide 16:9 interior of a cozy fantasy tavern restaurant in another world, straight eye-level front view.
Center back: a large open archway showing a twilight purple-pink sky with two moons, floating islands and a distant castle.
Left side: a quest board with blank papers, shelves of glowing potion bottles. Right side: a legendary sword stuck in a stone and used as a coat rack, a sleeping baby dragon curled in the fireplace.
Upper area: wooden beams with floating magic-crystal lanterns in warm yellow.
Hidden joke: the front of a small white delivery truck poking through a broken wall, surrounded by a glowing magic circle.
The middle and the lower half are an empty clean wooden floor, no tables, no kitchen machines.
```

---

## เซ็ต D: เมนู 9 อย่าง

| | 1 | 2 | 3 |
|---|---|---|---|
| **แถว 1** | ราเมงพลังนินจา | เนื้อติดกระดูกในตำนาน | แกงกะหรี่ผู้กล้า |
| **แถว 2** | ข้าวห่อไข่มังกร | ขนมปังคาบวิ่งไปโรงเรียน | ปังสไลม์ |
| **แถว 3** | โพชั่นแดงเติม HP | โพชั่นฟ้าเติม MP | เยลลี่สไลม์ |

ที่มาของมุก: ราเมงจาก Naruto, เนื้อติดกระดูกจาก One Piece, ขนมปังคาบวิ่งจากฉากไปโรงเรียนสายในอนิเมะแนวโรงเรียน, โพชั่นจากเกม RPG ทั่วไป, ปังและเยลลี่สไลม์จากสไลม์ในแนวต่างโลก (แกงกะหรี่กับข้าวห่อไข่เป็นเมนูยอดฮิตในอนิเมะ ไม่ได้ล้อเรื่องไหน)

```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no pure green on any object, no text, no watermark, no logo.
Sprite sheet, strict 3x3 grid of 9 finished dishes, one per cell, same size, front view tilted slightly down, clear wide green gaps:
Row 1: (1) a ramen bowl with noodles, star-shaped pink fish cake, a fried egg and dark teal herbs; (2) a huge cartoon roasted meat on a big bone on a plate with dark teal herbs; (3) a plate of white rice with brown curry and a chunk of roasted meat on a small bone.
Row 2: (4) rice topped with a large sunny orange fried dragon egg and tomato sauce zigzag; (5) one thick golden toast slice with melting butter and honey on a plate; (6) a round pink baked bun with a cute slime face and star sprinkles.
Row 3: (7) a round glass potion bottle with bright red drink and a cork; (8) a tall glass potion bottle with bright blue drink and a cork; (9) a wobbly peach-pink jelly with a cute face and star sprinkles on a small dessert plate.
```

---

## เซ็ต E: วัตถุดิบ 18 ชิ้น
แถวแรกคือของดิบ แถวสองคือของชิ้นเดียวกันที่สุกแล้วแบบช่องตรงกัน (ช่อง 6 เป็นข้าวกับแกง) แถวสามคือซอสและท็อปปิ้ง

```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no pure green on any object, no text, no watermark, no logo.
Sprite sheet, strict grid of 6 columns and 3 rows, 18 separate food ingredients, one per cell, same size, front view tilted slightly down, no plates unless stated, clear wide green gaps:
Row 1: (1) a bundle of raw yellow noodles; (2) raw pink meat on a big bone; (3) a whole dragon egg with orange scales; (4) a raw round pink bun dough ball; (5) a plain white thick bread slice; (6) a mound of steamed white rice.
Row 2: (7) a swirl of cooked noodles; (8) the same meat on a bone, roasted golden brown; (9) a fried egg with a large orange yolk; (10) the same pink bun, baked, with a cute slime face; (11) the same bread slice, toasted golden; (12) a small bowl of brown curry sauce.
Row 3: (13) a small bowl of red tomato sauce; (14) two star-shaped pink and white fish cake slices; (15) a sprig of dark teal magic herb with tiny glowing dots; (16) a butter cube with dripping honey; (17) a small pile of colorful star sprinkles; (18) a wobbly peach-pink jelly with a cute face.
```

---

## เซ็ต F: ถาดของสด 6 ใบ
แนบ `kyoto_trays.jpeg` แล้วพิมพ์ **"same style and same tray as this one"**

```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no pure green on any object, no text, no watermark, no logo.
A single row of 6 identical tall lavender stainless-steel food trays seen from the front, same size, clear green gaps, each filled to the top:
1. raw yellow noodle bundles, 2. raw pink meat on big bones, 3. dragon eggs with orange scales,
4. raw round pink bun dough balls, 5. plain white thick bread slices, 6. steamed white rice
```

## เซ็ต G: ถาดซอสและท็อปปิ้ง 7 ใบ
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no pure green on any object, no text, no watermark, no logo.
A single row of 7 identical tall lavender stainless-steel food trays seen from the front, same tray as before, same size, clear green gaps, each filled to the top:
1. brown curry sauce, 2. red tomato sauce, 3. star-shaped pink and white fish cake slices, 4. dark teal magic herbs with tiny glowing dots,
5. butter cubes with honey, 6. colorful star sprinkles, 7. peach-pink slime jellies with cute faces
```

---

## เซ็ต H: เครื่องครัว 4 ชิ้น
แนบ `machines-F.jpg` แล้วพิมพ์ **"same style, same size and same view angle as these machines"**
เครื่องต้องว่าง ไม่มีอาหาร เพราะเกมวางอาหารเอง

| ช่อง | เครื่อง | ใช้ทำ |
|---|---|---|
| 1 | หม้อแม่มด | ต้มเส้น |
| 2 | เตาย่างไฟมังกร | ย่างเนื้อ ทอดไข่ |
| 3 | เตาอบหีบมิมิค | อบปังสไลม์ ปิ้งขนมปัง |
| 4 | ตู้กดโพชั่น 2 หัว | โพชั่นแดงและฟ้า |

```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no pure green on any object, no text, no watermark, no logo.
A single row of 4 kitchen machines for a cooking game, each short and wide (about 4:3), made to sit on top of a counter, no legs,
front view tilted slightly down so the cooking surface is clearly visible, empty (no food on them), same size, clear green gaps:
1. a black iron witch cauldron set in a low stone stove, simmering pale broth, one noodle strainer basket hanging on the rim;
2. a wide flat iron grill with two clear empty cooking areas, heated by flames from the open mouth of a cute red dragon head at the front;
3. an oven shaped like a cute treasure chest monster, its mouth is the open oven door with small teeth, two empty shelves inside with warm orange glow;
4. a brass and crystal potion dispenser with two taps, a red liquid tank on the left and a blue liquid tank on the right, empty space under each tap.
```

---

## เซ็ต I: ฉากเปิดสาขา 2 ช่อง
ตัวเราใช้ภาพเดิม ไม่ต้องวาดใหม่

```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, no people, no text, no letters, no watermark, no logo.
One sheet with 2 separate wide 16:9 panels stacked vertically, divided by a thick pure green (#00FF00) line:
Top panel: exterior of a crooked cozy fantasy tavern on a floating island, warm light in the windows, a blank hanging sign with a fork-and-sword emblem, two moons, purple-pink twilight sky, a distant castle.
Bottom panel: eye-level view in front of the tavern's wooden door, a glowing magic circle portal on the stone path, a small white delivery truck parked at the far right, open empty space on the left and center for a character to stand.
```

---

## เซ็ต J: บอส 4 ตัวและลูกน้อง (ได้ภาพแล้ว ไม่ต้องเจน)

ใช้ภาพที่เจ้าของเจนเอง เก็บไว้ใน `art-src/branches/branch_isekai/bosses/`
ด่านบอสไม่มีลูกค้าทั่วไป มีแค่บอสกับลูกน้อง

| บอส | ได้แรงบันดาลใจจาก | ไฟล์ |
|---|---|---|
| **แก๊งนินจาแยกเงาหารค่าข้าว** | นารูโตะ (Naruto) | `ninja.jpg` 6 ท่า |
| **ก้อนวุ้นดูดวิญญาณบุฟเฟต์** | ริมุรุและสหพันธ์จูร่า (Tensura) | `slime.jpg` 6 ท่า, `slime-crew.jpg` ลูกน้อง 6 ตัว |
| **มังกรซึนเดเระ...ไม่ได้หิวซะหน่อย!** | ราชามังกรขี้อาย ไม่ได้ล้อเรื่องไหนโดยเฉพาะ | `dragon.jpg` 6 ท่า |
| **กลุ่มโจรสลัดบุฟเฟต์** | กลุ่มหมวกฟาง (One Piece) | `captain.jpg` 6 ท่า, `pirate-crew.jpg` ลูกเรือ 8 ตัว, `pirate-boat.jpg` เรือเปล่าและเรือพร้อมลูกเรือ |

---

## เช็กก่อนส่ง
- จำนวนช่องครบและเรียงตามตาราง
- ไม่มีตัวหนังสือ และไม่มีอะไรล้นไปช่องข้างๆ
- ตัวละครแต่ละแถวเป็นคนเดิมครบทุกอารมณ์

ช่องไหนเพี้ยนส่งมาได้เลย Claude จะบอกว่าต้องเจนใหม่แค่ตรงไหน
