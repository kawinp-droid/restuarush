# ขอภาพเพิ่ม #13: ครัวศึกเชฟเดือด (เคาน์เตอร์ จานพัง ท่าทำอาหาร)

> ครัวแบบใหม่: ทุกคนยืนหลังเคาน์เตอร์ยาว เห็นครึ่งตัวบน ของที่ทำเสร็จวางบนเคาน์เตอร์ แล้วลากมาใส่จาน
> ตอนนี้ในเกมใช้ภาพแทนไปก่อน (เคาน์เตอร์เป็นแถบสีเทา จานพังเป็นกล่องชมพู)
> **ส่งมาทีละเซ็ต: 1 เซ็ต = 1 ภาพ** Claude จะตัดและตั้งชื่อให้เอง

| เซ็ต | ภาพที่ส่ง | ในแผ่นมี | จำเป็นไหม |
|---|---|---|---|
| J | 1 ภาพ | เคาน์เตอร์สแตนเลสยาว | จำเป็น |
| K | 1 ภาพ | จานพัง "อาหารอะไรก็ไม่รู้" | จำเป็น |
| L | 1 ภาพ | ท่ากำลังทำอาหาร 5 คน (แถวเดียว) | ไม่ทำก็ได้ แต่จะดีขึ้นมาก |

ใช้ AI ตัวเดิม ในแชทเดิม พิมพ์ว่า **"same style as before"** และใช้ Master Style เดิมจาก art-request-12

---

## เซ็ต J: เคาน์เตอร์ (`contest_counter`)

แถบเคาน์เตอร์สแตนเลสยาวมาก มองจากด้านหน้าตรงๆ ใช้ยืดเต็มความกว้างจอ บังครึ่งตัวล่างของคนที่ยืนอยู่ข้างหลัง
ด้านบนเป็นขอบโต๊ะเรียบ (ของที่ทำเสร็จจะวางบนนี้) ไม่มีของวางอยู่ สัดส่วนกว้างมาก ประมาณ 16:1

```
[Master Style] a very long stainless steel kitchen counter seen straight from the front, flat top edge with a bright
highlight, brushed steel front panel with subtle vertical reflections and a thin dark base, nothing on it, no people,
very wide panoramic strip about 16:1, solid pure green (#00FF00) background above and below
```

## เซ็ต K: จานพัง (`dish_mystery`)

จานขาวใบเดียวกับชุด F แต่ของบนจานกองมั่วๆ ผิดที่ผิดทาง ดูตลกและน่ากลัวนิดๆ มีควันสีเขียวอ่อนลอยเล็กน้อย
ใส่วัตถุดิบหลายอย่างปนกัน (ซอสหก ข้าวกระจาย ผักปลิว) ไม่ต้องสื่อว่าเป็นอาหารชาติไหน

```
[Master Style] one wide-rim white fine-dining plate, slight top-down view, with a funny ruined mess of mixed-up food
piled on it in the wrong order: spilled sauce, scattered rice, a toppled piece of fish, leaves stuck on top, a faint
pale green smell wisp rising, comic and slightly gross but cute
```

## เซ็ต L: ท่ากำลังทำอาหาร (ไม่ทำก็ได้)

ผู้เข้าแข่งขันทั้ง 5 คน หน้าตาตรงกับชุด C ยืนเต็มตัว กำลังทำอาหารอย่างตั้งใจ ใช้ตอนสถานีของคนนั้นกำลังทำอาหาร
(เห็นแค่ครึ่งตัวบน มือและของในมือต้องอยู่ระดับอก)

| ช่อง | ชื่อในเกม | ท่า |
|---|---|---|
| 1 | `contest_player_cook` | ตัวผู้เล่น (ผมหางม้า) ถือกระทะ เขย่า |
| 2 | `tm1_cook` | ต้น (ผมเกรียน) พลิกสเต๊กด้วยที่คีบ |
| 3 | `tm2_cook` | มายด์ (ผมบ็อบ แว่น) คนหม้อซอส |
| 4 | `tm3_cook` | เบิร์ด (ผมฟู) หั่นผักบนเขียง |
| 5 | `tm4_cook` | แพรว (ผมเปีย) ถือถาดขนมอบใส่ถุงมือกันร้อน |

```
[Master Style] a row of 5 full-body cooking contestants from before, same size, clear green gaps, all in white chef
jackets and red aprons, focused and busy, hands and tools at chest height: 1) the ponytail girl tossing a frying pan,
2) the buzz-cut boy flipping a steak with tongs, 3) the bob-haired girl with glasses stirring a sauce pot,
4) the fluffy-haired boy chopping vegetables on a board, 5) the braided girl holding a baking tray with oven mitts
```
