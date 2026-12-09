# ขอภาพเพิ่ม #14: คัตซีนเปิดสาขา (v0.6.0)

> เมื่อเปิดสาขาครั้งแรกจะมีคัตซีนสั้นๆ ราว 10–15 วินาที เป็นช่องการ์ตูน 4 ช่อง:
> 1. ภาพภายนอกสาขา ขึ้นชื่อสาขา
> 2. ตัวเราลากกระเป๋ามาถึงหน้าสาขา
> 3. ในครัว ลูกค้าคนแรกๆ เดินเข้ามา (ใช้ฉาก `bg_*` กับลูกค้าที่ส่งมาแล้ว ไม่ต้องวาดใหม่)
> 4. โชว์กิมมิกของสาขา แล้วขึ้นคำว่า "เปิดร้าน!" (ใช้ฉาก `bg_*` เดิม เอฟเฟกต์ Claude ทำในเกม)
>
> **ส่งมาทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude จะตัดและตั้งชื่อเอง

| เซ็ต | ภาพที่ส่ง | ในแผ่นมี |
|---|---|---|
| A | 1 ภาพ | ภาพภายนอก 4 สาขา (ตาราง 2×2) |
| B | 1 ภาพ | ฉากมาถึงหน้าสาขา 4 ฉาก (ตาราง 2×2) |
| C | 1 ภาพ | ตัวเรา 4 ท่า (แถวเดียว) |

