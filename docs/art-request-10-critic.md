# ขอภาพเพิ่ม #10: นักวิจารณ์ลับแว่นดำ และเมนูแปลก (3 ภาพ)

> ลูกค้าพิเศษคนใหม่ **นักวิจารณ์ลับแว่นดำ** มาตั้งแต่ด่าน 15 สั่งเมนูแปลกที่ผสมของข้ามสถานี
> เช่น เบอร์เกอร์เห็ด พิซซ่าเนื้อย่าง ทำถูกและไวได้เงิน 3 เท่า ปล่อยให้รอจนเดินออกโดนหักเหรียญ

| ภาพ | มีอะไรบ้าง | ชื่อในเกม |
|---|---|---|
| 1 | ตัวนักวิจารณ์ 3 อารมณ์ | `critic_happy`, `critic_ok`, `critic_angry` |
| 2 | ชั้นเบอร์เกอร์ใหม่ 4 ชั้น | `cheese_layer`, `mushroom_layer`, `pepperoni_layer`, `fries_layer` |
| 3 | ชิ้นเนื้อย่างโรยหน้าพิซซ่า 1 ชิ้น | `meat` |

---

## ภาพที่ 1: นักวิจารณ์ลับ (1 ภาพ มี 3 อารมณ์)

**ข้อกำหนด:**
- **แนบภาพ `regular-reference.jpg`** (ภาพพี่ไรเดอร์ที่ Claude ส่งให้ในแชท) แล้วบอกว่า **"same pose, same framing as this character sheet"**
- ครึ่งตัว ช่วงอกขึ้นไป ท่าและขนาดเหมือนกันทั้ง 3 อารมณ์ เปลี่ยนแค่หน้า
- ต้องใส่ **แว่นดำตลอด** ทั้ง 3 ภาพ ดูออกทันทีว่าเป็นนักวิจารณ์ ไม่ใช่ลูกค้าธรรมดา

```
[Master Style] a character sheet of 3 half-body portraits of the same character side by side,
same pose and same size in all three, chest-up, facing the viewer, clear green gaps:
1) pleased with a small satisfied smile, 2) neutral and serious, 3) annoyed and unimpressed.
The character: a mysterious food critic wearing black sunglasses in all three, a dark beret,
a neat dark turtleneck and a long coat, holding a small notebook and pen, stylish and a little
dramatic, cute and not scary
```

---

## ภาพที่ 2: ชั้นเบอร์เกอร์ใหม่ (1 ภาพ มี 4 ชั้น)

**ข้อกำหนด:**
- **แนบภาพ `burger-layers-reference.jpg`** (ภาพขนมปังกับผักที่ Claude ส่งให้ในแชท) แล้วบอกว่า **"same angle and same size as the lettuce, tomato and onion layers in this picture"**
- แต่ละชั้นเป็น**แผ่นแบนๆ มุมเอียงเดียวกับชั้นผักเดิม** กว้างเท่าขนมปัง เพราะจะวางซ้อนในเบอร์เกอร์

```
[Master Style] a row of 4 separate flat burger layers, side by side, same slight top-down
angle and same width as a burger bun, clear green gaps between them:
1) a slice of melted yellow cheese drooping over the edges,
2) a layer of sliced brown mushrooms,
3) a layer of round red pepperoni slices,
4) a layer of golden french fries lying flat
```

---

## ภาพที่ 3: ชิ้นเนื้อย่างบนพิซซ่า (1 ภาพ)

- ชิ้นเดียว ขนาดพอๆ กับเปปเปอโรนี 1 แผ่น มองจากด้านบน จะโรยหลายชิ้นบนพิซซ่า

```
[Master Style] a single small bite-size chunk of grilled beef with grill marks, top-down view,
about the size of one pepperoni slice, centered
```

---

## Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

ใช้ AI ตัวเดิมในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**

---

## ส่งภาพ

1. ส่งมาในแชทได้เลย บอกด้วยว่าภาพไหนเป็นภาพที่เท่าไหร่
2. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดู
3. ระหว่างรอภาพ Claude จะทำระบบด้วยภาพชั่วคราวไว้ก่อน แต่จะยังไม่เอานักวิจารณ์ขึ้นเว็บจนกว่าภาพจริงจะมา
