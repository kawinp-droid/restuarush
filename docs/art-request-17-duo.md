# ขอภาพเพิ่ม #17: ศึกคู่หูดูโอ้ (v0.8.0)

> โหมดใหม่: เล่นคู่กับเพื่อนคนละเครื่อง (หรือกับบอท) แข่ง 3 รอบชิงแชมป์
> **ส่งทีละเซ็ต: 1 เซ็ต = 1 ภาพ (แผ่นรวม)** Claude ตัดและตั้งชื่อให้เอง
> ตอนนี้เกมเล่นได้ครบแล้วโดยไม่ต้องมีภาพชุดนี้ ภาพชุดนี้ช่วยให้สวยขึ้นเท่านั้น

## ขาดอะไรบ้าง

| เซ็ต | ไฟล์ที่ส่ง | ในแผ่นมี | จำนวนชิ้น | ระหว่างที่ยังไม่มี เกมใช้อะไรแทน |
|---|---|---|---|---|
| A | `duo-A.png` | ตราแชมป์ดูโอ้: หมวกเชฟสีทอง 2 ใบไขว้กัน (ชิ้นเดียว กลางภาพ) | 1 | ถ้วยทองที่วาดด้วยโค้ด |
| B (ไม่บังคับ) | `duo-B.png` | ฉากหลังหน้าห้องรอคู่หู (เต็มภาพ แนวนอน 16:9) | 1 | พื้นหลังม่วงลายแสงแบบหน้าเมนู |

รวม **1 ภาพ** (หรือ 2 ภาพ ถ้าทำเซ็ต B ด้วย) วางไว้ที่ `art-src/duo/` (.png หรือ .jpg)

ตัวละครในโหมดนี้ใช้ **รูปโปรไฟล์** ของแต่ละคนไปก่อน (ตามที่ตกลงกันไว้) จึงยังไม่ต้องวาดตัวละคร

## วิธีสร้าง
- ใช้ AI ตัวเดิม ในแชทเดิม พิมพ์ **"same style as before"**
- ทุก prompt ขึ้นต้นด้วย Master Style (คัดมาจาก `docs/art-prompts.md` แต่เปลี่ยนพื้นหลังเป็นสีเขียว)
- พื้นหลังสีเขียวล้วน #00FF00 และ **ห้ามมีตัวหนังสือในภาพ**

## Prompt เซ็ต A: ตราแชมป์ดูโอ้
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette (pinks, purples, warm yellows),
centered single object, generous empty margin, solid pure green background (#00FF00), no text, no watermark, no logo.
A champion badge: two shiny golden chef hats crossed in an X, tied together with a pink ribbon,
small sparkles around them, a round laurel wreath behind, square image.
```

## Prompt เซ็ต B (ไม่บังคับ): ฉากหน้าห้องรอคู่หู
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette (pinks, purples, warm yellows),
no text, no watermark, no logo.
Full background scene, wide 16:9 landscape: a cozy two-person cooking stage at night,
two cooking counters facing each other with a shared pass-through tray between them,
string lights above, soft bokeh, empty middle area for interface, no people.
```