รวม 3 ภาพ ส่งเซ็ตไหนเสร็จก่อนก็ได้ ใส่ตัวอักษรเซ็ตไว้ในชื่อไฟล์ (เช่น `set-A.png`) วางไว้ที่ `art-src/branches/cutscenes/`

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- ฉากหลัง (เซ็ต A, B) เต็มช่อง ไม่มีตัวละคร คั่นแต่ละช่องด้วยเส้นเขียวหนา (#00FF00)
- ตัวละคร (เซ็ต C) พื้นเขียวล้วน (#00FF00) แนบภาพ `contest_player` (ตัวผู้เล่นจากศึกเชฟเดือด) แล้วบอกว่า **"the same character as this one"**
- ไม่มีตัวหนังสือ ไม่มีป้ายชื่อร้านที่เป็นตัวอักษร
- ภาพแผ่นรวมควรใหญ่ที่สุดที่ AI ทำได้ (ด้านยาวอย่างน้อย 2048 px)

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ชุด A: ภาพภายนอกสาขา (1 แผ่น ตาราง 2×2)

ภาพกว้าง 16:9 ต่อช่อง มองจากภายนอกเห็นร้านทั้งร้าน ใช้เป็นช่องแรกของคัตซีน (กล้องค่อยๆ ซูมเข้า)

| ช่อง | ชื่อในเกม | ฉาก |
|---|---|---|
| 1 (บนซ้าย) | `cut_ext_beach` | คาเฟ่ไม้สีอ่อนเปิดโล่งริมหาดตอนกลางวัน ทะเลเทอร์ควอยซ์ ต้นมะพร้าว ธงสามเหลี่ยมพาสเทล |
| 2 (บนขวา) | `cut_ext_kyoto` | ร้านอิซากายะไม้ในตรอกหินยามค่ำ โคมแดงหน้าร้าน ผ้าม่านโนเรนหน้าประตู (ไม่มีตัวอักษร) ต้นเมเปิลแดง |
| 3 (ล่างซ้าย) | `cut_ext_rooftop` | ตึกระฟ้ากลางเมืองยามค่ำ ชั้นบนสุดเป็นภัตตาคารกระจกส่องแสงทอง วิวเมืองเต็มไปด้วยแสงไฟ |
| 4 (ล่างขวา) | `cut_ext_amphawa` | แพไม้ริมน้ำตอนพลบค่ำ หลังคามุงจาก โคมกระดาษ เรือพายจอดเรียง บ้านไม้ริมฝั่ง ท้องฟ้าส้ม-ม่วง |

```
[Master Style] Mobile game backgrounds, one sheet with 4 separate wide 16:9 panels in a 2x2 grid divided by thick pure green (#00FF00) lines, no people, no text, no signs with letters:
1) an open light-wood beach cafe by the sea in bright daylight, turquoise water, golden sand, coconut palms, pastel bunting flags,
2) a small wooden Japanese izakaya on a stone alley at night, red paper lanterns at the door, plain fabric door curtain, red maple tree,
3) a tall city skyscraper at night seen from below, its top floor a glass restaurant glowing warm gold, glittering city lights,
4) an old Thai wooden raft house restaurant on a river at twilight, thatched roof, paper lanterns, small rowboats moored, wooden stilt houses on the bank, orange-purple sky
```

## ชุด B: มาถึงหน้าสาขา (1 แผ่น ตาราง 2×2)

ช่องที่ 2 ของคัตซีน: ตัวเรา (ชุด C) จะเดินเข้ามาจากด้านซ้าย จึงเว้นพื้นที่ด้านซ้าย-กลางให้ว่าง มุมกล้องระดับสายตา

| ช่อง | ชื่อในเกม | ฉาก |
|---|---|---|
| 1 | `cut_arrive_beach` | ทางเดินไม้บนหาดทรายนำไปสู่ประตูคาเฟ่ ร่มชายหาด กระดานโต้คลื่นพิงผนัง |
| 2 | `cut_arrive_kyoto` | หน้าประตูบานเลื่อนไม้ของร้าน โคมแดงสองข้าง ทางหินมีใบเมเปิลร่วง |
| 3 | `cut_arrive_rooftop` | ประตูลิฟต์ทองเปิดออกสู่ล็อบบี้หินอ่อนดำของภัตตาคาร มีวิวเมืองหลังกระจก |
| 4 | `cut_arrive_amphawa` | ท่าน้ำไม้หน้าแพ เรือพายจอดข้าง โคมไฟระยิบเหนือน้ำ |

```
[Master Style] Mobile game backgrounds, one sheet with 4 separate wide 16:9 panels in a 2x2 grid divided by thick pure green (#00FF00) lines, no people, no text, eye-level view with open space on the left and center for a character to stand:
1) a wooden boardwalk over the sand leading to a beach cafe door, beach umbrellas, surfboards leaning on the wall, daylight,
2) the front of a Japanese restaurant with wooden sliding doors, two red lanterns, a stone path with fallen maple leaves, night,
3) golden elevator doors opening into a black marble restaurant lobby with a night city view behind glass,
4) a wooden river pier in front of a raft restaurant, a rowboat tied alongside, twinkling lights over the water, twilight
```

## ชุด C: ตัวเรา 4 ท่า (1 แผ่น แถวเดียว)

ตัวผู้เล่นคนเดียวกับ `contest_player` (ผู้หญิงผมหางม้า) ยืนเต็มตัว ขนาดเท่ากันทุกท่า พื้นเขียว

| ช่อง | ชื่อในเกม | ท่า |
|---|---|---|
| 1 | `cut_player_suitcase` | ลากกระเป๋าเดินทางล้อลาก เดินหันขวา ยิ้ม |
| 2 | `cut_player_wow` | เงยหน้ามอง ตาเป็นประกาย สองมือประสานใต้คาง ตื่นเต้น |
| 3 | `cut_player_apron` | กำลังผูกผ้ากันเปื้อน ยิ้มมั่นใจ |
| 4 | `cut_player_cheer` | ชูกำปั้นขึ้นฟ้า กระโดดดีใจ |

```
[Master Style] a character sheet in a single row of 4 full-body poses, same size, clear green gaps, the same character as the reference (young woman with a ponytail, chef outfit):
1) pulling a rolling suitcase, walking to the right, smiling,
2) looking up in awe with sparkling eyes, hands clasped under her chin,
3) tying her apron, confident smile,
4) jumping with one fist raised in joy
```
