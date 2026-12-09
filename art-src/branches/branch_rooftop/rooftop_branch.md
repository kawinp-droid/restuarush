# เอกสารออกแบบสาขาใหม่: ภัตตาคารลอยฟ้าบนดาดฟ้า (Skyline Rooftop Lounge)

* **เงื่อนไขการปลดล็อก:** เคลียร์ด่านหลักที่ 250 (และเป็นเกณฑ์ทุกๆ 50 ด่านหลักสำหรับสาขาถัดไป)
* **ราคาปลดล็อกสาขา:** 200,000 เหรียญ
* **ธีมและบรรยากาศ:** ภัตตาคารหรูระดับไฟน์ไดนิงบนยอดตึกระฟ้าใจกลางเมืองยามค่ำคืน ผนังกระจกบานใหญ่สูงจากพื้นจรดเพดานมองเห็นวิวแสงไฟเมืองและตึกระฟ้าแบบพาโนรามา ตกแต่งด้วยหินอ่อนสีดำตัดขอบทองเหลือง แสงไฟแชนเดอเลียร์อบอุ่น พื้นครัวหินอ่อนเงาวับ
* **กิมมิกประจำสาขา (VIP Fine Dining):** ลูกค้าส่วนใหญ่เป็นสายกระเป๋าหนัก จานอาหารมีราคาสูงมากแต่ความอดทนน้อยลงเล็กน้อย และมีโอกาสเจอ **นักวิจารณ์ลับ** บ่อยขึ้น 2 เท่า หากเสิร์ฟพลาดหรือทำไหม้จะเสียรายได้สูง

---

## 1. รายการ Asset ภาพประกอบ (Skyline Rooftop Lounge)

| หมวดหมู่ | ชื่อไฟล์อ้างอิง | รายละเอียดภายในภาพ |
| :--- | :--- | :--- |
| **ฉากหลัง** | `bg_skyline_rooftop.png` | ฉากหลังเต็มเฟรมครัวเปิดหินอ่อนดำ-ทองบนดาดฟ้า กระจกบานใหญ่เห็นวิวตึกระฟ้าและแสงไฟเมืองยามค่ำคืน (ตรงตามฉากเล่นจริง) |
| **เมนูสำเร็จรูป (3×3)** | `rooftop_menu_items.png` | **แถว 1:** สเต๊กเนื้อวากิวซอสไวน์แดง, สเต๊กริบอายกระเทียมเนยสมุนไพร, ล็อบสเตอร์อบชีสเทอร์มิดอร์<br>**แถว 2:** พาสต้าทรัฟเฟิลครีมซอส, สปาเกตตีซีฟู้ดไวน์ขาว, ซุปครีมเห็ดทรัฟเฟิล<br>**แถว 3:** ม็อกเทลบลูฮาวายประกายทอง, ม็อกเทลเบอร์รีโรสสปาร์กลิง, ช็อกโกแลตลาวาทองคำเปลว |
| **วัตถุดิบแยกชิ้น (4×4)** | `rooftop_ingredients.png` | **แถว 1:** เนื้อวากิวลายหินอ่อนดิบ, สเต๊กวากิวย่างสุก, เนื้อล็อบสเตอร์ดิบ, ล็อบสเตอร์อบชีส<br>**แถว 2:** เส้นพาสต้าสด, ซอสครีมเห็ดทรัฟเฟิล, เห็ดทรัฟเฟิลสไลซ์, เนยสมุนไพรและโรสแมรี<br>**แถว 3:** ซอสไวน์แดงเข้มข้น, ชีสขูดฝอย, แก้วค็อกเทลเปล่าขอบทอง, น้ำเชื่อมเบอร์รีและเลมอน<br>**แถว 4:** แป้งเค้กช็อกโกแลตดิบ, เค้กช็อกโกแลตลาวาสุก, วิปครีมและเบอร์รี, แผ่นทองคำเปลวตกแต่ง |
| **สถานีทำอาหาร (แนวตั้ง)** | `rooftop_stations.png` | เตาแพนเซียร์สเต๊กหินอ่อนดำ-ทอง, เตาอบล็อบสเตอร์และลาวาเค้กบิวท์อิน, เตาต้มและผัดพาสต้าสแตนเลสทองเหลือง, เคาน์เตอร์บาร์ชงม็อกเทลหรู |
| **ถาดวัตถุดิบ (6 ช่อง)** | `rooftop_trays.png` | ถาดเนื้อวากิวสด, ถาดกุ้งล็อบสเตอร์ผ่าซีก, ถาดเส้นพาสต้าสด, ถาดเห็ดทรัฟเฟิลสไลซ์, ถาดชีสขูดฝอย, ถาดผลไม้เบอร์รีรวม |
| **ลูกค้าทั่วไป (4×4)** | `rooftop_customers.png` | นักธุรกิจหนุ่มสูทหรู, เซเลบริตี้สาวชุดราตรี, เชฟมิชลินนักชิม, คู่รักดินเนอร์สุดหรู (ครบ 4 อารมณ์ต่อคน) |
| **ลูกค้าบอส** | *ใช้ชุดเดิม* | **หมายเหตุ:** ใช้งานตัวละคร Boss / นักวิจารณ์ลับชุดเดิมจากด่านปกติ ไม่ต้องสร้าง Asset ใหม่ |
| **ภาพประกอบฉากเล่น** | `rooftop_gameplay_example.png` | ตัวอย่างการจัดวางสถานี ถาดวัตถุดิบ และลูกค้าในหน้าจอเกมเพลย์ด่าน 251 (ปลดล็อกสาขา) |

