# Prompt สร้างรูปโมดูลาร์สำเร็จรูป (finished images) — ย้อมแค่สีผม/สีตาในเกม

> ไฟล์นี้รวม prompt ทุกใบสำหรับสร้างภาพตัวละคร “เชฟของฉัน” แบบ**รูปสำเร็จ** (มีผมบนหัวแล้ว)
> ในเกมจะไม่ต้องซ้อนชิ้นผมแยก — แค่ย้อม**สีผม** (จากผมเงินขาวในภาพ) และ**สีตา** (จากม่านตาสีเทาอ่อน) ตามที่ผู้เล่นเลือก
> วิธีเดิมแบบหัวโล้น+ชิ้นผมแยก (art-request 17) อยู่ที่ท้ายไฟล์เป็นภาคผนวก

## วิธีใช้

```bash
node scripts/cf-image.mjs --name <ชื่อไฟล์> --master --ref <ภาพอ้างอิง> --prompt "<prompt ด้านล่าง>"
```

- โมเดล: FLUX.2 klein 4B (ค่าเริ่มต้นของสคริปต์) เรียกทีละภาพพร้อม `--ref` เสมอ (เจนเป็นแผ่น/ชีทไม่ได้)
- `--master` ใส่ Master Style ให้อัตโนมัติ (ดูด้านล่าง) — prompt แต่ละใบเริ่มหลัง Master Style
- ผมทุกภาพต้องเป็น**สีขาว/เงินเทา** และตาเป็น**ม่านตาสีเทาอ่อน** เท่านั้น เกมจะย้อมทับตอนแสดงผล
- ชุดสำเร็จหลัก: **หญิง 2 ทรง (หางม้า, บ๊อบ) × 12 ท่า + ชาย 2 ทรง (ตั้ง, รองทรง) × 12 ท่า = 48 ภาพ** (~125 neurons/ภาพ ≈ 6,000 ทั้งชุด ถ้าเกลี้ยงรอบเดียว แนะนำแบ่งเจนเป็นรอบๆ เพราะโควตาฟรีวันละ 10,000)
- ภาพที่เพี้ยน (หัวเอียงมาก มือแตะหัว ชุดผิด หน้าหาย) ให้เจนใหม่ด้วย `--seed` อื่น ภาพละ 3–4 ครั้งตามเดิม
- ไฟล์ดิบเก็บที่ `art-src/chef/raw/` ตั้งชื่อตามคำสั่งในแต่ละหัวข้อ

## Master Style (ใส่ให้อัตโนมัติเมื่อใช้ --master)

