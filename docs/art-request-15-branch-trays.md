# ขอภาพเพิ่ม #15: ถาดวัตถุดิบที่ยังขาด + เครื่องปั่นแบบกว้าง (v0.6.0)

> ในครัวสาขา ของทุกอย่างที่หยิบได้ต้องวางเป็นถาด เหมือนชุด `*_trays` ที่ส่งมาแล้ว (ถาดสแตนเลสสีม่วงอ่อน มองจากด้านหน้า มีของเต็มถาด)
> ตอนนี้มีถาดแค่สาขาละ 6 ใบ ของที่เหลือ (ซอส ท็อปปิ้ง ผลไม้บางอย่าง) ยังไม่มีถาด
> ระหว่างรอ เกมวาดถาดเปล่าแล้ววางรูปของไว้ข้างใน พอได้ภาพจริงจะเปลี่ยนเป็นภาพจริงทันที
> น้ำแข็งไม่ต้องทำถาด ใช้ถังน้ำแข็งที่ส่งมาแล้ว
>
> **ส่งมาทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude จะตัดและตั้งชื่อเอง

| เซ็ต | ภาพที่ส่ง | ในแผ่นมี |
|---|---|---|
| A | 1 ภาพ | ถาดคาเฟ่ริมหาด 4 ใบ (แถวเดียว) |
| B | 1 ภาพ | ถาดอิซากายะเกียวโต 5 ใบ (แถวเดียว) |
| C | 1 ภาพ | ถาดภัตตาคารดาดฟ้า 7 ใบ (แถวเดียว) |
| D | 1 ภาพ | ถาดตลาดน้ำอัมพวา 7 ใบ (แถวเดียว) |
| E | 1 ภาพ | สถานีน้ำปั่นคาเฟ่ริมหาดแบบกว้าง (1 ชิ้น) |

รวม 5 ภาพ ส่งเซ็ตไหนเสร็จก่อนก็ได้ ตั้งชื่อไฟล์ตามเซ็ต (เช่น `trays-A.png`, `blender-E.png`) วางไว้ที่ `art-src/branches/`

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แนบภาพ `*_trays` ของสาขานั้นไปด้วย แล้วพิมพ์ว่า **"same style and same tray as this one"**
- ถาดเรียงแถวเดียว ขนาดเท่ากันทุกใบ เว้นช่องว่างระหว่างถาด พื้นเขียวล้วน (#00FF00)
- ไม่มีตัวหนังสือ
- ภาพแผ่นรวมควรใหญ่ที่สุดที่ AI ทำได้ (ด้านยาวอย่างน้อย 2048 px)

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ชุด A: คาเฟ่ริมหาด (4 ถาด เรียงซ้ายไปขวา)

```
A row of 4 identical tall lavender stainless-steel food trays seen from the front, each filled to the top:
1. coconut halves with fresh white coconut meat, 2. seafood dipping sauce (green chili sauce),
3. tartar sauce with lemon wedges, 4. rainbow sprinkles with red cherries
```

## ชุด B: อิซากายะเกียวโต (5 ถาด)

```
A row of 5 identical tall lavender stainless-steel food trays seen from the front, each filled to the top:
1. soft-boiled ramen eggs cut in half, 2. nori sheets and chopped green scallion,
3. takoyaki sauce and mayonnaise, 4. bonito flakes (katsuobushi), 5. steamed white rice
```

## ชุด C: ภัตตาคารดาดฟ้า (7 ถาด)

```
A row of 7 identical tall lavender stainless-steel food trays seen from the front, each filled to the top:
1. chocolate lava cake batter, 2. red syrup in small glass bottles, 3. blue syrup in small glass bottles,
4. rosemary sprigs and garlic cloves, 5. grated parmesan cheese, 6. lemon wedges, 7. white cream sauce
```

## ชุด D: ตลาดน้ำอัมพวา (7 ถาด)

```
A row of 7 identical tall lavender stainless-steel food trays seen from the front, each filled to the top:
1. morning glory greens, 2. peeled river prawns, 3. seafood dipping sauce (green chili sauce),
4. satay peanut sauce, 5. Thai herbs (lemongrass, galangal, kaffir lime leaves),
6. chopped scallion and sweet corn, 7. sticky rice
```

## ชุด E: สถานีน้ำปั่นคาเฟ่ริมหาด (1 ชิ้น แบบกว้าง)

ภาพเดิมแคบและสูง วางในครัวแล้วดูเล็ก ขอแบบกว้างประมาณ 4:3 (กว้างกว่าสูง)

```
A wide pastel-blue smoothie bar counter seen from the front, about 4:3 wider than tall:
two blenders side by side on the counter top, glass jars of mango, pineapple and strawberry on a shelf behind,
small paper umbrellas and straws in a cup, wooden cabinet doors below, beach cafe style
```