---

## 2. ชุดคำสั่งสร้างภาพ (Image Prompts) — ใช้ Master Style เดิม

> **หมายเหตุ:** พิมพ์ `"same style as before"` นำหน้าทุกครั้งเมื่อเจนภาพในแชทเดิม เพื่อให้ลายเส้นและโทนสีตรงกับสาขาก่อนหน้า

### 2.1 ฉากหลัง (`bg_skyline_rooftop.png` — 16:9)
```text
[Master Style] Full-frame background illustration of a luxury rooftop fine-dining open kitchen at night, no characters, no people. Floor-to-ceiling panoramic glass windows showing a glittering city skyline with skyscrapers and warm night lights. Black marble and brushed gold accents, warm modern chandelier lighting, polished dark stone floor, clean empty counter space in the foreground ready for cooking stations.
```

### 2.2 ชุดเมนูสำเร็จรูป 9 รายการ (`rooftop_menu_items.png` — 1:1 Grid 3×3)
```text
[Master Style] A 3x3 grid of 9 luxury fine-dining dishes on white and gold-rimmed plates/glasses, clear gaps, solid pure green (#00FF00) background:
Row 1: 1) Wagyu steak with red wine reduction and asparagus, 2) Ribeye steak with herb garlic butter, 3) Baked lobster thermidor with melted golden cheese.
Row 2: 4) Truffle cream pasta with shaved black truffles, 5) Seafood white wine spaghetti, 6) Creamy truffle mushroom soup in a fine bowl.
Row 3: 7) Blue sparkling mocktail with gold shimmer, 8) Rose berry mocktail in a tall crystal glass, 9) Chocolate lava cake topped with edible gold leaf and raspberry.
```

### 2.3 วัตถุดิบแยกชิ้น 16 รายการ (`rooftop_ingredients.png` — 1:1 Grid 4×4)
```text
[Master Style] A 4x4 grid of 16 separated fine-dining cooking ingredients and components, clear green gaps, solid pure green (#00FF00) background:
Row 1: 1) Raw marbled wagyu beef cut, 2) Seared wagyu steak, 3) Raw split lobster tail, 4) Baked cheesy lobster tail.
Row 2: 5) Fresh raw pasta nest, 6) Bowl of truffle cream sauce, 7) Sliced black truffles, 8) Herb butter pat with rosemary sprig.
Row 3: 9) Small pitcher of red wine sauce, 10) Pile of grated cheese, 11) Empty gold-rimmed cocktail glass, 12) Berry syrup bottle with lemon wedge.
Row 4: 13) Unbaked chocolate cake batter in ramekin, 14) Baked molten chocolate lava cake, 15) Whipped cream dollop with berries, 16) Edible gold leaf flakes.
```

### 2.4 สถานีทำอาหารแนวตั้ง (`rooftop_stations.png` — 16:9 Row of 4)
```text
[Master Style] A row of 4 vertical front-facing kitchen stations for a luxury black-and-gold rooftop restaurant, matching the exact vertical cabinet perspective from before, clear green gaps, solid pure green (#00FF00) background:
1) Black marble and gold flat-top steak sear grill with sizzling wagyu steaks,
2) Built-in luxury stainless and gold double deck oven for lobster and lava cakes,
3) Brass-accented pasta boiler and saute station with copper pan,
4) Sleek black-and-gold mocktail bar dispenser station with crystal glasses.
```

### 2.5 ถาดสแตนเลสใส่วัตถุดิบ 6 ช่อง (`rooftop_trays.png` — 16:9 Row of 6)
```text
[Master Style] A row of 6 top-down angled stainless steel GN prep trays filled with fresh fine-dining ingredients, matching the exact tray perspective from before, clear green gaps, solid pure green (#00FF00) background:
1) Raw marbled wagyu steaks, 2) Raw split lobster tails, 3) Fresh pasta nests, 4) Sliced black truffles, 5) Shredded golden cheese, 6) Fresh mixed raspberries and blackberries.
```

### 2.6 กลุ่มลูกค้าประจำสาขา (`rooftop_customers.png` — 4:3 Grid 4×4)
```text
[Master Style] A 4x4 character expression sheet of 4 upscale rooftop restaurant customers (bust-up portraits), clear green gaps, solid pure green (#00FF00) background. Columns from left to right: 1) Happy/thumbs up, 2) Neutral waiting 1, 3) Neutral waiting 2, 4) Angry/impatient:
Row 1: Handsome young businessman in a tailored dark suit and gold watch,
Row 2: Glamorous celebrity woman in an evening dress with pearl earrings,
Row 3: Distinguished older food critic in a sharp blazer and glasses,
Row 4: Stylish young woman in a chic cocktail dress holding a clutch.
```