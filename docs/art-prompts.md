# Restuarush: prompt สำหรับสร้างภาพทั้งหมดในเกม

คู่มือนี้ใช้สร้างภาพในเกมด้วย AI สร้างภาพ (เช่น ChatGPT, Midjourney, Leonardo, Ideogram)
สร้างภาพเสร็จแล้วใส่โฟลเดอร์ส่งมา Claude จะตัดขอบ ย่อขนาด และใส่เข้าเกมให้

> prompt เป็นภาษาอังกฤษ เพราะ AI สร้างภาพเข้าใจภาษาอังกฤษแม่นกว่าภาษาไทย

---

## 0. อ่านก่อน (สำคัญ)

1. **ห้ามใส่ชื่อ MLBB / Mobile Legends / SpongeBob หรือชื่อเกม/ตัวละครอื่นใน prompt**
   เกมต้องมีภาพเป็นของตัวเอง ให้บรรยายสไตล์แทน เช่น "anime cel-shaded mobile game"
2. **พื้นหลังโปร่งใส (PNG)** ทุกภาพ ยกเว้นฉากหลังในหัวข้อ 7
   - ถ้า AI ทำพื้นโปร่งใสไม่ได้ ให้สั่ง **พื้นสีเรียบ (เขียว #00FF00 หรือขาวล้วน)** แล้ว Claude จะลบพื้นให้
3. **1 ภาพ = 1 ชิ้น** อยู่กลางภาพ **เว้นขอบรอบๆ** ไม่ให้อะไรชนขอบภาพ
4. **สไตล์ต้องเหมือนกันทุกภาพ**: ขึ้นต้นทุก prompt ด้วย Master Style ในหัวข้อ 1
   - ใน Midjourney ใช้ `--sref` (ภาพอ้างอิงสไตล์) หรือ `--seed` ตัวเดิมด้วย
   - ใน ChatGPT สร้างทุกภาพในแชทเดียวกัน แล้วพิมพ์ว่า "same style as before"
5. **ห้ามมีตัวหนังสือในภาพ** (AI มักเขียนผิด) Claude จะใส่ข้อความภาษาไทยในเกมเอง
6. **ขนาด**: ด้านยาวอย่างน้อย 1024 px แล้ว Claude จะย่อให้เอง
7. ตั้งชื่อไฟล์ **ให้ตรงกับคอลัมน์ File ทุกตัวอักษร** (เช่น `bun_top.png`) เพราะโค้ดหาภาพจากชื่อไฟล์

---

## 1. Master Style (วางไว้หน้าทุก prompt)

### แบบ C: อนิเมะ กลางคืน (สไตล์ที่เลือกไว้แล้ว)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette (pinks, purples, warm yellows),
centered single object, generous empty margin, transparent background, no text, no watermark, no logo
```

### อีกแบบ: สว่าง มันวาว ดูเป็น 3D (ใกล้ภาพตัวอย่างที่ส่งมา)
```
Mobile game asset, polished stylized 3D render look, soft studio lighting, glossy highlights,
rounded chunky shapes, saturated warm colors, subtle ambient occlusion, high detail but clean readable silhouette,
premium casual cooking game look, centered single object, generous empty margin, transparent background,
no text, no watermark, no logo
```

> เลือกแบบเดียวแล้วใช้กับทุกภาพ ถ้าผสมกันหน้าจอจะดูไม่เข้ากัน

### Negative prompt (ถ้า AI มีช่องให้ใส่)
```
text, letters, words, watermark, logo, signature, frame, border, multiple objects, cropped, cut off,
background scenery, blurry, low resolution, photorealistic, realistic photo, deformed
```

---

## 2. วัตถุดิบเบอร์เกอร์ (ภาพพวกนี้ซ้อนกัน ต้องระวังเป็นพิเศษ)

ในเกมจะเอาภาพพวกนี้ซ้อนเป็นเบอร์เกอร์จากล่างขึ้นบน: ขนมปังล่าง → เนื้อ → ผักกาด → มะเขือเทศ → หอม → ขนมปังบน
**ทุกภาพต้องมุมเดียวกัน (มองจากด้านหน้า เงยลงนิดหน่อยประมาณ 15°) และกว้างเท่ากัน**

| File | สัดส่วน | Prompt (ต่อท้าย Master Style) |
|---|---|---|
| `bun_top.png` | 5:2 wide | `top half of a hamburger bun seen from the front at a slight high angle, golden brown dome, sesame seeds, flat bottom edge, fills the full width` |
| `bun_bottom.png` | 5:2 wide | `bottom half of a hamburger bun seen from the front, flat top surface, rounded bottom, golden toasted, fills the full width` |
| `patty_raw.png` | 2:1 | `raw pink beef burger patty, side view slightly from above, round thick disc, fills the full width` |
| `patty_side1.png` | 2:1 | `burger patty half cooked: top side still raw pink, bottom side browned, side view` |
| `patty_cooked.png` | 2:1 | `perfectly grilled beef burger patty, brown with dark grill marks, juicy, side view` |
| `patty_burnt.png` | 2:1 | `burnt charred black burger patty with small glowing embers and a wisp of smoke, side view` |
| `lettuce_layer.png` | 10:3 wide | `wavy fresh green lettuce leaf layer for a burger, side view, thin and wide, fills the full width` |
| `tomato_layer.png` | 10:3 wide | `two round red tomato slices side by side, side view, thin layer for a burger` |
| `onion_layer.png` | 10:3 wide | `two purple onion rings side by side, side view, thin layer for a burger` |

**เคล็ดลับ:** สร้างเป็น "แผ่นรวมวัตถุดิบ" (ทุกชั้นแยกกัน เรียงแถวเดียว) ในภาพเดียว มุมกับความกว้างจะตรงกันหมด แล้วให้ Claude ตัดแยกเป็นไฟล์
```
[Master Style] sprite sheet of hamburger ingredients laid out separately in one row with space between:
bottom bun, beef patty, lettuce layer, tomato slices, onion rings, top bun with sesame;
all the same width, same front view at slight high angle
```

---

## 3. สถานีในครัว

| File | สัดส่วน | Prompt |
|---|---|---|
| `grill_slot.png` | 1:1 | `square top-down view of one empty barbecue grill cooking spot, dark metal grates, faint orange glow of fire below` |
| `patty_box.png` | 1:1 | `small open cooler box full of stacked raw pink burger patties, front view` |
| `plate.png` | 4:1 very wide | `empty white round serving plate seen from the side at low angle, very wide and flat` |
| `fryer.png` | 1:1 | `compact stainless steel deep fryer machine with golden bubbling oil and a fry basket, front view` |
| `fries.png` | 1:1 | `pink paper carton full of golden french fries with a small yellow star on the carton, front view` |
| `trash.png` | 1:1 | `mint green kitchen trash bin with lid, front view` |
| `soda_machine.png` | 12:13 | `small pink soda fountain dispenser machine, front view, with nozzle and drip tray` |
| `soda_cup.png` | 1:1 | `takeaway soda cup with pink lid and a straw, full of fizzy drink, front view` |
| `oven.png` | 4:3 | `cute brick pizza oven with arched opening and glowing fire inside, front view` |
| `icecream_machine.png` | 12:13 | `small soft-serve ice cream machine, pastel blue and white, front view, with dispenser lever` |

---

## 4. พิซซ่า

| File | สัดส่วน | Prompt |
|---|---|---|
| `dough.png` | 1:1 | `ball of fresh pizza dough, top-down view` |
| `pizza_base.png` | 1:1 | `round pizza with tomato sauce and melted cheese, no toppings, top-down view` |
| `pizza_burnt.png` | 1:1 | `burnt black charred round pizza with smoke wisps, top-down view` |
| `pepperoni.png` | 1:1 | `single round pepperoni slice, top-down view` |
| `mushroom.png` | 1:1 | `single cute brown mushroom slice/whole mushroom, front view` |

> เกมวางท็อปปิ้งบนพิซซ่าเอง (`pepperoni` หรือ `mushroom` 3 ชิ้นบน `pizza_base`) ไม่ต้องสร้างภาพพิซซ่าที่มีท็อปปิ้งแล้ว

---

## 5. ไอศกรีม

3 ภาพต้องใช้โคนเดียวกัน ตำแหน่งเดียวกัน ต่างกันแค่จำนวนลูก

| File | สัดส่วน | Prompt |
|---|---|---|
| `cone_1.png` | 10:13 | `ice cream waffle cone with one strawberry scoop, front view` |
| `cone_2.png` | 10:13 | `ice cream waffle cone with two scoops stacked: strawberry bottom, vanilla top, front view` |
| `cone_3.png` | 10:13 | `ice cream waffle cone with three scoops stacked: strawberry, vanilla, mint, front view` |

---

## 6. ลูกค้า (5 คน × 3 อารมณ์ = 15 ภาพ)

ครอป **ตั้งแต่อกขึ้นไป** (ด้านล่างของภาพจะโดนเคาน์เตอร์บัง) คนละ 3 ภาพ: **ยิ้ม / เฉยๆ / โกรธ**
**ทั้ง 3 ภาพต้องเป็นคนเดิม ชุดเดิม ท่าเดิม เปลี่ยนแค่สีหน้า**

รูปแบบ prompt:
```
[Master Style] chibi anime customer character, bust portrait from chest up, facing front,
big expressive eyes, {CHARACTER}, {MOOD}, consistent character design
```

| คน | {CHARACTER} |
|---|---|
| customer_1 | `boy with spiky dark-blue hair, red t-shirt` |
| customer_2 | `girl with long pink hair and a small yellow hair clip, teal shirt` |
| customer_3 | `boy with black hair and a red baseball cap, yellow hoodie, tan skin` |
| customer_4 | `girl with blonde hair in two buns with a pink bow, purple shirt` |
| customer_5 | `boy with silver hair wearing pink headphones, green jacket, darker skin` |

| อารมณ์ | {MOOD} | File |
|---|---|---|
| happy | `happy smiling with blush, open cheerful smile` | `customer_N_happy.png` |
| ok | `neutral slightly impatient expression, flat mouth` | `customer_N_ok.png` |
| angry | `angry frowning, furrowed brows, small red anger vein mark` | `customer_N_angry.png` |

(เช่น `customer_2_angry.png` รวมทั้งหมด 15 ไฟล์)

เพิ่มเติม:
| File | สัดส่วน | Prompt |
|---|---|---|
| `sweat.png` | 1:1 | `single blue anime sweat drop` |

---

## 7. ฉากหลัง (ภาพพวกนี้ต้องมีพื้นหลัง ไม่โปร่งใส)

| File | ขนาด | Prompt |
|---|---|---|
| `bg_wall.png` | 1280×296 (กว้างมาก ประมาณ 4.3:1) | `[Master Style without "transparent background"] interior back wall of a cozy night diner, wide panorama, three windows showing starry night sky, string of colorful fairy lights across the top, purple wall with darker wood wainscot at the bottom, no people, empty, soft and not too busy so characters stand out` |
| `counter.png` | 1280×32 (แถบบางมาก) | `long front edge of a diner counter, light marble top edge and dark rose wood front, seamless horizontal strip` |
| `bg_kitchen.png` | 1280×394 (ประมาณ 3.2:1) | `top-down-ish view of a kitchen floor/counter surface, purple-gray checker tiles, darker shelf strip along the bottom, empty, no objects, seamless, low contrast` |

> ฉากหลังต้อง **เรียบ สีไม่ตัดกันมาก** เพราะสถานีกับของต่างๆ วางทับอยู่ข้างบน
> ภาพที่กว้างมาก (bg_wall, counter) AI สร้างยาก ให้สร้างเป็น 16:9 หรือ 3:1 แล้ว Claude จะครอปให้

---

## 8. ไอคอน UI

| File | สัดส่วน | Prompt |
|---|---|---|
| `coin.png` | 1:1 | `shiny gold game coin with a star emblem, front view` |
| `star_on.png` | 1:1 | `glossy golden star rating icon` |
| `star_off.png` | 1:1 | `dark slate gray empty star rating icon, same shape as golden star` |
| `lock.png` | 1:1 | `cute golden padlock icon` |
| `spark.png` | 1:1 | `four-pointed white sparkle twinkle, soft glow` |

ไอคอนแอป:
| File | Size | Prompt |
|---|---|---|
| `icon.png` | 1024×1024 (มีพื้นหลัง) | `app icon, a delicious cute hamburger in the center, night purple background with soft pink glow and light rays, small sparkles, no text, full bleed square` |

---

## 9. รายชื่อไฟล์ทั้งหมด (52 ไฟล์)

```
burger:   bun_top bun_bottom patty_raw patty_side1 patty_cooked patty_burnt lettuce_layer tomato_layer onion_layer
station:  grill_slot patty_box plate fryer fries trash soda_machine soda_cup oven icecream_machine
pizza:    dough pizza_base pizza_burnt pepperoni mushroom
ice:      cone_1 cone_2 cone_3
people:   customer_{1..5}_{happy,ok,angry}  (15)   sweat
bg:       bg_wall counter bg_kitchen
ui:       coin star_on star_off lock spark   icon
```

ไม่ต้องทำทีเดียวครบ **เริ่มทีละกลุ่มก่อนได้** (เช่น เบอร์เกอร์ + customer_1) ดูในเกมว่าโอเคไหม แล้วค่อยทำต่อ

## 10. วิธีส่งภาพ

ใส่ทุกไฟล์ในโฟลเดอร์ `art-src/` ที่โฟลเดอร์หลักของโปรเจกต์ (ถ้ายังไม่มีให้สร้าง) แล้วบอก Claude จะจัดการต่อให้:
- ลบพื้นหลัง (ถ้ายังไม่โปร่งใส) และตัดขอบว่าง
- ย่อขนาดและแปลงเป็น WebP ให้เกมโหลดเร็ว
- ใส่เข้าโค้ด (ไฟล์ไหนยังไม่มี เกมจะใช้ภาพเดิมแทนอัตโนมัติ)
- เช็กว่าในเกมออกมาเป็นยังไง แล้วบอกว่าภาพไหนควรสร้างใหม่
