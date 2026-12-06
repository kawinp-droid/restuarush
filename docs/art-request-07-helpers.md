# ขอภาพเพิ่ม #7: ผู้ช่วยในครัว (3 ภาพ)

> ระบบผู้ช่วยใช้ได้แล้ว ตอนนี้หน้า "จ้างผู้ช่วย" ใช้รูปอาหารแทนไปก่อน และในครัวมีแค่ป้าย "ผู้ช่วย" ติดไว้ พอได้ภาพนี้ จะมีหน้าผู้ช่วยในการ์ดจ้าง และหน้าเล็กๆ โผล่ที่จุดที่เขาดูแลอยู่ในครัว

---

## ภาพที่ต้องการ

| ชื่อ | ดูแลจุด | หน้าตา |
|---|---|---|
| `helper_soda` | เครื่องกดน้ำ | วัยรุ่นสาวพาร์ทไทม์ ผมหางม้าสีชมพูอ่อน ผ้ากันเปื้อนสีฟ้า ถือแก้วน้ำอัดลม ยิ้มสดใส |
| `helper_fries` | หม้อทอด | ลุงพ่อครัวอ้วนใจดี หนวดเล็กๆ หมวกพ่อครัวทรงเตี้ย ผ้ากันเปื้อนสีเหลือง ถือตะกร้าทอด |
| `helper_icecream` | เครื่องไอติม | หนุ่มแว่นกลม ผมฟู หมวกแก๊ปสีชมพูลายจุด ถือโคนไอติม ยิ้มกว้าง |

**ข้อกำหนด:**
- **ครึ่งตัว** มองหน้าตรง มุมกล้องเดียวกับลูกค้า (เห็นช่วงอกขึ้นไป)
- ทั้ง 3 คน**ขนาดเท่ากัน** แต่ละคนอารมณ์เดียว (ยิ้ม ดูขยัน พร้อมช่วย)
- ต้อง**ต่างจากลูกค้าทั่วไปและลูกค้าประจำ**ชัดเจน: ใส่ผ้ากันเปื้อนทุกคน จะได้รู้ว่าเป็นคนในร้าน
- ภาพจะถูกย่อเล็กมากในครัว (ราว 50 px) **หน้าต้องชัด อ่านออกตอนเล็ก**

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- สร้างทั้ง 3 คนใน**ภาพเดียว** วางเรียงกัน เว้นช่องเขียวระหว่างคน จะได้ขนาดเท่ากัน
- แนบภาพลูกค้าเดิม `art-src/fbee09b8-image.jpg` ไปด้วย บอกว่า "same pose, same framing as this customer sheet"

### Master Style (วางไว้หน้า prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

### Prompt
```
[Master Style] three half-body portraits of different restaurant kitchen helpers side by side,
same pose and same size, chest-up, facing the viewer, all smiling and eager to help,
all wearing aprons, clear green gaps between them:
1) a cheerful teenage part-time girl with a light pink ponytail, a light blue apron, holding a soda cup,
2) a kind chubby middle-aged cook with a small mustache, a short chef hat, a yellow apron, holding a frying basket,
3) a young man with round glasses and fluffy hair, a pink polka-dot cap, a pink apron, holding an ice cream cone.
Faces large and clear so they read at a tiny size. No letters anywhere.
```

---

## ส่งภาพ

1. ส่งมาในแชทได้เลย
2. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อน