```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430), flat vivid colors with one hard-edged shadow layer, small white highlight strokes, cute and premium casual cooking game look, generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

## ท่าและชุดที่มี (ใช้ครบทุกท่า)

| ท่า (pose) | ชุดหญิง | ชุดชาย | ท่าทาง | ภาพอ้างอิงหญิง | ภาพอ้างอิงชาย |
|---|---|---|---|---|---|
| stand (ยืน (ศึกเชฟ)) | white chef jacket and red apron | white chef jacket and red apron | standing confidently with hands on hips, smiling | `public/assets/contest_player.webp` | `art-src/chef/raw/mc-f-stand-bald-klein4b.jpg` |
| cook (ผัดกระทะ (ศึกเชฟ)) | white chef jacket and red apron | white chef jacket and red apron | holding a frying pan at waist level, cooking | `public/assets/contest_player_cook.webp` | `art-src/chef/raw/mc-f-cook-bald-klein4b.jpg` |
| trophy (ชูถ้วย (ศึกเชฟ)) | white chef jacket and red apron | white chef jacket and red apron | proudly holding a gold trophy up beside the head with one hand | `public/assets/cut_player_trophy.webp` | `art-src/chef/raw/mc-f-trophy-bald-klein4b.jpg` |
| shock (ตกใจ (ศึกเชฟ)) | white chef jacket and red apron | white chef jacket and red apron | ตกใจ แขนกางออกข้างตัว มือห่างหน้า | `public/assets/cut_player_shock.webp` | `art-src/chef/raw/mc-f-shock-bald-klein4b.jpg` |
| suitcase (กระเป๋าเดินทาง (ลำลอง)) | white t-shirt, mint apron and skirt | white t-shirt, mint apron and navy trousers | walking while pulling a rolling suitcase, looking at the viewer | `public/assets/cut_player_suitcase.webp` | `art-src/chef/raw/mc-f-suitcase-bald-klein4b.jpg` |
| wow (ว้าว (ลำลอง)) | white t-shirt, mint apron and skirt | white t-shirt, mint apron and navy trousers | delighted, hands clasped together at the chest, sparkling eyes | `public/assets/cut_player_wow.webp` | `art-src/chef/raw/mc-f-wow-bald-klein4b.jpg` |
| cheer (ดีใจกระโดด (ลำลอง)) | white t-shirt, mint apron and skirt | white t-shirt, mint apron and navy trousers | jumping in the air with one fist raised high in celebration | `public/assets/cut_player_cheer.webp` | `art-src/chef/raw/mc-f-cheer-bald-klein4b.jpg` |
| as_stand (ยืน (All Star)) | black chef jacket with a gold star pin and a long white apron with gold trim | black chef jacket with a gold star pin and a long white apron with gold trim | standing confidently with hands on hips | `public/assets/as_player.webp` | `art-src/chef/raw/mc-f-asstand-bald2-klein4b.jpg` |
| as_intro (เปิดตัว (All Star)) | black chef jacket with a gold star pin and a long white apron with gold trim | black chef jacket with a gold star pin and a long white apron with gold trim | introducing pose, pointing one finger up to the sky beside the head | `public/assets/as_player_intro.webp` | `art-src/chef/raw/mc-f-asintro-bald-klein4b.jpg` |
| as_cook (แหนบจัดจาน (All Star)) | black chef jacket with a gold star pin and a long white apron with gold trim | black chef jacket with a gold star pin and a long white apron with gold trim | carefully plating a dish with tweezers over a small plate | `public/assets/as_player_cook.webp` | `art-src/chef/raw/mc-f-ascook-bald-klein4b.jpg` |
| as_trophy (ชูถ้วยดาว (All Star)) | black chef jacket with a gold star pin and a long white apron with gold trim | black chef jacket with a gold star pin and a long white apron with gold trim | proudly holding a gold star trophy high beside the head with one hand | `public/assets/as_player_trophy.webp` | `art-src/chef/raw/mc-f-astrophy-bald-klein4b.jpg` |
| as_shock (ตกใจ (All Star)) | black chef jacket with a gold star pin and a long white apron with gold trim | black chef jacket with a gold star pin and a long white apron with gold trim | ตกใจ แขนกางออกข้างตัว มือห่างหน้า | `public/assets/as_player_shock.webp` | `art-src/chef/raw/mc-f-asshock-bald2-klein4b.jpg` |

## ทรงผมชุดหลัก (2 ทรง/เพศ)

| เพศ | ทรง | วลีทรงผมใน prompt |
|---|---|---|
| หญิง (f) | หางม้า (ponytail) | `high ponytail with bangs` |
| หญิง (f) | บ๊อบ (bob) | `short bob haircut with bangs` |
| ชาย (m) | ตั้ง (spiky) | `short textured upright hair` |
| ชาย (m) | รองทรง (crew) | `very short neat crew cut` |

## Prompt ทั้งหมด — ชุดสำเร็จ (48 ใบ)

แต่ละใบ: คำสั่งอยู่บรรทัดแรก ส่วน prompt เต็ม (เฉพาะส่วนหลัง Master Style ใช้ `--master` เติมให้) อยู่ใต้คำสั่งครับ

### หญิง — หางม้า (ponytail)

#### stand — ยืน (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-stand-ponytail --master --ref public/assets/contest_player.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (standing confidently with hands on hips, smiling) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (standing confidently with hands on hips, smiling) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cook — ผัดกระทะ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-cook-ponytail --master --ref public/assets/contest_player_cook.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (holding a frying pan at waist level, cooking) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (holding a frying pan at waist level, cooking) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### trophy — ชูถ้วย (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-trophy-ponytail --master --ref public/assets/cut_player_trophy.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (proudly holding a gold trophy up beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (proudly holding a gold trophy up beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### shock — ตกใจ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-shock-ponytail --master --ref public/assets/cut_player_shock.webp --prompt "A surprised young chef girl in a white chef jacket and red apron, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young chef girl in a white chef jacket and red apron, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

#### suitcase — กระเป๋าเดินทาง (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-suitcase-ponytail --master --ref public/assets/cut_player_suitcase.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (walking while pulling a rolling suitcase, looking at the viewer) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (walking while pulling a rolling suitcase, looking at the viewer) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### wow — ว้าว (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-wow-ponytail --master --ref public/assets/cut_player_wow.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (delighted, hands clasped together at the chest, sparkling eyes) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (delighted, hands clasped together at the chest, sparkling eyes) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cheer — ดีใจกระโดด (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-cheer-ponytail --master --ref public/assets/cut_player_cheer.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (jumping in the air with one fist raised high in celebration) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (jumping in the air with one fist raised high in celebration) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_stand — ยืน (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_stand-ponytail --master --ref public/assets/as_player.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (standing confidently with hands on hips) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (standing confidently with hands on hips) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_intro — เปิดตัว (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_intro-ponytail --master --ref public/assets/as_player_intro.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (introducing pose, pointing one finger up to the sky beside the head) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (introducing pose, pointing one finger up to the sky beside the head) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_cook — แหนบจัดจาน (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_cook-ponytail --master --ref public/assets/as_player_cook.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (carefully plating a dish with tweezers over a small plate) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (carefully plating a dish with tweezers over a small plate) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_trophy — ชูถ้วยดาว (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_trophy-ponytail --master --ref public/assets/as_player_trophy.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (proudly holding a gold star trophy high beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (proudly holding a gold star trophy high beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_shock — ตกใจ (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_shock-ponytail --master --ref public/assets/as_player_shock.webp --prompt "A surprised young chef girl in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young chef girl in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with high ponytail with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

### หญิง — บ๊อบ (bob)

#### stand — ยืน (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-stand-bob --master --ref public/assets/contest_player.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (standing confidently with hands on hips, smiling) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (standing confidently with hands on hips, smiling) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cook — ผัดกระทะ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-cook-bob --master --ref public/assets/contest_player_cook.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (holding a frying pan at waist level, cooking) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (holding a frying pan at waist level, cooking) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### trophy — ชูถ้วย (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-trophy-bob --master --ref public/assets/cut_player_trophy.webp --prompt "Same art style, same girl character, same white chef jacket and red apron outfit and same pose (proudly holding a gold trophy up beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white chef jacket and red apron outfit and same pose (proudly holding a gold trophy up beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### shock — ตกใจ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-f-shock-bob --master --ref public/assets/cut_player_shock.webp --prompt "A surprised young chef girl in a white chef jacket and red apron, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young chef girl in a white chef jacket and red apron, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

#### suitcase — กระเป๋าเดินทาง (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-suitcase-bob --master --ref public/assets/cut_player_suitcase.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (walking while pulling a rolling suitcase, looking at the viewer) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (walking while pulling a rolling suitcase, looking at the viewer) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### wow — ว้าว (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-wow-bob --master --ref public/assets/cut_player_wow.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (delighted, hands clasped together at the chest, sparkling eyes) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (delighted, hands clasped together at the chest, sparkling eyes) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cheer — ดีใจกระโดด (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-f-cheer-bob --master --ref public/assets/cut_player_cheer.webp --prompt "Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (jumping in the air with one fist raised high in celebration) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same white t-shirt, mint apron and skirt outfit and same pose (jumping in the air with one fist raised high in celebration) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_stand — ยืน (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_stand-bob --master --ref public/assets/as_player.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (standing confidently with hands on hips) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (standing confidently with hands on hips) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_intro — เปิดตัว (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_intro-bob --master --ref public/assets/as_player_intro.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (introducing pose, pointing one finger up to the sky beside the head) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (introducing pose, pointing one finger up to the sky beside the head) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_cook — แหนบจัดจาน (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_cook-bob --master --ref public/assets/as_player_cook.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (carefully plating a dish with tweezers over a small plate) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (carefully plating a dish with tweezers over a small plate) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_trophy — ชูถ้วยดาว (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_trophy-bob --master --ref public/assets/as_player_trophy.webp --prompt "Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (proudly holding a gold star trophy high beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same girl character, same black chef jacket with a gold star pin and a long white apron with gold trim outfit and same pose (proudly holding a gold star trophy high beside the head with one hand) as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_shock — ตกใจ (All Star)

```bash
node scripts/cf-image.mjs --name finished-f-as_shock-bob --master --ref public/assets/as_player_shock.webp --prompt "A surprised young chef girl in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young chef girl in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from her sides, palms out, shocked face with wide eyes and open mouth, now with short bob haircut with bangs. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

