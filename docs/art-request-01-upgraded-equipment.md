# ขอภาพเพิ่ม #1: อุปกรณ์ที่อัปเกรดแล้ว (2 ภาพ)

> **ไม่บังคับ** เกมเล่นได้ปกติด้วยภาพเดิม ภาพชุดนี้ทำให้อุปกรณ์ที่อัปเกรดแล้วดูสมจริงขึ้น

## เช็กแล้วว่าอันไหนต้องใช้ภาพใหม่

| อุปกรณ์ที่อัปเกรด | ตอนนี้ในเกม | ต้องใช้ภาพใหม่ไหม |
|---|---|---|
| เตาย่างหลายช่อง | ใช้ช่องย่าง `grill_slot` ซ้ำ ได้สูงสุด 6 ช่อง | ไม่ต้อง ดูดีอยู่แล้ว |
| ตู้กดน้ำ 2 แก้ว | ตู้เดิมมี 3 หัวกดอยู่แล้ว วางแก้ว 2 ใบข้างล่าง | ไม่ต้อง |
| เคาน์เตอร์ 4 คน | ใช้ลูกค้าชุดเดิม | ไม่ต้อง |
| **เตาอบ 2 ชั้น** | เอาเตาอิฐ 2 เตาวางซ้อนกัน ดูเป็น 2 เตาแยกกัน ไม่ใช่เตาเดียว 2 ชั้น | **ควรมี** → `oven_double.png` |
| **เครื่องไอติม 2 หัว** | เครื่องมีหัวเดียว แต่มีโคนอยู่ข้างล่าง 2 อัน | **ควรมี** → `icecream_machine_double.png` |

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิมที่สร้างภาพชุดก่อน แล้วพิมพ์ว่า **"same style as before"** ภาพจะได้เข้ากัน
- **พื้นหลังสีเขียวล้วน (#00FF00)** เหมือนชุดก่อน เดี๋ยว Claude ลบพื้นให้
- ไม่มีตัวหนังสือในภาพ ห้ามใส่ชื่อเกมอื่นใน prompt
- **ภาพใหม่ต้องเป็นเครื่องเดิมในแบบที่ใหญ่ขึ้น** สี วัสดุ และเส้นขอบเหมือนเดิมทุกอย่าง
  ถ้าแนบภาพชุดก่อนได้ (`art-src/0ad585ef-image.jpg` ภาพเตาอบกับเครื่องไอติม) ให้แนบไปด้วยเป็นภาพอ้างอิง

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette (pinks, purples, warm yellows),
centered single object, generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ภาพที่ต้องสร้าง

### 1. `oven_double.png`: เตาอบพิซซ่า 2 ชั้น

**ใช้ตรงไหน:** ในครัวทางขวา ข้างเขียงพิซซ่า แทนเตา 2 เตาที่ซ้อนกันอยู่ตอนนี้ (ตอนซื้ออัปเกรด "เตาอบช่องที่ 2")
**สัดส่วน:** แนวตั้ง ประมาณ **1:2** (สูงเป็น 2 เท่าของกว้าง)
**ต้องมี:** ช่องอบ 2 ช่อง **ซ้อนบน-ล่าง ขนาดเท่ากัน อยู่ตรงกลางแนวนอน** มีไฟอยู่ข้างใน และในช่องว่างพอให้วางพิซซ่าได้ (เกมวางพิซซ่าในช่องเอง)

```
[Master Style] tall two-deck brick pizza oven, front view, the same cute orange-brick oven as before
but stacked twice into one tall oven: two identical arched openings, one above the other, equal size,
both centered horizontally, each with a small glowing fire at the back and an empty dark floor in front,
one chimney on top, tall portrait shape about 1:2
```

### 2. `icecream_machine_double.png`: เครื่องไอศกรีม 2 หัว

**ใช้ตรงไหน:** มุมซ้ายของครัว แทนเครื่องไอติมเดิม (ตอนซื้ออัปเกรด "ช่องไอศกรีมที่ 2") โคน 2 อันจะวางอยู่ใต้หัวกดซ้ายและขวา
**สัดส่วน:** ประมาณ **12:13** (ขนาดเท่าเครื่องเดิม)
**ต้องมี:** หัวกด 2 หัว **ซ้ายและขวา ห่างเท่ากัน** ถาดรองอันเดียวกว้างพอสำหรับ 2 โคน

```
[Master Style] small soft-serve ice cream machine, front view, the same pastel blue and white machine as before,
but with two dispenser nozzles side by side (left and right, evenly spaced) each with its own lever,
one wide drip tray below both nozzles, about 12:13 shape
```

---

## ส่งภาพ

1. ตั้งชื่อไฟล์ให้ตรงตามนี้ทุกตัวอักษร: `oven_double.png` และ `icecream_machine_double.png`
   (หรือถ้าได้ 2 อย่างในภาพเดียว ก็ส่งภาพเดียวได้ บอก Claude ว่าซ้ายคืออะไร ขวาคืออะไร)
2. ใส่ในโฟลเดอร์ `art-src/` แล้วบอก Claude
3. Claude จะตัดพื้นหลัง ย่อขนาด ใส่เข้าเกม (ใช้เมื่อซื้ออัปเกรดแล้วเท่านั้น) แล้วส่งภาพหน้าจอให้ดู
