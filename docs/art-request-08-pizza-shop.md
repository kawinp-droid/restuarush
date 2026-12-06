# ขอภาพเพิ่ม #8: พิซซ่าดิบ ซอส ชีส และของในร้านค้า (3 ภาพรวม 7 ชิ้น)

> เฟส 3 พิซซ่าจะมีขั้นตอน **แป้ง → ซอส → ชีส → หน้า** ก่อนอบ ตอนนี้แป้งดิบกับพิซซ่าที่อบแล้วใช้ภาพเดียวกัน เลยต้องมีภาพพิซซ่าดิบแยกออกมา กับถาดวัตถุดิบเพิ่ม 2 ถาด ส่วนร้านค้ามีของใหม่ 2 อย่าง ต้องมีไอคอนให้

---

## ภาพที่ 1: พิซซ่าดิบ 3 ขั้น (สร้างใน**ภาพเดียว**)

| ชื่อ | หน้าตา |
|---|---|
| `pizza_raw_dough` | แป้งพิซซ่าที่**แผ่แล้วแต่ยังไม่อบ** สีครีมซีด เนื้อนุ่ม มีแป้งนวลโรยนิดๆ ขอบยังไม่พอง ไม่มีอะไรบนหน้า |
| `pizza_raw_sauce` | แผ่นแป้งดิบเดิม **ทาซอสมะเขือเทศสีแดงสด** เกือบเต็มแผ่น เหลือขอบแป้งรอบๆ |
| `pizza_raw_cheese` | แผ่นแป้งดิบเดิม มีซอส และ**โรยชีสขูดเป็นเส้นสีขาวนวล ยังไม่ละลาย** |

**ข้อกำหนด:**
- **รูปทรง ขนาด และมุมกล้องเดียวกับพิซซ่าที่อบแล้วในเกม** คือเป็นวงรีมองเฉียงจากด้านบน แนบภาพ `art-src/bee8077c-image.jpg` ไปด้วย แล้วบอกว่าให้ใช้รูปทรงเดียวกับพิซซ่าชิ้นที่สองในภาพนั้น
- ทั้ง 3 ชิ้น**ขนาดเท่ากันทุกประการ** ต่างกันแค่ของบนหน้า
- ต้องดู**ดิบ**ชัดเจน: ขอบแป้งยังไม่เป็นสีน้ำตาลทอง ชีสยังไม่ละลาย ไม่มีรอยไหม้

### Prompt
```
[Master Style] three raw unbaked pizzas side by side, same oval shape, same size and same slightly
top-down angle as the baked pizza in the attached picture, clear green gaps between them:
1) a flattened raw pizza dough, pale cream color, soft, lightly floured, flat edge, nothing on top,
2) the same raw dough spread with bright red tomato sauce, leaving a dough rim,
3) the same raw dough with tomato sauce and fluffy white shredded cheese on top, not melted yet.
Clearly uncooked: no golden crust, no browning. No letters anywhere.
```

---

## ภาพที่ 2: ถาดวัตถุดิบ 2 ถาด (สร้างใน**ภาพเดียว**)

| ชื่อ | หน้าตา |
|---|---|
| `tray_sauce` | ถาดใส่**ซอสมะเขือเทศ**สีแดงเข้มเกือบเต็มถาด มีทัพพีเล็กๆ วางพาด |
| `tray_cheese` | ถาดใส่**ชีสขูด**เป็นเส้นสีเหลืองอ่อนกองพูน |

**ข้อกำหนด:**
- **ถาดแบบเดียวกับถาดเปปเปอโรนีในเกม** คือถาดสแตนเลสสีม่วงอ่อน มองจากด้านบนเฉียงนิดๆ แนบภาพ `public/assets/tray_pepperoni.webp` ไปด้วย
- 2 ถาด**ขนาดเท่ากัน**และเท่ากับถาดเปปเปอโรนี

### Prompt
```
[Master Style] two ingredient trays side by side, exactly the same tray as the attached pepperoni tray
(light lavender steel tray, same angle and same size), clear green gaps between them:
1) a tray full of thick dark-red tomato sauce with a small ladle resting on the edge,
2) a tray heaped with pale yellow shredded cheese.
No letters anywhere.
```

---

## ภาพที่ 3: ไอคอนร้านค้า 2 ชิ้น (สร้างใน**ภาพเดียว**)

| ชื่อ | หน้าตา |
|---|---|
| `shop_tipjar` | **โหลแก้วใส**ใส่เหรียญทองเกือบเต็ม มีหัวใจสีชมพูแปะหน้าโหล (ไม่มีตัวหนังสือ) |
| `shop_sofa` | **โซฟาตัวเล็ก** นุ่มฟู สีชมพูพาสเทล มีหมอนอิง 1 ใบ ดูนั่งสบาย |

**ข้อกำหนด:**
- มองจากด้านหน้าเฉียงนิดๆ ทั้งสองชิ้น**ขนาดใกล้เคียงกัน**
- ภาพจะย่อเหลือราว 64 px ในร้านค้า ต้อง**ดูออกตอนเล็ก**

### Prompt
```
[Master Style] two small shop icons side by side, similar size, slight front three-quarter view,
clear green gaps between them:
1) a clear glass tip jar nearly full of gold coins with a small pink heart sticker on the front,
2) a small fluffy pastel-pink sofa with one cushion, looking very comfy.
Simple bold shapes that read at a tiny size. No letters anywhere.
```

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- ทำ**ทีละภาพ** รวม 3 ภาพ ในแต่ละภาพให้วางทุกชิ้นเรียงกัน

### Master Style (วางไว้หน้า prompt ทุกภาพ)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ส่งภาพ

1. ส่งมาในแชทได้เลย
2. ระหว่างที่ยังไม่มีภาพ เกมจะใช้รูปวาดง่ายๆ แทนไปก่อน
3. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อนขึ้นเว็บ
