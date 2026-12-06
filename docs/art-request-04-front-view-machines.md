# ขอภาพเพิ่ม #4: ตู้กดน้ำและเครื่องไอติม แบบหันหน้าตรง (3 ภาพ)

> ตอนนี้ตู้กดน้ำกับเครื่องไอติมวาดแบบหันเฉียงสามในสี่ แต่หม้อทอด เตาอบ และถาดทุกใบหันหน้าตรงหมดแล้ว ชุดนี้วาดเครื่องทั้งสองใหม่ให้**หันหน้าตรงแบบเดียวกับหม้อทอด**

## ภาพที่ต้องสร้าง

| # | ชื่อไฟล์ | คืออะไร |
|---|---|---|
| 1 | `soda_machine.png` | ตู้กดน้ำสีชมพู หัวกด 3 หัว มีถาดรองแก้วด้านล่าง |
| 2 | `icecream_machine.png` | เครื่องกดไอติมสีฟ้าอ่อน หัวกด 1 หัว |
| 3 | `icecream_machine_double.png` | เครื่องกดไอติมรุ่นเดิม แต่มีหัวกด 2 หัว (ได้ตอนอัปเกรดโคนที่สอง) |

**ทั้ง 3 ภาพต้อง:**
- **หันหน้าตรง** มองจากด้านหน้าเฉียงลงมานิดเดียว เหมือนหม้อทอดในเกม ไม่หันซ้าย ไม่หันขวา ไม่เห็นด้านข้างของตัวเครื่อง
- **สีและหน้าตาเหมือนเครื่องเดิม** (ตู้ชมพู เครื่องไอติมฟ้า) เปลี่ยนแค่มุมกล้อง
- **ฐานเครื่องตั้งตรง** ขอบล่างเป็นเส้นแนวนอน เกมจะวางฐานไว้มุมบนซ้ายของถาด ตัวเครื่องสูงขึ้นไปบังโซนลูกค้าได้นิดหน่อย
- ทรงสูงกว่ากว้างเล็กน้อย สัดส่วนประมาณ **10:11**

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- ไม่มีตัวหนังสือในภาพ ห้ามใส่ชื่อเกมอื่นใน prompt
- **แนบภาพอ้างอิง 2 ภาพ:**
  - `art-src/0ad585ef-image.jpg`: ตู้กดน้ำกับเครื่องไอติมตัวเดิม บอกว่า "same machines, same colors"
  - `art-src/74a445e7-image.jpg`: มีหม้อทอด บอกว่า "facing the camera straight like this fryer"
- สร้างทั้ง 3 เครื่องในภาพเดียว เรียงแถวเดียว จะได้มุมกล้องเท่ากัน

### Master Style (วางไว้หน้า prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

## Prompt
```
[Master Style] a row of 3 separate kitchen machines with clear green gaps between them,
all seen straight from the front at a slight top-down angle, facing the camera directly,
no side panels visible, flat level base, same camera angle for all three:
1) a pink soda fountain machine with three dispenser taps and a drip tray at the bottom,
2) a light-blue soft-serve ice cream machine with one nozzle,
3) the same light-blue soft-serve ice cream machine but with two nozzles side by side
```

---

## ส่งภาพ

1. ส่งภาพมาในแชท หรือใส่ในโฟลเดอร์ `art-src/` แล้วบอก Claude
2. Claude จะตัดพื้นหลัง ใส่เข้าเกมแทนเครื่องเดิม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อนขึ้นเว็บ
