# ขอภาพเพิ่ม #15: ถาดวัตถุดิบที่ยังขาด + เครื่องครัวแบบวางบนเคาน์เตอร์ (v0.6.0)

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
| E | 1 ภาพ | เครื่องครัวคาเฟ่ริมหาด 4 ชิ้น แบบวางบนเคาน์เตอร์ (แถวเดียว) |
| F | 1 ภาพ | เครื่องครัวอิซากายะ 4 ชิ้น |
| G | 1 ภาพ | เครื่องครัวภัตตาคารดาดฟ้า 4 ชิ้น |
| H | 1 ภาพ | เครื่องครัวตลาดน้ำ 6 ชิ้น |

รวม 8 ภาพ ส่งเซ็ตไหนเสร็จก่อนก็ได้ ตั้งชื่อไฟล์ตามเซ็ต (เช่น `trays-A.png`, `machines-E.png`) วางไว้ที่ `art-src/branches/`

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

## ชุด E–H: เครื่องครัวแบบวางบนเคาน์เตอร์ (สาขาละ 1 แผ่น)

ตอนนี้ครัวสาขาใช้บล็อกเคาน์เตอร์สีแบบร้านหลักแล้ว แต่รูปเครื่องเดิมเป็นตู้สูงยืนบนพื้น พอใส่ในบล็อกเลยดูเล็กและกดยาก
ขอวาดใหม่เป็น **เครื่องเตี้ยและกว้าง (ประมาณ 4:3) วางบนเคาน์เตอร์** แบบหม้อทอดกับเตาอบพิซซ่าของร้านหลัก
มองจากด้านหน้าเอียงลงเล็กน้อย ให้เห็นพื้นที่ทำอาหารด้านบนชัด ๆ (ตะแกรง ตะกร้า ช่องใส่ของ) และไม่ต้องมีอาหารอยู่บนเครื่อง เพราะเกมวางอาหารเอง

```
A row of N kitchen machines for a cooking game, each short and wide (about 4:3), made to sit on top of a counter,
front view tilted slightly down so the cooking surface is clearly visible, empty (no food on them), same size each:
```

- **E คาเฟ่ริมหาด (4):** 1. soft-serve ice cream machine (pastel pink) with 2 nozzles, 2. smoothie station with 2 blenders side by side (pastel blue), 3. stainless deep fryer with one basket, 4. seafood grill with a wide grate
- **F อิซากายะ (4):** 1. Japanese tea station with tea urn and dango display, 2. ramen noodle boiler with one basket, 3. takoyaki griddle pan, 4. charcoal yakitori grill (brick)
- **G ดาดฟ้า (4):** 1. mocktail bar with syrup dispensers (gold), 2. small luxury oven with glass door, 3. pasta boiler with one basket (black marble), 4. steak grill with flames (gold and black)
- **H ตลาดน้ำ (6):** 1. noodle boiler with one basket, 2. oyster omelette flat griddle, 3. deep fryer with one basket, 4. charcoal grill for skewers (brick), 5. coconut milk clay jar on a small stand, 6. Thai dessert glass display case
