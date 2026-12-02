# Ticket งานจ่ายวัสดุ

อ้างอิง [สเปกจ่ายวัสดุ](material-issuance-spec.md) ทุก ticket ต้องได้รับอนุมัติแยกก่อนเริ่ม แม้งานที่ต้องทำก่อนหน้าจะเสร็จแล้ว

**ความคืบหน้า** เสร็จ 8 จาก 8 ticket คิดเป็น 33 จาก 33 Story Points

เปิดดูสถานะล่าสุดได้ที่ [GitHub Issues](https://github.com/ruhamab2007/stock-system/issues)

คะแนนผลงานเต็ม 10 ประเมินหลังทำเสร็จ โดยดูความครบตามขอบเขต (4) ความถูกต้องและหลักฐาน (3) และการตรวจยืนยันผล (3) ส่วน Story Points ใช้ประเมินขนาดงาน

| ลำดับ | Ticket และงาน | GitHub Issue | Story Points | สถานะ | คะแนนผลงาน | เงื่อนไขก่อนเริ่ม |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 | [MI-01 ยืนยันกติกาและแหล่งข้อมูล](../tickets/Done-01-issuance-rules.md) | [#1](https://github.com/ruhamab2007/stock-system/issues/1) (Closed) | 2 | **เสร็จแล้ว** | **9/10** | อนุมัติและยืนยันกติกาแล้ว |
| 2 | [MI-02 เตรียมข้อมูลใบที่รอจ่าย รายละเอียดใบ และยอดรายล็อต](../tickets/Done-02-issuance-data.md) | [#2](https://github.com/ruhamab2007/stock-system/issues/2) (Closed) | 5 | **เสร็จแล้ว** | **9/10** | MI-01 เสร็จแล้ว |
| 3 | [MI-03 ทำหน้าจ่ายวัสดุและฟอร์มกรอกจำนวนจ่ายจริง](../tickets/Done-03-issuance-form.md) | [#3](https://github.com/ruhamab2007/stock-system/issues/3) (Closed) | 5 | **เสร็จแล้ว** | **9/10** | MI-02 เสร็จแล้ว |
| 4 | [MI-04 บันทึกจ่ายแบบ FIFO และป้องกันตัดยอดซ้ำ](../tickets/Done-04-fifo-stock-deduction.md) | [#4](https://github.com/ruhamab2007/stock-system/issues/4) (Closed) | 8 | **เสร็จแล้ว** | **9/10** | MI-01, MI-02 |
| 5 | [MI-05 เชื่อมฟอร์มกับการบันทึกและแสดงผล](../tickets/Done-05-issuance-submission.md) | [#5](https://github.com/ruhamab2007/stock-system/issues/5) (Closed) | 3 | **เสร็จแล้ว** | **9/10** | MI-03, MI-04 |
| 6 | [MI-06 แจ้งอีเมลและแสดงผลการส่ง](../tickets/Done-06-email-notification.md) | [#6](https://github.com/ruhamab2007/stock-system/issues/6) (Closed) | 3 | **เสร็จแล้ว** | **9/10** | MI-01, MI-05 |
| 7 | [MI-07 แสดงประวัติการจ่ายวัสดุ](../tickets/Done-07-issuance-history.md) | [#7](https://github.com/ruhamab2007/stock-system/issues/7) (Closed) | 3 | **เสร็จแล้ว** | **9/10** | MI-04 |
| 8 | [MI-08 ทดสอบขั้นตอนจ่ายวัสดุครบวงจร](../tickets/Done-08-issuance-end-to-end.md) | [#8](https://github.com/ruhamab2007/stock-system/issues/8) (Closed) | 4 | **เสร็จแล้ว** | **9/10** | MI-05, MI-06, MI-07 |

## MI-01

**สถานะ เสร็จแล้ว** · **คะแนนผลงาน 9/10** · **ขนาดงาน 2 Story Points**

- **ครบตามขอบเขต 4/4** ระบุแหล่งข้อมูลใบเบิกและยอดรายล็อต รวมถึงกติกาจ่ายไม่ครบ ผู้รับอีเมล และค่าเริ่มต้นของตัวเลือก
- **ความถูกต้องและหลักฐาน 3/3** อ้างอิงไฟล์ PHP เดิมพร้อมเลขบรรทัดและบันทึกกติกาที่ผู้ใช้ยืนยันใน [สเปกส่วน MI-01](material-issuance-spec.md#mi-01-ผลตรวจระบบเดิม)
- **การตรวจยืนยันผล 2/3** ตรวจซอร์สโค้ดเดิมและตรวจข้อความในสเปกแล้ว พฤติกรรมกับฐานข้อมูลเดิมยังไม่ได้ทดสอบ

**สถานะรวม** งานตามสเปกครบทั้ง 8 ticket และผ่านการทดสอบด้วยระบบจำลอง
