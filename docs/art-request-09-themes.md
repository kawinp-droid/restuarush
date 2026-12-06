# ขอภาพและเพลงเพิ่ม #9: ธีมร้าน 4 ธีม (ภาพ 8 ภาพ + เพลง 4 เพลง)

> ในหน้าตกแต่งร้านจะมีแท็บใหม่ **"ธีมร้าน"** เลือกธีมแล้ว ผนัง พื้นครัว และเพลงในร้านจะเปลี่ยนพร้อมกัน
> ธีมเดิม (ร้านอาหารกลางคืนสีม่วง) ยังใช้ได้ฟรีเหมือนเดิม ธีมใหม่ซื้อด้วยเหรียญ เป็นของสวยอย่างเดียว ไม่เพิ่มพลัง

| ธีม | ราคา | ผนัง | พื้นครัว | เพลง |
|---|---|---|---|---|
| คาเฟ่แมว | 1,500 | `bg_wall_cat` | `bg_kitchen_cat` | `bgm_cat` |
| ซากุระ | 2,000 | `bg_wall_sakura` | `bg_kitchen_sakura` | `bgm_sakura` |
| ริมทะเล | 2,500 | `bg_wall_beach` | `bg_kitchen_beach` | `bgm_beach` |
| คริสต์มาส | 3,000 | `bg_wall_xmas` | `bg_kitchen_xmas` | `bgm_xmas` |

ธีมไหนยังไม่มีภาพครบ 2 ภาพ ธีมนั้นจะยังไม่ขึ้นในร้าน ส่งมาทีละธีมก็ได้

---

## ภาพผนัง (ธีมละ 1 ภาพ)

**ข้อกำหนด:**
- **แนบภาพผนังเดิมไปด้วยทุกครั้ง** (ภาพ `wall-reference.jpg` ที่ Claude ส่งให้ในแชท) แล้วบอกว่าให้ใช้ **องค์ประกอบเดิมทุกอย่าง**:
  - หน้าต่าง 3 บาน ตำแหน่งและขนาดเท่าเดิม ข้างนอกเป็นท้องฟ้ากลางคืน (ยกเว้นธีมที่บอกไว้)
  - โปสเตอร์ 2 แผ่นที่ขอบซ้ายและขวา ตำแหน่งเดิม
  - ไฟประดับเส้นยาวด้านบน
  - ม้านั่งกับโต๊ะด้านล่าง
- **เปลี่ยนแค่สี ลวดลายผนัง ของประดับ และวิวนอกหน้าต่าง**
- ภาพแนวนอนกว้าง **สัดส่วนประมาณ 21:9** เท่าภาพเดิม
- **ไม่ต้องใช้พื้นหลังสีเขียว** (เป็นภาพพื้นหลังเต็มภาพ)
- ไม่มีคนในภาพ ไม่มีตัวหนังสือ

### Prompt ผนัง

ใช้ **Master Style** ด้านล่างนำหน้าทุก prompt

**คาเฟ่แมว**
```
[Master Style] the same diner wall as the attached picture, same three windows, same two posters at the
edges, same string lights and the same booths and tables, redesigned as a cozy cat cafe: warm cream walls
with a soft paw-print wallpaper pattern, little cat-ear shapes on the window frames, a sleeping cat on one
booth seat, posters with cute cat faces, warm golden string lights, night sky outside.
```

**ซากุระ**
```
[Master Style] the same diner wall as the attached picture, same three windows, same two posters at the
edges, same string lights and the same booths and tables, redesigned in a Japanese sakura theme: soft pale
pink walls, light wooden trim, cherry blossom branches painted across the wall, pink paper lanterns as the
string lights, a full moon and drifting pink petals outside the windows.
```

**ริมทะเล**
```
[Master Style] the same diner wall as the attached picture, same three windows, same two posters at the
edges, same string lights and the same booths and tables, redesigned as a seaside diner: light sky-blue
and white striped walls, rope and shell trim, a lifebuoy and starfish as decorations, the posters show a
beach and a surfboard, outside the windows a calm sea at sunset with orange and pink sky.
```

