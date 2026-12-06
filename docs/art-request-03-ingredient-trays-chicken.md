# ขอภาพเพิ่ม #3: ถาดวัตถุดิบแยกชิ้น ถังขยะ และไก่ทอด (14 ภาพ)

> ตอนนี้วัตถุดิบทุกอย่างใช้กล่องเดียวกันแล้ววางรูปวัตถุดิบไว้ข้างใน ดูไม่เป็นของจริง ชุดนี้จะให้**วัตถุดิบแต่ละอย่างมีถาดของตัวเอง ใส่วัตถุดิบไว้เต็มถาด** วาดเป็นภาพเดียวจบ และเพิ่มเมนูใหม่ **ไก่ทอด**

## ภาพที่ต้องสร้าง (14 ภาพ)

| # | ชื่อไฟล์ | คืออะไร | อยู่สถานีไหน |
|---|---|---|---|
| 1 | `tray_bun.png` | ถาดขนมปังเบอร์เกอร์ วางเรียงกันหลายลูก | เบอร์เกอร์ |
| 2 | `tray_lettuce.png` | ถาดผักกาดหอมเป็นใบๆ | เบอร์เกอร์ |
| 3 | `tray_tomato.png` | ถาดมะเขือเทศหั่นแว่น | เบอร์เกอร์ |
| 4 | `tray_onion.png` | ถาดหอมใหญ่หั่นเป็นวง | เบอร์เกอร์ |
| 5 | `tray_patty.png` | ถาดเนื้อดิบเบอร์เกอร์ วางซ้อนกันหลายแผ่น (แทนกล่องเนื้อสีฟ้าตอนนี้) | เตาย่าง |
| 6 | `tray_dough.png` | ถาดแป้งพิซซ่าปั้นเป็นก้อนกลม | พิซซ่า |
| 7 | `tray_pepperoni.png` | ถาดเปปเปอโรนีหั่นแว่น | พิซซ่า |
| 8 | `tray_mushroom.png` | ถาดเห็ดหั่นชิ้น | พิซซ่า |
| 9 | `tray_potato.png` | ถาดมันฝรั่งหั่นเป็นแท่ง ยังไม่ทอด สีเหลืองอ่อน | ทอด |
| 10 | `tray_chicken.png` | ถาดไก่ดิบชุบแป้ง ยังไม่ทอด หลายชิ้น | ทอด |
| 11 | `trash_can.png` | ถังขยะสแตนเลสสีเงิน มีฝา แบบในครัวจริง | ทอด |
| 12 | `chicken_raw.png` | ไก่ชุบแป้ง 1 ชิ้น ยังไม่ทอด (ภาพที่ติดนิ้วตอนลาก) | ทอด |
| 13 | `chicken_fried.png` | ไก่ทอดสีทองกรอบ 2–3 ชิ้น ในกล่องกระดาษ (ภาพที่เสิร์ฟให้ลูกค้า และอยู่ในบับเบิลสั่งอาหาร) | ทอด |
| 14 | `fryer_chicken.png` | หม้อทอดใบเดิม แต่ในน้ำมันเป็นไก่แทนเฟรนช์ฟรายส์ | ทอด |

**ถาดทุกใบ (1–10) ต้องเหมือนกันหมด** ถาดสแตนเลสสีเงินอมม่วงอ่อน ทรงสี่เหลี่ยมมุมมน ขนาดเท่ากัน มุมกล้องเดียวกัน ต่างกันแค่วัตถุดิบข้างใน วางเรียงกันในเกมแล้วต้องดูเป็นชุดเดียวกัน

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- ไม่มีตัวหนังสือในภาพ ห้ามใส่ชื่อเกมอื่นใน prompt
- **วัตถุดิบต้องเหมือนที่มีในเกมอยู่แล้ว:** แนบภาพชุดก่อนที่มีขนมปัง ผัก เนื้อ แป้ง เปปเปอโรนี เห็ด ไปด้วยเป็นภาพอ้างอิง (`art-src/f7d990a9-image.jpg`, `art-src/bee8077c-image.jpg`, `art-src/2fe1f755-image.jpg`)
- **ถาด 1–10 สร้างทีละแถว แถวละ 5 ใบ** จะได้ถาดหน้าตาเท่ากันทั้งแถว (แถวแรก 1–5, แถวที่สอง 6–10)
- ภาพ 11–14 สร้างรวมกันในแถวเดียวได้

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## Prompt

### แถวที่ 1: ถาด 1–5
```
[Master Style] a row of 5 identical square stainless steel ingredient trays (food pans) seen from the front
at a slight top-down angle, light silver with a faint lavender tint, rounded corners, thick front lip,
all trays exactly the same size and shape, evenly spaced with clear green gaps between them, each tray filled to the top:
1) soft round golden burger buns piled together,
2) fresh ruffled green lettuce leaves,
3) bright red round tomato slices overlapping,
4) white-purple onion rings,
5) a stack of raw pink burger patties
```

### แถวที่ 2: ถาด 6–10
```
[Master Style] a row of 5 identical square stainless steel ingredient trays (food pans), the same trays as before,
seen from the front at a slight top-down angle, all exactly the same size and shape, evenly spaced with clear green gaps,
each tray filled to the top:
1) round balls of pale pizza dough,
2) red pepperoni slices overlapping,
3) sliced brown mushrooms,
4) raw pale-yellow potato sticks (uncooked french fries),
5) raw chicken pieces coated in pale flour batter, not fried yet
```

### แถวที่ 3: ภาพ 11–14
```
[Master Style] a row of 4 separate objects with clear green gaps between them:
1) a shiny silver stainless steel kitchen trash can with a round lid and a foot pedal, front view,
2) one raw chicken drumstick coated in pale flour batter, not fried yet,
3) two or three crispy golden fried chicken drumsticks in a small red-and-white paper box, front view,
4) the same deep fryer as before (silver body, two baskets in hot oil) but with golden chicken pieces frying in the oil instead of fries
```

---

## ส่งภาพ

1. ส่ง 3 ภาพ (แถว 1, แถว 2, แถว 3) แล้วบอก Claude ว่าภาพไหนคือแถวไหน
2. หรือใส่ในโฟลเดอร์ `art-src/` แล้วบอก Claude
3. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อนขึ้นเว็บ