### ชาย — ตั้ง (spiky)

#### stand — ยืน (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-stand-spiky --master --ref art-src/chef/raw/mc-f-stand-bald-klein4b.jpg --prompt "Same art style, same pose (standing confidently with hands on hips, smiling) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (standing confidently with hands on hips, smiling) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cook — ผัดกระทะ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-cook-spiky --master --ref art-src/chef/raw/mc-f-cook-bald-klein4b.jpg --prompt "Same art style, same pose (holding a frying pan at waist level, cooking) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (holding a frying pan at waist level, cooking) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### trophy — ชูถ้วย (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-trophy-spiky --master --ref art-src/chef/raw/mc-f-trophy-bald-klein4b.jpg --prompt "Same art style, same pose (proudly holding a gold trophy up beside the head with one hand) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (proudly holding a gold trophy up beside the head with one hand) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### shock — ตกใจ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-shock-spiky --master --ref art-src/chef/raw/mc-f-shock-bald-klein4b.jpg --prompt "A surprised young man in his early twenties, clean shaven, in a white chef jacket and red apron, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young man in his early twenties, clean shaven, in a white chef jacket and red apron, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

#### suitcase — กระเป๋าเดินทาง (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-suitcase-spiky --master --ref art-src/chef/raw/mc-f-suitcase-bald-klein4b.jpg --prompt "Same art style, same pose (walking while pulling a rolling suitcase, looking at the viewer) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (walking while pulling a rolling suitcase, looking at the viewer) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### wow — ว้าว (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-wow-spiky --master --ref art-src/chef/raw/mc-f-wow-bald-klein4b.jpg --prompt "Same art style, same pose (delighted, hands clasped together at the chest, sparkling eyes) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (delighted, hands clasped together at the chest, sparkling eyes) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cheer — ดีใจกระโดด (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-cheer-spiky --master --ref art-src/chef/raw/mc-f-cheer-bald-klein4b.jpg --prompt "Same art style, same pose (jumping in the air with one fist raised high in celebration) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (jumping in the air with one fist raised high in celebration) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_stand — ยืน (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_stand-spiky --master --ref art-src/chef/raw/mc-f-asstand-bald2-klein4b.jpg --prompt "Same art style, same pose (standing confidently with hands on hips) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (standing confidently with hands on hips) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_intro — เปิดตัว (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_intro-spiky --master --ref art-src/chef/raw/mc-f-asintro-bald-klein4b.jpg --prompt "Same art style, same pose (introducing pose, pointing one finger up to the sky beside the head) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (introducing pose, pointing one finger up to the sky beside the head) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_cook — แหนบจัดจาน (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_cook-spiky --master --ref art-src/chef/raw/mc-f-ascook-bald-klein4b.jpg --prompt "Same art style, same pose (carefully plating a dish with tweezers over a small plate) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (carefully plating a dish with tweezers over a small plate) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_trophy — ชูถ้วยดาว (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_trophy-spiky --master --ref art-src/chef/raw/mc-f-astrophy-bald-klein4b.jpg --prompt "Same art style, same pose (proudly holding a gold star trophy high beside the head with one hand) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (proudly holding a gold star trophy high beside the head with one hand) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_shock — ตกใจ (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_shock-spiky --master --ref art-src/chef/raw/mc-f-asshock-bald2-klein4b.jpg --prompt "A surprised young man in his early twenties, clean shaven, in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young man in his early twenties, clean shaven, in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with short textured upright hair. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

