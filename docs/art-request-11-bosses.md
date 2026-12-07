# ขอภาพเพิ่ม #11: ด่านบอส 4 ตัว (4 ภาพ)

> ทุกๆ 10 ด่าน (10, 20, 30, 40 แล้ววนใหม่ที่ 50, 60, …) จะเป็น **ด่านบอส**
> บอสยืนตัวใหญ่กลางเคาน์เตอร์ มี **หลอดความอิ่ม** ต้องเสิร์ฟให้ครบก่อนหมดเวลาถึงจะผ่าน
> ลูกค้าปกติยังเข้าร้านเหมือนเดิม แต่มาห่างขึ้นนิดหน่อย

| ด่าน | บอส | ชื่อในเกม |
|---|---|---|
| 10, 50, 90… | นักซูโม่ | `boss_sumo_happy`, `boss_sumo_ok`, `boss_sumo_angry` |
| 20, 60, 100… | นักกินจุ | `boss_eater_happy`, `boss_eater_ok`, `boss_eater_angry` |
| 30, 70, 110… | อินฟลูเอ็นเซอร์ | `boss_influencer_happy`, `boss_influencer_ok`, `boss_influencer_angry` |
| 40, 80, 120… | เชฟคู่แข่ง | `boss_rival_happy`, `boss_rival_ok`, `boss_rival_angry` |

ภาพละ 1 บอส มี 3 อารมณ์ในภาพเดียว เหมือนภาพนักวิจารณ์ลับ

---

## ข้อกำหนด (ทุกภาพ)

- **แนบภาพ `regular-reference.jpg`** (ภาพพี่ไรเดอร์ที่ Claude ส่งให้ในแชทครั้งก่อน) แล้วบอกว่า **"same pose, same framing as this character sheet"**
- ครึ่งตัว ช่วงอกขึ้นไป ท่าและขนาดเหมือนกันทั้ง 3 อารมณ์ เปลี่ยนแค่หน้า
- อารมณ์ 3 แบบเรียงซ้ายไปขวา: **1) อิ่มมีความสุข 2) หิว รอคอย 3) หงุดหงิด**
- บอสต้องดู**ใหญ่และเด่นกว่าลูกค้าปกติ** แต่ยังน่ารัก ไม่น่ากลัว

---

## ภาพที่ 1: นักซูโม่

```
[Master Style] a character sheet of 3 half-body portraits of the same character side by side,
same pose and same size in all three, chest-up, facing the viewer, clear green gaps:
1) blissfully full and happy, patting his round belly, 2) hungry and waiting, licking his lips,
3) grumpy and impatient, cheeks puffed.
The character: a big friendly sumo wrestler with a topknot hairstyle, round cheeks, a huge round
body, a white bib with a cute burger print tied around his neck, holding a fork and knife,
cute and not scary
```

## ภาพที่ 2: นักกินจุ

```
[Master Style] a character sheet of 3 half-body portraits of the same character side by side,
same pose and same size in all three, chest-up, facing the viewer, clear green gaps:
1) happy and satisfied with sparkles, 2) excited and ready to eat, 3) annoyed and impatient.
The character: a slim young competitive eater girl with a sporty headband and a ponytail,
a jersey shirt with a big number on it, holding chopsticks in one hand and a stopwatch in the
other, energetic, cute and not scary
```

## ภาพที่ 3: อินฟลูเอ็นเซอร์

```
[Master Style] a character sheet of 3 half-body portraits of the same character side by side,
same pose and same size in all three, chest-up, facing the viewer, clear green gaps:
1) delighted, winking with a peace sign, 2) smiling and waiting while filming, 3) pouting
and disappointed.
The character: a trendy young food influencer with pastel two-tone hair and a cute hair clip,
an oversized pastel hoodie, holding a phone on a selfie stick with a small ring light,
bright and stylish, cute and not scary
```

## ภาพที่ 4: เชฟคู่แข่ง

```
[Master Style] a character sheet of 3 half-body portraits of the same character side by side,
same pose and same size in all three, chest-up, facing the viewer, clear green gaps:
1) grudgingly impressed with a small smile, 2) confident and smug with arms crossed,
3) frustrated and annoyed.
The character: a rival chef with a tall black chef hat, a black chef jacket with gold
buttons, a curled mustache, a confident smirk, holding a ladle like a pointer,
dramatic, cute and not scary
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

1. ส่งมาในแชทได้เลย บอกด้วยว่าภาพไหนเป็นบอสตัวไหน
2. ทยอยส่งทีละตัวได้ บอสตัวไหนภาพมาแล้ว ด่านของบอสตัวนั้นจะเปิดก่อน
3. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดู
