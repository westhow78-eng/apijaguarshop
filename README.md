# JAGUAR SHOP
1. อัปโหลดไฟล์ทั้งหมดขึ้น GitHub
2. ติดตั้ง Node.js แล้วรัน: npx wrangler login
3. npx wrangler d1 create jaguar  (นำ database_id ไปใส่ใน wrangler.toml)
4. npx wrangler d1 execute jaguar --remote --file=schema.sql
5. npx wrangler secret put ADMIN_KEY  (ตั้งรหัสยาวและเดายาก)
6. npx wrangler deploy
หลังบ้าน: เปิด https://เว็บของคุณ/#admin
หมายเหตุ: สถานะ match ไม่ได้ยืนยันว่าเงินเข้า ส่งของเมื่อสถานะ paid เท่านั้น

อัปเดตจากเวอร์ชันก่อน: รัน migrate.sql ใน D1 Console ก่อน (เพิ่มคอลัมน์ pay, memo, checks) และต้องมีไฟล์ package.json ใน repo
