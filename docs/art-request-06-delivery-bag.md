# ขอภาพเพิ่ม #6: ถุงเดลิเวอรี่ (2 ภาพ)

> ใช้กับออเดอร์ของพี่ไรเดอร์ ถุงจะวางบนเคาน์เตอร์ตรงช่องลูกค้า ตั้งแต่ใบออเดอร์ขึ้นจนไรเดอร์มารับ ตอนนี้เป็นถุงที่วาดด้วยโค้ด จะเปลี่ยนเป็นภาพนี้แทน

---

## ภาพที่ต้องการ

| ชื่อ | ใช้ตอนไหน | หน้าตา |
|---|---|---|
| `delivery_bag` | ใบออเดอร์เพิ่งขึ้น ยังจัดของไม่ครบ | ถุงกระดาษสีน้ำตาลคราฟต์ **ปากถุงเปิด** มีหูหิ้วเชือก มีสติกเกอร์วงกลมสีเขียวรูปสกู๊ตเตอร์ |
| `delivery_bag_full` | จัดของครบแล้ว รอไรเดอร์มารับ | ถุงใบเดียวกัน **ปากถุงพับปิด** ติดสติกเกอร์สีเขียวปิดไว้ มีไอร้อนลอยขึ้นมานิดหน่อย ดูพร้อมส่ง |

**ข้อกำหนด:**
- มองจาก**ด้านหน้าตรง** เหมือนเครื่องกดน้ำชุดล่าสุด
- 2 ภาพเป็น**ถุงใบเดียวกัน ขนาดเท่ากัน** ต่างกันแค่ปากถุงเปิดหรือปิด
- สีเขียวให้เข้ากับแจ็กเก็ตพี่ไรเดอร์ (`regular_3`)
- **ห้ามมีตัวหนังสือหรือโลโก้แบรนด์จริง** บนถุงหรือสติกเกอร์

---

## วิธีสร้าง (เหมือนชุดก่อน)

- ใช้ AI ตัวเดิม ในแชทเดิม แล้วพิมพ์ว่า **"same style as before"**
- **พื้นหลังสีเขียวล้วน (#00FF00)** เดี๋ยว Claude ลบพื้นให้
- สร้างทั้ง 2 ถุงใน**ภาพเดียว** วางคู่กัน จะได้ขนาดเท่ากัน
- ถุงมีสติกเกอร์สีเขียว ระวังอย่าให้สีเขียวของสติกเกอร์เป็นเขียวสด #00FF00 ให้เป็น**เขียวเข้ม**แบบแจ็กเก็ตไรเดอร์

### Master Style (วางไว้หน้า prompt)
```
Mobile game asset, anime cel-shaded style, clean thin dark-purple outline (#2a1430),
flat vivid colors with one hard-edged shadow layer, small white highlight strokes,
cute and premium casual cooking game look, soft night-diner color palette,
generous empty margin, solid pure green (#00FF00) background, no text, no watermark, no logo
```

### Prompt
```
[Master Style] two takeaway food delivery paper bags side by side, front view, same bag and same size,
clear green gaps between them:
1) a brown kraft paper bag with a rope handle, top open, a round dark-green sticker with a small scooter icon,
2) the same bag with the top folded shut and sealed by the dark-green sticker, a little steam rising, ready to deliver.
The sticker green is a deep forest green, not the background green. No letters anywhere.
```

---

## ส่งภาพ

1. ส่งมาในแชทได้เลย
2. หรือใส่ในโฟลเดอร์ `art-src/` แล้วบอก Claude
3. Claude จะตัดพื้นหลัง ใส่เข้าเกม แล้วส่งภาพหน้าจอขนาด iPhone 13 ให้ดูก่อน