**คริสต์มาส**
```
[Master Style] the same diner wall as the attached picture, same three windows, same two posters at the
edges, same string lights and the same booths and tables, redesigned for Christmas: deep red and forest
green walls with a snowflake pattern, pine garland with red bows along the top, colorful Christmas string
lights, the posters show a Christmas tree and a gingerbread house, snow falling outside the windows at night.
```

---

## ภาพพื้นครัว (ธีมละ 1 ภาพ)

**ข้อกำหนด:**
- **แนบภาพพื้นเดิมไปด้วย** (ภาพ `floor-reference.jpg` ที่ Claude ส่งให้ในแชท)
- มุมกล้อง เส้นขอบ และขอบเคาน์เตอร์ด้านบน**เหมือนเดิมทุกอย่าง** เปลี่ยนแค่สีและลายกระเบื้อง
- พื้นต้อง**เรียบ ไม่มีลายวุ่นวาย** เพราะสถานีทำอาหารจะวางทับ
- สัดส่วนประมาณ 21:9 ไม่ต้องใช้พื้นหลังสีเขียว ไม่มีตัวหนังสือ

### Prompt พื้นครัว

**คาเฟ่แมว**
```
[Master Style] the same kitchen floor as the attached picture, same angle and same counter edge at the top,
tiles changed to warm caramel and cream checkers with a tiny paw print on some tiles, calm and simple.
```

**ซากุระ**
```
[Master Style] the same kitchen floor as the attached picture, same angle and same counter edge at the top,
floor changed to light natural wood planks with a few pink petals scattered, calm and simple.
```

**ริมทะเล**
```
[Master Style] the same kitchen floor as the attached picture, same angle and same counter edge at the top,
tiles changed to white and sea-blue checkers with a light sandy tone, calm and simple.
```

**คริสต์มาส**
```
[Master Style] the same kitchen floor as the attached picture, same angle and same counter edge at the top,
tiles changed to red and white checkers with a soft green border, calm and simple.
```

---

## Master Style (วางไว้หน้า prompt ภาพทุกภาพ)
```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, cute and premium casual cooking game look,
soft evening lighting, wide 21:9 landscape, no people, no text, no watermark, no logo
```

ใช้ AI ตัวเดิมในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**

---

## เพลงประจำธีม (ธีมละ 1 เพลง)

**ข้อกำหนด:**
- **บรรเลงอย่างเดียว ไม่มีเสียงร้อง**
- ยาว **2–3 นาที** และ**วนกลับมาต้นเพลงได้เนียน** (ท้ายเพลงไม่จบแบบปิดฉาก)
- ความเร็วพอๆ กับเพลงเดิมในเกม สนุก ฟังได้นานไม่เบื่อ ไม่ดังกระแทก
- ส่งเป็นไฟล์ **mp3**

ใช้ใน AI ทำเพลง (เช่น Suno) ใส่ prompt ด้านล่างในช่อง Style และเลือก **Instrumental**

**คาเฟ่แมว** (`bgm_cat`)
```
cozy lo-fi jazz cafe, instrumental, soft piano, brushed drums, upright bass, light vibraphone, playful
pizzicato strings, warm and cute, 95 bpm, seamless loop, cooking game background music
```

**ซากุระ** (`bgm_sakura`)
```
gentle Japanese pop instrumental, koto and shamisen melody with soft synth pads, light taiko and shaker,
bright pentatonic hook, spring festival mood, 100 bpm, seamless loop, cooking game background music
```

**ริมทะเล** (`bgm_beach`)
```
sunny tropical beach pop, instrumental, ukulele strums, steel drums, marimba, light bossa nova groove,
relaxed and happy, 105 bpm, seamless loop, cooking game background music
```

**คริสต์มาส** (`bgm_xmas`)
```
cheerful Christmas swing, instrumental, sleigh bells, celesta and glockenspiel melody, walking bass,
soft brass, cozy holiday diner mood, 110 bpm, seamless loop, cooking game background music
```

---

## ส่งงาน

1. ส่งภาพและเพลงมาในแชทได้เลย บอกชื่อธีมด้วย
2. ทยอยส่งทีละธีมได้ ธีมไหนครบทั้ง 2 ภาพ ธีมนั้นจะขึ้นในร้านทันที
   - ถ้าธีมไหนยังไม่มีเพลง ตอนใช้ธีมนั้นจะเล่นเพลงเดิมไปก่อน
3. Claude จะใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดู
