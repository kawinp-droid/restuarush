# ขอภาพเพิ่ม #2: เคาน์เตอร์ ถาด และกล่องวัตถุดิบของแต่ละสถานี (7 ภาพ)

> ตอนนี้เคาน์เตอร์และถาดเป็นสี่เหลี่ยมที่โค้ดวาดเอง ภาพชุดนี้จะมาแทน ให้แต่ละสถานีมีโซนที่ดูเป็นของจริง มีวัสดุ มีขอบ มีมิติ

## ภาพรวม

ครัวแบ่งเป็น 5 สถานี เรียงจากซ้ายไปขวา แต่ละสถานีมี**เคาน์เตอร์สีของตัวเอง** บนเคาน์เตอร์มี**ถาด**วางอาหาร และ**กล่องวัตถุดิบ**แถวล่าง

| สถานี | สีเคาน์เตอร์ | บนเคาน์เตอร์ |
|---|---|---|
| น้ำ + ไอติม | ฟ้าพาสเทล | ตู้กดน้ำ เครื่องไอติม แก้ว โคน |
| ทอด | เหลืองมัสตาร์ด | ถาดเฟรนช์ฟรายส์ หม้อทอด ถังขยะ |
| พิซซ่า | ไม้สีน้ำตาลอ่อน | เขียง เตาอบ กล่องแป้งและท็อปปิ้ง |
| เบอร์เกอร์ | เขียวมิ้นต์ | ถาดใหญ่วางจาน 1–4 ใบ กล่องขนมปังและผัก |
| เตาย่าง | เทาเหล็ก | เตาย่าง 2×3 กล่องเนื้อ |

**ภาพเคาน์เตอร์และถาดจะถูกยืดให้พอดีแต่ละโซน** (เกมตัดภาพเป็น 9 ส่วน ยืดแค่ตรงกลาง มุมกับขอบไม่เพี้ยน) ภาพจึงต้อง:
- **ตรงกลางเรียบ** ไม่มีลาย ไม่มีของวาง ไม่มีจุดเด่น
- **ขอบหนาเท่ากันทุกด้าน** มุมโค้งเท่ากัน 4 มุม (ยกเว้นขอบหน้าด้านล่างที่หนากว่าได้)
- รายละเอียดทั้งหมด (เงา ไฮไลต์ สกรู) อยู่ที่**ขอบและมุมเท่านั้น**

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิมที่สร้างภาพชุดก่อน แล้วพิมพ์ว่า **"same style as before"** ภาพจะได้เข้ากับอุปกรณ์ที่มีอยู่
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- ไม่มีตัวหนังสือในภาพ ห้ามใส่ชื่อเกมอื่นใน prompt
- ถ้าแนบภาพหน้าจอเกมตอนนี้ได้ (`screenshots/layout/layout-full.png`) ให้แนบไปด้วย บอกว่า "these counters and trays, redrawn as real art" จะได้สีและขนาดตรงกัน

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
centered single object, generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ภาพที่ต้องสร้าง

### 1–5. เคาน์เตอร์ 5 สี: `counter_blue.png`, `counter_yellow.png`, `counter_wood.png`, `counter_green.png`, `counter_steel.png`

**ใช้ตรงไหน:** ฐานของแต่ละสถานี ยืดให้สูงเต็มครัว
**สัดส่วน:** สี่เหลี่ยมจัตุรัส **1:1**
**ต้องมี:** ท็อปเคาน์เตอร์มองจากด้านบนเฉียงนิดๆ ขอบโค้งมน ขอบหน้าด้านล่างหนาขึ้นเล็กน้อยให้เห็นความหนาของเคาน์เตอร์ ตรงกลางเรียบ

ใช้ prompt เดียวกัน เปลี่ยนแค่คำในวงเล็บ `[COLOR]`:
- `counter_blue` → `pastel sky-blue glossy tiles`
- `counter_yellow` → `warm mustard-yellow enamel`
- `counter_wood` → `light honey wood with subtle grain only near the edges`
- `counter_green` → `soft mint-green enamel`
- `counter_steel` → `brushed lavender-grey stainless steel`

```
[Master Style] a square kitchen countertop panel seen from above at a slight angle,
surface made of [COLOR], thick rounded rim of even width on all four sides,
the front (bottom) edge slightly thicker to show the counter's depth,
small highlight on the top rim, the whole middle area completely plain and flat with no objects, no pattern, no details,
1:1 square, designed to be stretched as a 9-slice panel
```

### 6. `tray.png`: ถาดวางอาหาร

**ใช้ตรงไหน:** วางบนเคาน์เตอร์ทุกสถานี ใต้จานเบอร์เกอร์ ใต้เฟรนช์ฟรายส์ ใต้แก้วน้ำและโคน ใต้เขียงกับเตาอบ ใต้เตาย่าง
**สัดส่วน:** สี่เหลี่ยมจัตุรัส **1:1**
**ต้องมี:** ถาดสแตนเลสสีเงินอมม่วงอ่อน ขอบยกขึ้นรอบด้าน ด้านในลึกลงไปเล็กน้อย ด้านในเรียบ (เกมจะยืดภาพ)

```
[Master Style] an empty square stainless steel serving tray seen from above at a slight angle,
light silver with a faint lavender tint, raised rounded rim of even width on all four sides,
the inside slightly recessed with a soft inner shadow along the top edge,
the inside floor completely plain and flat with no objects, 1:1 square, designed to be stretched as a 9-slice panel
```

### 7. `ingredient_bin.png`: กล่องใส่วัตถุดิบ

**ใช้ตรงไหน:** แถวล่างของแต่ละสถานี แทนการ์ดสีขาวตอนนี้ (ขนมปัง ผักกาด มะเขือเทศ หอม แป้ง เปปเปอโรนี เห็ด กล่องเนื้อ ถังขยะ) เกมวางรูปวัตถุดิบไว้ในกล่องเอง
**สัดส่วน:** สี่เหลี่ยมจัตุรัส **1:1**
**ต้องมี:** กล่องสแตนเลสใบเล็ก ทรงเหลี่ยมมุมมน มองจากด้านบนเฉียงนิดๆ ข้างในว่าง ขอบหน้าหนาให้เห็นมิติ

```
[Master Style] one small empty square stainless steel ingredient bin (food pan) seen from above at a slight angle,
rounded corners, light silver with a faint lavender tint, thick front lip showing depth,
dark recessed empty inside with a soft shadow, nothing inside, 1:1 square
```

---

## ส่งภาพ

1. ตั้งชื่อไฟล์ให้ตรงตามนี้ทุกตัวอักษร: `counter_blue.png`, `counter_yellow.png`, `counter_wood.png`, `counter_green.png`, `counter_steel.png`, `tray.png`, `ingredient_bin.png`
   (ถ้าได้หลายอย่างในภาพเดียวก็ส่งได้ บอก Claude ว่าตรงไหนคืออะไร)
2. ใส่ในโฟลเดอร์ `art-src/` แล้วบอก Claude
3. Claude จะตัดพื้นหลัง ใส่เข้าเกมแทนสี่เหลี่ยมที่วาดด้วยโค้ด แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อนขึ้นเว็บ
