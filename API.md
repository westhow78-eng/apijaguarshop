# JAGUAR SHOP API
ส่ง header `x-api-key` จากเซิร์ฟเวอร์หรือบอทของคุณเท่านั้น (ไม่ใส่ในหน้าเว็บฝั่งลูกค้า)
- POST /api/v1/orders  {"amount":100,"ref":"รหัสของคุณ","unique":true} -> pay_amount, qr_image, qr_image_url
- POST /api/v1/orders/ID/slip  {"qr":"...","text":"..."} -> status, checks
- GET  /api/v1/orders/ID -> status

ตัวอย่าง Discord (discord.js): ส่ง embed.setImage(qr_image_url) ให้ลูกค้าสแกน
ตัวอย่างเว็บ: <img src="{qr_image_url}">
- unique:true จะเพิ่มเศษสตางค์ที่ไม่ซ้ำ ให้ลูกค้าจ่าย pay_amount (เช่น 100.07) เพื่อแยกแต่ละรายการ
- ref คือข้อความบันทึกของคุณ เก็บกับรายการและส่งกลับมา ไม่ได้ขึ้นบนสลิปธนาคาร
- ตรวจ: ชื่อตามตั้งค่าร้าน ยอด วันที่เวลาบนสลิป (ต้องอยู่ใน 30 นาทีหลังสร้างรายการ) สลิปซ้ำ