### ชาย — รองทรง (crew)

#### stand — ยืน (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-stand-crew --master --ref art-src/chef/raw/mc-f-stand-bald-klein4b.jpg --prompt "Same art style, same pose (standing confidently with hands on hips, smiling) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (standing confidently with hands on hips, smiling) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cook — ผัดกระทะ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-cook-crew --master --ref art-src/chef/raw/mc-f-cook-bald-klein4b.jpg --prompt "Same art style, same pose (holding a frying pan at waist level, cooking) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (holding a frying pan at waist level, cooking) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### trophy — ชูถ้วย (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-trophy-crew --master --ref art-src/chef/raw/mc-f-trophy-bald-klein4b.jpg --prompt "Same art style, same pose (proudly holding a gold trophy up beside the head with one hand) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (proudly holding a gold trophy up beside the head with one hand) and same white chef jacket and red apron outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### shock — ตกใจ (ศึกเชฟ)

```bash
node scripts/cf-image.mjs --name finished-m-shock-crew --master --ref art-src/chef/raw/mc-f-shock-bald-klein4b.jpg --prompt "A surprised young man in his early twenties, clean shaven, in a white chef jacket and red apron, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young man in his early twenties, clean shaven, in a white chef jacket and red apron, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

#### suitcase — กระเป๋าเดินทาง (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-suitcase-crew --master --ref art-src/chef/raw/mc-f-suitcase-bald-klein4b.jpg --prompt "Same art style, same pose (walking while pulling a rolling suitcase, looking at the viewer) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (walking while pulling a rolling suitcase, looking at the viewer) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### wow — ว้าว (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-wow-crew --master --ref art-src/chef/raw/mc-f-wow-bald-klein4b.jpg --prompt "Same art style, same pose (delighted, hands clasped together at the chest, sparkling eyes) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (delighted, hands clasped together at the chest, sparkling eyes) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### cheer — ดีใจกระโดด (ลำลอง)

```bash
node scripts/cf-image.mjs --name finished-m-cheer-crew --master --ref art-src/chef/raw/mc-f-cheer-bald-klein4b.jpg --prompt "Same art style, same pose (jumping in the air with one fist raised high in celebration) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (jumping in the air with one fist raised high in celebration) and same white t-shirt, mint apron and navy trousers outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_stand — ยืน (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_stand-crew --master --ref art-src/chef/raw/mc-f-asstand-bald2-klein4b.jpg --prompt "Same art style, same pose (standing confidently with hands on hips) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (standing confidently with hands on hips) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_intro — เปิดตัว (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_intro-crew --master --ref art-src/chef/raw/mc-f-asintro-bald-klein4b.jpg --prompt "Same art style, same pose (introducing pose, pointing one finger up to the sky beside the head) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (introducing pose, pointing one finger up to the sky beside the head) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_cook — แหนบจัดจาน (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_cook-crew --master --ref art-src/chef/raw/mc-f-ascook-bald-klein4b.jpg --prompt "Same art style, same pose (carefully plating a dish with tweezers over a small plate) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (carefully plating a dish with tweezers over a small plate) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_trophy — ชูถ้วยดาว (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_trophy-crew --master --ref art-src/chef/raw/mc-f-astrophy-bald-klein4b.jpg --prompt "Same art style, same pose (proudly holding a gold star trophy high beside the head with one hand) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises"
```

prompt: Same art style, same pose (proudly holding a gold star trophy high beside the head with one hand) and same black chef jacket with a gold star pin and a long white apron with gold trim outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises

#### as_shock — ตกใจ (All Star)

```bash
node scripts/cf-image.mjs --name finished-m-as_shock-crew --master --ref art-src/chef/raw/mc-f-asshock-bald2-klein4b.jpg --prompt "A surprised young man in his early twenties, clean shaven, in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward"
```

prompt: A surprised young man in his early twenties, clean shaven, in a black chef jacket with a gold star pin and a long white apron with gold trim, full body, standing with both arms down and away from his sides, palms out, shocked face with wide eyes and open mouth, now with very short neat crew cut. The hair color is white and light silver grey with grey shading, eyes with light grey irises, head upright facing forward

## ภาคผนวก: ทรงผมที่เหลือ (ถ้าจะกลับไปใช้ 8 ทรง/เพศแบบเดิม)

| ทรง | วลีทรงผม |
|---|---|
| ทวินเทล | `two high twin tails with bangs` |
| ยาวตรง | `long straight hair past the shoulders with bangs` |
| ตั้ง (หญิง) | `short textured upright hair` |
| แสกข้าง | `neat short side-parted hair` |
| หยักศกเซอร์ | `messy wavy medium-length hair` |
| รองทรง (หญิง) | `very short neat crew cut` |
| หางม้า (ชาย) | `a single high tail of silver-white hair with bangs` |
| บ๊อบ (ชาย) | `short bob haircut with bangs` |

วิธีเดิม (หัวโล้น + ชิ้นผมแยก): เจนตัวหัวโล้นด้วย prompt ท้ายไฟล์นี้ แล้วเจนผมบนท่ายืนหัวโล้นแยกต่างหากด้วยวลีทรงผมข้างบน + `The hair color is white and light silver grey with grey shading.` จากนั้นตัดชิ้นผมออกด้วย `scripts/cut-chef.py`

### prompt ตัวหัวโล้น (หญิง — ใช้กับทุกท่า เปลี่ยนแค่ภาพอ้างอิงตามตารางท่าข้างบน)

```
Same art style, same girl character, same outfit and same pose as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT completely bald smooth head with no hair at all, eyes with light grey irises
```

### prompt ตัวหัวโล้น (ชาย — หนุ่มเกลี้ยงที่เลือกใช้)

```
Same art style, same pose, same outfit as the reference image, full body, front view, head facing straight forward and upright, hands and objects away from the head, BUT the character is a young man in his early twenties, clean shaven with no beard, soft masculine face, slightly broader shoulders, gentle friendly smile, completely bald smooth head with no hair at all, eyes with light grey irises
```

> หมายเหตุภาคผนวก: ท่าตกใจใช้ prompt แขนกางออกข้างตัวแบบในชุดหลัก (มนุษย์) แทนประโยค same pose ไม่งั้นมือจะจับแก้มแล้วผมที่ซ้อนทับจะบังมือครับ
