# ขอภาพเพิ่ม #12: อีเวนต์ "ศึกเชฟเดือด" (v0.5.0)

> อีเวนต์แข่งทำอาหารแบบ fine dining เปิดหลังผ่านด่าน 250
> ผู้เล่นเป็นผู้เข้าแข่งขัน 1 ใน 5 คน มีเชฟใหญ่ 3 คนคุมครัว และมีเมนูใหม่ 9 จาน
> ตอนนี้ในเกมใช้กล่องสีมีชื่อแทนภาพไปก่อน ภาพไหนเสร็จก่อนก็ส่งมาก่อนได้เลย

**ห้ามอ้างอิงรายการหรือเชฟคนดังจริง** (ห้ามใช้คำว่า Hell's Kitchen หรือชื่อเชฟจริงใน prompt) ตัวละครทุกตัวคิดใหม่หมด

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** Claude จะลบพื้นให้ ยกเว้นภาพฉากหลัง (ชุด A) ที่ต้องเต็มภาพ
- ไม่มีตัวหนังสือในภาพ
- ตัวละคร: แนบ `regular-reference.jpg` แล้วบอกว่า **"same art style and proportions as this character"**
- ตั้งชื่อไฟล์ตามคอลัมน์ "ชื่อในเกม" ถ้าสร้างเป็นแผ่นรวมหลายชิ้น ส่งมาทั้งแผ่นได้เลย Claude จะตัดให้

### Master Style (วางไว้หน้าทุก prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, generous empty margin,
solid pure green (#00FF00) background, no text, no watermark, no logo
```

---

## ชุด A: ฉากครัวแข่งขัน (1 ภาพ)

| ชื่อในเกม | คืออะไร |
|---|---|
| `contest_bg` | ครัวแข่งขันในสตูดิโอ ด้านหลังมีไฟสปอตไลต์ เคาน์เตอร์สแตนเลสยาว โทนแดง-ดำ-ทอง แนวนอน 16:9 |

```
Mobile game background, anime cel-shaded style, clean thin dark-purple outline, a dramatic TV cooking-competition
studio kitchen seen from the front, long stainless steel counters across the middle, red and black walls with gold trim,
stage spotlights from above, a big glowing clock on the back wall, empty of people, wide 16:9, no text, no logo
```

## ชุด B: เชฟใหญ่ 3 คน (3 แผ่น แผ่นละ 3 ท่า)

ตัวละครยืนเต็มตัว แต่ละแผ่นมี 3 ท่าเรียงซ้ายไปขวา: **1) เดิน (หันข้างขวา) 2) ยืนกอดอก 3) หัวร้อน ชี้นิ้ว**

| ชื่อในเกม | เชฟ |
|---|---|
| `chef_fr_walk`, `chef_fr_idle`, `chef_fr_angry` | **เชฟอองตวน** สายฝรั่งเศส ชายวัยกลางคน หนวดเรียวงอน หมวกเชฟสูง ผ้าพันคอสีน้ำเงิน-ขาว-แดง |
| `chef_jp_walk`, `chef_jp_idle`, `chef_jp_angry` | **เชฟฮารุโตะ** สายญี่ปุ่น ชายหนุ่มผมดำมัดจุก ผ้าคาดหัวสีขาว เสื้อเชฟสีดำ ถือมีดยาว (ไม่น่ากลัว) |
| `chef_th_walk`, `chef_th_idle`, `chef_th_angry` | **เชฟมาลี** สายไทย หญิงวัยกลางคน ผมเกล้ามวย ทัดดอกมะลิ เสื้อเชฟขาวขลิบลายไทยสีทอง |

```
[Master Style] a character sheet of 3 full-body poses of the same character side by side, same size, clear green gaps:
1) walking to the right in side view, 2) standing with arms crossed, confident, 3) angry, pointing a finger, steam from the head.
The character: <ใส่คำบรรยายเชฟจากตาราง เป็นภาษาอังกฤษ>, a strict but lovable head chef in a white chef jacket
```

## ชุด C: ผู้เข้าแข่งขัน 5 คน (1 แผ่น)

ยืนเต็มตัว หันหน้า ใส่ผ้ากันเปื้อนสีแดงเหมือนกันทุกคน

| ชื่อในเกม | ตัวละคร |
|---|---|
| `contest_player` | ตัวผู้เล่น ผู้หญิงผมหางม้า ยิ้มมั่นใจ |
| `tm1` | **ต้น** ผู้ชายตัวสูง ผมสั้นเกรียน |
| `tm2` | **มายด์** ผู้หญิงผมบ็อบ ใส่แว่น |
| `tm3` | **เบิร์ด** ผู้ชายผมฟู ท่าทางตลก |
| `tm4` | **แพรว** ผู้หญิงผมยาวถักเปีย |

```
[Master Style] a row of 5 different young cooking-contest contestants, full body, facing the viewer, same size,
all wearing the same white chef jacket and red apron, clear green gaps: 1) a confident girl with a ponytail,
2) a tall boy with a buzz cut, 3) a girl with a bob haircut and glasses, 4) a goofy boy with fluffy hair, 5) a girl with a long braid
```

## ชุด D: สถานีทำอาหาร 4 สถานีและจาน (1 แผ่น)

| ชื่อในเกม | คืออะไร |
|---|---|
| `station_protein` | เตาย่างกระทะเหล็กสำหรับเนื้อและปลา |
| `station_sauce` | เตาแก๊สมีหม้อซอสใบเล็ก 2 ใบ |
| `station_veg` | เขียงไม้กับมีด |
| `station_pastry` | เตาอบขนมเล็กๆ ประตูกระจก |
| `contest_plate` | จานกระเบื้องสีขาวทรงกลมขอบกว้าง แบบ fine dining มองจากด้านบนเฉียงๆ |

## ชุด E: องค์ประกอบอาหาร 36 ชิ้น (6 แผ่น แผ่นละ 6 ชิ้น)

แต่ละชิ้นวางเดี่ยวๆ ขนาดใกล้เคียงกัน มองเฉียงจากด้านบน ชื่อไฟล์เป็น `comp_` + ชื่อ:

| แผ่น | ชิ้น (ชื่อไฟล์ `comp_...`) |
|---|---|
| 1 | `pumpkin_puree` ฟักทองบด, `cream` ครีมในถ้วยเล็ก, `crouton` ขนมปังกรอบลูกเต๋า, `mash` มันบด, `steak` สเต๊กสุกพอดี, `wine_sauce` ซอสไวน์แดงในถ้วย |
| 2 | `asparagus` หน่อไม้ฝรั่ง, `microgreens` ผักจิ๋ว, `custard` คัสตาร์ดในถ้วยรามิกิน, `caramel_top` แผ่นคาราเมลแข็ง, `berries` เบอร์รีรวม, `mint` ใบมิ้นต์ |
| 3 | `tuna` ทูน่าหั่นเต๋า, `avocado` อะโวคาโดฝาน, `ponzu` ซอสพอนสึ, `rice` ข้าวปั้นวงกลม, `salmon` แซลมอนย่าง, `miso_glaze` ซอสมิโสะ |
| 4 | `pickles` ผักดองญี่ปุ่น, `shiso` ใบชิโสะ, `pannacotta` พานาคอตต้า, `matcha_sauce` ซอสมัทฉะ, `red_bean` ถั่วแดงกวน, `gold_leaf` ทองคำเปลว |
| 5 | `betel_leaf` ใบชะพลู, `toasted_coconut` มะพร้าวคั่ว, `miang_sauce` น้ำเมี่ยง, `potato` มันฝรั่งต้มก้อน, `lamb` เนื้อแกะ, `massaman` แกงมัสมั่นในถ้วย |
| 6 | `shallots` หอมแดง, `peanuts` ถั่วลิสง, `sticky_rice` ข้าวเหนียว, `mango` มะม่วงสุกฝาน, `coconut_cream` กะทิ, `mung_bean` ถั่วทองกรอบ |

```
[Master Style] a row of 6 separate fine-dining food components, each on its own, same size, seen from a slight top-down angle,
clear green gaps, appetizing and glossy: 1) ... 6) ...
```

## ชุด F: อาหารจัดจานเสร็จแล้ว 9 จาน (2 แผ่น: 5 + 4)

จานขาวใบเดียวกับ `contest_plate` จัดสวยแบบ fine dining

| ชื่อในเกม | จาน |
|---|---|
| `dish_pumpkin_soup` | ซุปครีมฟักทอง ราดครีมเป็นวง โรยขนมปังกรอบ |
| `dish_wine_steak` | สเต๊กวางบนมันบด ราดซอสไวน์ หน่อไม้ฝรั่ง ผักจิ๋วด้านบน |
| `dish_creme_brulee` | เครมบรูเล่ ผิวคาราเมลแตกเล็กน้อย เบอร์รีกับใบมิ้นต์ |
| `dish_tuna_tartare` | ทาร์ทาร์ทูน่าทรงกระบอก อะโวคาโด หยดพอนสึ |
| `dish_miso_salmon` | แซลมอนย่างมิโสะบนข้าวปั้น ผักดอง ใบชิโสะ |
| `dish_matcha_pannacotta` | พานาคอตต้าราดซอสมัทฉะ ถั่วแดง ทองคำเปลว |
| `dish_miang_kham` | เมี่ยงคำห่อในใบชะพลู มะพร้าวคั่ว น้ำเมี่ยง |
| `dish_lamb_massaman` | มัสมั่นแกะ มันฝรั่ง หอมแดง โรยถั่วลิสง |
| `dish_mango_sticky_rice` | ข้าวเหนียวมะม่วง ราดกะทิ โรยถั่วทอง |

## ชุด G: รางวัลและไอคอน (1 แผ่น)

| ชื่อในเกม | คืออะไร |
|---|---|
| `hat` | หมวกเชฟสีขาว (ไอคอนหลอดชีวิต) |
| `trophy` | ถ้วยรางวัลสีทอง มีรูปมีดกับส้อมไขว้ |
| `champion_frame` | กรอบรูปสีทอง ข้างในเป็นตัวผู้เล่น (`contest_player`) ใส่ชุดเชฟชูถ้วย มีกระดาษสีโปรย |
| `avatar_contest_champion` | ตัวผู้เล่นครึ่งตัว ใส่หมวกเชฟ ชูถ้วย (รูปโปรไฟล์) |

## ชุด H: คัตซีน (ฉากหลัง 6 ภาพ + ตัวละครท่าพิเศษ 8 ภาพ)

คัตซีนเป็นช่องการ์ตูน: ฉากหลังอยู่ชั้นหนึ่ง ตัวละคร (พื้นหลังใส) วางทับอีกชั้นแล้วเลื่อนคนละความเร็ว
ตัวละครต้องหน้าตาตรงกับชุด B และ C ทุกภาพ

**ฉากหลัง** (แนวนอน 16:9 เต็มภาพ ไม่ต้องมีตัวละคร เว้นกลางภาพให้ตัวละครยืน)

| ชื่อในเกม | ฉาก |
|---|---|
| `cut_bg_door` | ประตูบานคู่ของครัวแข่งขัน สปอตไลต์ส่องลงมาจากด้านบน ควันจางๆ |
| `cut_bg_lineup` | พื้นครัวแข่งขันมีเส้นเทปให้ยืนเรียงแถว ไฟเวทีด้านหลัง |
| `cut_bg_stage` | เวทีเชฟใหญ่ ฉากหลังมีโลโก้อีเวนต์ (ไม่มีตัวหนังสือ) ไฟสีทอง |
| `cut_bg_spotlight` | ครัวมืด มีสปอตไลต์วงเดียวส่องกลางพื้น |
| `cut_bg_ceremony` | เวทีมอบรางวัล มีแท่นยืนกลาง ม่านแดง ไฟระยิบ |
| `cut_bg_frame` | ใช้ภาพเดียวกับ `champion_frame` (กรอบทอง ตัวเราชูถ้วย) |

**ตัวละครท่าพิเศษ** (พื้นหลังใส เต็มตัว)

| ชื่อในเกม | ท่า |
|---|---|
| `cut_player_trophy` | ตัวผู้เล่น (`contest_player`) ชูถ้วยรางวัลสองมือ ยิ้มกว้าง |
| `cut_player_shock` | ตัวผู้เล่นตกใจ มือจับหน้า เหงื่อตก |
| `cut_chef_fr_clap` / `cut_chef_jp_clap` / `cut_chef_th_clap` | เชฟใหญ่แต่ละคน (ชุด B) ปรบมือ ยิ้มภูมิใจ |
| `cut_chef_fr_point` / `cut_chef_jp_point` / `cut_chef_th_point` | เชฟใหญ่แต่ละคนชี้นิ้วมาที่กล้อง หน้าเข้ม |
