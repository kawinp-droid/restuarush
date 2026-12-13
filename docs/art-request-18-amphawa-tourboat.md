# ขอภาพเพิ่ม #18: เรือนำเที่ยวตลาดน้ำอัมพวา (v0.9.17)

> สาขาอัมพวา: ลูกค้าจะนั่งเรือลำเดียวกันไม่เกิน 3 คน (นั่งชิดกัน) หัวเรือชี้ไปทางขวา
> ท้ายเรือเป็นเบาะคนขับ ตอนนี้เกมใช้เรือหางยาวเปล่า (`br_amphawa_boat_classic`) แทนไปก่อนและท้ายเรือว่าง
> **ส่งทีละเซ็ต: 1 เซ็ต = 1 ภาพ** Claude ตัดและตั้งชื่อให้เอง วางไว้ที่ `art-src/amphawa-tour/` (.png หรือ .jpg)

## ขาดอะไรบ้าง

| เซ็ต | ไฟล์ที่ส่ง | ในแผ่นมี | จำนวนชิ้น | ระหว่างที่ยังไม่มี เกมใช้อะไรแทน |
|---|---|---|---|---|
| A | `tourboat-A.png` | เรือหางยาวนำเที่ยวลำเปล่า (ไม่มีคน) มองด้านข้าง หัวเรือชี้ขวา กลางลำมีเบาะไม้เรียง 3 ที่ ท้ายเรือด้านซ้ายมีเบาะยกสูงสำหรับคนขับ | 1 | เรือหางยาวเปล่าเดิม |
| B | `tourboat-B.png` | คนขับเรือนำเที่ยวชายวัยกลางคน นั่งท้ายเรือ มือถือพาย หันหน้าไปทางขวา (หัวเรือ) เห็นตั้งแต่เอวขึ้นไป (ครึ่งล่างถูกขอบเรือบังได้) | 1 | ท้ายเรือว่าง ไม่มีคนขับ |

ลำดับคนนั่งในเกม: คนแรกอยู่หัวเรือ (ขวาสุด) คนที่ 2-3 ถัดมาทางซ้ายชิดกัน คนขับอยู่ท้ายสุดด้านซ้าย

## วิธีสร้าง
- ใช้ AI ตัวเดิม ในแชทเดิม พิมพ์ **"same style as before"**
- ทุก prompt ขึ้นต้นด้วย Master Style (คัดมาจาก `docs/art-prompts.md` แต่เปลี่ยนพื้นหลังเป็นสีเขียว)
- พื้นหลังสีเขียวล้วน #00FF00 และ **ห้ามมีตัวหนังสือในภาพ**

## Prompt เซ็ต A: เรือหางยาวนำเที่ยว (ลำเปล่า)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, Martin floating-market river boat palette (warm wood browns, sunset oranges),
side view of an empty long wooden tour boat facing right, no people,
three simple wooden bench seats in a row in the middle of the hull,
one raised bench seat at the far left stern for the boat driver,
wide horizontal composition with generous empty margin, solid pure green background (#00FF00), no text, no watermark, no logo.
```

## Prompt เซ็ต B: คนขับเรือ
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer on the right side, small white highlight strokes,
cute and premium casual cooking game look, Martin floating-market river boat palette (warm wood browns, sunset oranges),
a friendly middle-aged Thai boatman sitting and holding a long paddle, body seen from the waist up,
facing right in three-quarter view toward the bow, straw hat, rolled-up sleeves,
centered single character with generous empty margin, solid pure green background (#00FF00), no text, no watermark, no logo.
```
